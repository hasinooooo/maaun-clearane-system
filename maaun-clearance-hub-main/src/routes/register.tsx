import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardHeader, CardTitle, CardDescription,
} from "@/components/ui/card";
import { MaaunLogo } from "@/components/maaun-logo";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/register")({
  component: RegisterPage,
  head: () => ({ meta: [{ title: "Register — MAAUN Clearance Portal" }] }),
});

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "",
    matric_number: "",
    email: "",
    faculty: "",
    program: "",
    password: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const update = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: `${window.location.origin}/student`,
        data: {
          full_name: form.full_name,
          matric_number: form.matric_number,
          faculty: form.faculty,
          program: form.program,
          role: "student",
        },
      },
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Account created. You can now sign in.");
    navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-secondary/40 to-background px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-6 flex justify-center"><Link to="/"><MaaunLogo /></Link></div>
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl">Student registration</CardTitle>
            <CardDescription>Create your MAAUN clearance account</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="full_name">Full name</Label>
                <Input id="full_name" required value={form.full_name} onChange={update("full_name")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="matric">Matric number</Label>
                <Input id="matric" required value={form.matric_number} onChange={update("matric_number")} placeholder="MAAUN/2021/0001" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required value={form.email} onChange={update("email")} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="faculty">Faculty</Label>
                <Input id="faculty" required value={form.faculty} onChange={update("faculty")} placeholder="e.g. Computing & Applied Sciences" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="program">Program / Department</Label>
                <Input id="program" required value={form.program} onChange={update("program")} placeholder="e.g. Computer Science" />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" required minLength={6} value={form.password} onChange={update("password")} />
              </div>
              <Button type="submit" className="sm:col-span-2" disabled={submitting}>
                {submitting ? "Creating account..." : "Create account"}
              </Button>
            </form>
            <div className="mt-4 text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
