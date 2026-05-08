import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { adminNav } from "@/components/nav-config";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/admin/students")({
  component: () => (
    <RequireAuth allowed={["officer", "super_admin"]}>
      <StudentsPage />
    </RequireAuth>
  ),
});

function StudentsPage() {
  const [q, setQ] = useState("");

  const { data: students = [], isLoading } = useQuery({
    queryKey: ["admin-students"],
    queryFn: async () => {
      // Get student IDs from user_roles, then their profiles + clearance counts
      const { data: roleRows } = await supabase
        .from("user_roles")
        .select("user_id")
        .eq("role", "student");
      const ids = (roleRows ?? []).map((r) => r.user_id);
      if (ids.length === 0) return [];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, matric_number, email, faculty, program")
        .in("id", ids);
      const { data: clearance } = await supabase
        .from("clearance_requests")
        .select("student_id, status")
        .in("student_id", ids);

      return (profiles ?? []).map((p) => {
        const mine = (clearance ?? []).filter((c) => c.student_id === p.id);
        const total = mine.length;
        const approved = mine.filter((c) => c.status === "approved").length;
        return { ...p, total, approved, cleared: total > 0 && approved === total };
      });
    },
  });

  const filtered = useMemo(() => {
    const term = q.toLowerCase().trim();
    if (!term) return students;
    return students.filter(
      (s: any) =>
        s.full_name?.toLowerCase().includes(term) ||
        s.matric_number?.toLowerCase().includes(term) ||
        s.email?.toLowerCase().includes(term) ||
        s.faculty?.toLowerCase().includes(term),
    );
  }, [students, q]);

  return (
    <DashboardShell nav={adminNav} title="Student Management">
      <Card>
        <CardHeader>
          <CardTitle>Students</CardTitle>
          <CardDescription>All registered students and their clearance progress.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 max-w-sm">
            <Input
              placeholder="Search by name, matric, email, faculty..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Matric No.</TableHead>
                  <TableHead className="hidden md:table-cell">Faculty</TableHead>
                  <TableHead className="hidden lg:table-cell">Program</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead>Clearance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                )}
                {!isLoading && filtered.length === 0 && (
                  <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No students found.</TableCell></TableRow>
                )}
                {filtered.map((s: any) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <div className="font-medium">{s.full_name}</div>
                      <div className="text-xs text-muted-foreground">{s.email}</div>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell text-muted-foreground">{s.matric_number ?? "—"}</TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground">{s.faculty ?? "—"}</TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">{s.program ?? "—"}</TableCell>
                    <TableCell className="text-sm">{s.approved}/{s.total}</TableCell>
                    <TableCell>
                      {s.cleared ? (
                        <Badge className="bg-success/15 text-success border-success/30 hover:bg-success/15" variant="outline">Cleared</Badge>
                      ) : (
                        <Badge className="bg-warning/15 text-warning-foreground border-warning/40 hover:bg-warning/15" variant="outline">In progress</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </DashboardShell>
  );
}
