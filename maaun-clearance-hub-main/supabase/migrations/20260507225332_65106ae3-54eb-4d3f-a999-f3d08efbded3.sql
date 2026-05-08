
-- Enums
CREATE TYPE public.app_role AS ENUM ('student', 'officer', 'super_admin');
CREATE TYPE public.clearance_status AS ENUM ('pending', 'approved', 'rejected');

-- Departments
CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  code text NOT NULL UNIQUE,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.departments (name, code, description) VALUES
  ('Library', 'LIB', 'Return of borrowed books and library materials'),
  ('Bursary', 'BUR', 'Settlement of all financial obligations'),
  ('Faculty', 'FAC', 'Faculty-level academic clearance'),
  ('Hostel', 'HOS', 'Hostel and accommodation clearance'),
  ('Student Affairs', 'SAF', 'Student welfare and conduct clearance'),
  ('Health', 'HLT', 'University health center clearance'),
  ('Security', 'SEC', 'Security and ID card clearance');

-- Profiles
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  matric_number text UNIQUE,
  email text NOT NULL,
  faculty text,
  program text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- User roles
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role, department_id)
);

-- has_role function
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- get officer's department
CREATE OR REPLACE FUNCTION public.officer_department(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT department_id FROM public.user_roles
  WHERE user_id = _user_id AND role = 'officer'
  LIMIT 1
$$;

-- Clearance requests
CREATE TABLE public.clearance_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  status public.clearance_status NOT NULL DEFAULT 'pending',
  comment text,
  decided_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, department_id)
);

-- Notifications
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$;

CREATE TRIGGER trg_profiles_updated BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_clearance_updated BEFORE UPDATE ON public.clearance_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Handle new user: create profile + student role + clearance rows
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name text;
  v_matric text;
  v_faculty text;
  v_program text;
BEGIN
  v_full_name := COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email);
  v_matric := NEW.raw_user_meta_data->>'matric_number';
  v_faculty := NEW.raw_user_meta_data->>'faculty';
  v_program := NEW.raw_user_meta_data->>'program';

  INSERT INTO public.profiles (id, full_name, matric_number, email, faculty, program)
  VALUES (NEW.id, v_full_name, v_matric, NEW.email, v_faculty, v_program);

  -- Default role: student (unless meta says otherwise)
  IF COALESCE(NEW.raw_user_meta_data->>'role', 'student') = 'student' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'student');

    -- Create pending clearance request for each department
    INSERT INTO public.clearance_requests (student_id, department_id, status)
    SELECT NEW.id, d.id, 'pending' FROM public.departments d;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Notify student on clearance status change
CREATE OR REPLACE FUNCTION public.notify_clearance_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  dept_name text;
BEGIN
  IF NEW.status <> OLD.status THEN
    SELECT name INTO dept_name FROM public.departments WHERE id = NEW.department_id;
    INSERT INTO public.notifications (user_id, message)
    VALUES (NEW.student_id,
      'Your ' || dept_name || ' clearance has been ' || NEW.status::text ||
      COALESCE('. Comment: ' || NEW.comment, '.'));
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_clearance_notify
  AFTER UPDATE ON public.clearance_requests
  FOR EACH ROW EXECUTE FUNCTION public.notify_clearance_change();

-- RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clearance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Departments: everyone authenticated reads
CREATE POLICY "departments_read" ON public.departments
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "departments_admin_write" ON public.departments
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- Profiles
CREATE POLICY "profiles_self_read" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid()
    OR public.has_role(auth.uid(), 'super_admin')
    OR public.has_role(auth.uid(), 'officer'));
CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());
CREATE POLICY "profiles_admin_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- User roles
CREATE POLICY "roles_self_read" ON public.user_roles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "roles_admin_manage" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'super_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'super_admin'));

-- Clearance requests
CREATE POLICY "clearance_student_read" ON public.clearance_requests
  FOR SELECT TO authenticated
  USING (
    student_id = auth.uid()
    OR public.has_role(auth.uid(), 'super_admin')
    OR (public.has_role(auth.uid(), 'officer') AND department_id = public.officer_department(auth.uid()))
  );

CREATE POLICY "clearance_officer_update" ON public.clearance_requests
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'super_admin')
    OR (public.has_role(auth.uid(), 'officer') AND department_id = public.officer_department(auth.uid()))
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'super_admin')
    OR (public.has_role(auth.uid(), 'officer') AND department_id = public.officer_department(auth.uid()))
  );

-- Notifications
CREATE POLICY "notifications_self_read" ON public.notifications
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "notifications_self_update" ON public.notifications
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
