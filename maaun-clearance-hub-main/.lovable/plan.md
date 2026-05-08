# MAAUN Online Clearance Management System

A professional clearance portal for Maryam Abacha American University of Nigeria (MAAUN) with real authentication, role-based dashboards, and a 7-department approval workflow.

## Design

- Palette: deep university blue (primary), green (approved/success), white (background), light gray surfaces, red (rejected only).
- Typography: clean sans-serif, strong section headings, comfortable table density.
- Layout: collapsible sidebar + top navbar on dashboards; centered card layouts on auth pages.
- No stock photography. Use only the MAAUN wordmark/seal placeholder, lucide icons, and subtle geometric accents.
- Status badges: green (Approved), amber (Pending), red (Rejected).

## Pages & Routes

1. `/` Homepage — hero with "Maryam Abacha American University (MAAUN)", subtitle "Online Clearance Management System", short description, Login & Register CTAs, footer.
2. `/login` — centered card, email + password, link to register.
3. `/register` — student sign-up: full name, matric number, email, faculty, department, password.
4. `/student` (Student Dashboard) — sidebar + topbar; cards for Overall Clearance Status, Notifications count, Pending Departments count, Approved count; recent activity table.
5. `/student/clearance` — full clearance status table (Department, Officer, Status badge, Date Updated, Comments) + "Submit for Clearance" button per pending department.
6. `/student/profile` — view/edit student profile.
7. `/admin` (Officer / Super Admin Dashboard) — sidebar + topbar; stats cards (Total Students, Pending Requests, Approved Today, Rejected); recent submissions table.
8. `/admin/students` — student management table with search, filter by faculty, view profile.
9. `/admin/clearance` — approval queue: list of pending requests for the officer's department (Super Admin sees all); Approve / Reject with comment dialog.
10. `/admin/reports` — summary tables and per-department breakdown; export CSV button.

## Roles & Auth

- Lovable Cloud email/password auth.
- Roles in a dedicated `user_roles` table using a `app_role` enum: `student`, `officer`, `super_admin`. Officers also have a `department` link.
- `has_role()` security-definer function powers all RLS policies.
- Profiles table (`profiles`) auto-created on signup via trigger; stores name, matric no., faculty, department.
- Route guards: `/student/*` requires `student`; `/admin/*` requires `officer` or `super_admin`.

## Departments (fixed list)

Library, Bursary, Faculty, Hostel, Student Affairs, Health, Security.

## Data Model

- `profiles` (id → auth.users, full_name, matric_number unique, email, faculty, department, phone)
- `departments` (id, name, code) — seeded with the 7 departments
- `user_roles` (user_id, role, department_id nullable for officers)
- `clearance_requests` (id, student_id, department_id, status enum: pending|approved|rejected, comment, decided_by, created_at, updated_at)
- On new student signup, trigger creates 7 `clearance_requests` rows (one per department) in `pending` state.
- `notifications` (id, user_id, message, read, created_at) — written when a request status changes.

## RLS Highlights

- Students: read/update own profile; read own clearance_requests; read own notifications.
- Officers: read all students; read/update clearance_requests where `department_id = their department`.
- Super Admin: full read; update any clearance_request; access reports.

## Workflow

1. Student registers → 7 pending clearance rows created automatically.
2. Student views status; can add a note/submit per department.
3. Officer logs in → sees only their department's queue → Approve/Reject with comment.
4. Notification inserted for the student on each decision.
5. Once all 7 are approved, student dashboard shows "Cleared" with timestamp; Super Admin can export the cleared list.

## Technical Notes

- TanStack Start file-based routes; `_authenticated/` layout for protected routes; nested `_admin/` layout for officer/super-admin gating via `has_role`.
- shadcn/ui: Sidebar, Card, Table, Badge, Dialog, Form, Select, Tabs, Sonner toasts.
- Server functions (`createServerFn` + `requireSupabaseAuth`) for all writes (approve/reject, profile updates).
- CSV export generated client-side from the reports query.
- Demo seed: optional script to create one super admin and one officer per department for presentation.

## Out of Scope

- File uploads / document attachments.
- Email notifications (in-app notifications only).
- Payment integration.