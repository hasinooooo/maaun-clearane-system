import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { studentNav } from "@/components/nav-config";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/student/profile")({
  component: () => (
    <RequireAuth allowed={["student", "officer", "super_admin"]}>
      <ProfilePage />
    </RequireAuth>
  ),
});

function ProfilePage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    matric_number: "",
    email: "",
    faculty: "",
    program: "",
    phone: "",
  });

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        if (data) {
          setForm({
            full_name: data.full_name ?? "",
            matric_number: data.matric_number ?? "",
            email: data.email ?? "",
            faculty: data.faculty ?? "",
            program: data.program ?? "",
            phone: data.phone ?? "",
          });
        }
        setLoading(false);
      });
  }, [user]);

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: form.full_name,
        faculty: form.faculty,
        program: form.program,
        phone: form.phone,
      })
      .eq("id", user.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else toast.success("Profile updated");
  };

  return (
    <DashboardShell nav={studentNav} title="My Profile">
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Profile information</CardTitle>
          <CardDescription>Keep your contact details up to date.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : (
            <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label>Full name</Label>
                <Input value={form.full_name} onChange={update("full_name")} />
              </div>
              <div className="space-y-2">
                <Label>Matric number</Label>
                <Input value={form.matric_number} disabled />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={form.email} disabled />
              </div>
              <div className="space-y-2">
                <Label>Faculty</Label>
                <Input value={form.faculty} onChange={update("faculty")} />
              </div>
              <div className="space-y-2">
                <Label>Program</Label>
                <Input value={form.program} onChange={update("program")} />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label>Phone</Label>
                <Input value={form.phone} onChange={update("phone")} />
              </div>
              <Button type="submit" disabled={saving} className="sm:col-span-2 w-fit">
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
