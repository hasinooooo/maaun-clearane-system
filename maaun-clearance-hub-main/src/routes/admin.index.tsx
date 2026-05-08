import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { adminNav } from "@/components/nav-config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { Users, Clock, CheckCircle2, XCircle } from "lucide-react";
import { format } from "date-fns";

export const Route = createFileRoute("/admin/")({
  component: () => (
    <RequireAuth allowed={["officer", "super_admin"]}>
      <AdminDashboard />
    </RequireAuth>
  ),
});

function AdminDashboard() {
  const { roles } = useAuth();
  const isSuper = roles.includes("super_admin");

  const { data: rows = [] } = useQuery({
    queryKey: ["admin-clearance-overview"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("clearance_requests")
        .select("id, status, updated_at, comment, departments(name), profiles!clearance_requests_student_id_fkey(full_name, matric_number)")
        .order("updated_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: studentCount = 0 } = useQuery({
    queryKey: ["admin-student-count"],
    queryFn: async () => {
      const { count } = await supabase
        .from("user_roles")
        .select("*", { count: "exact", head: true })
        .eq("role", "student");
      return count ?? 0;
    },
  });

  const pending = rows.filter((r) => r.status === "pending").length;
  const approved = rows.filter((r) => r.status === "approved").length;
  const rejected = rows.filter((r) => r.status === "rejected").length;

  const stats = [
    { label: "Total Students", value: studentCount, icon: Users, tone: "text-primary" },
    { label: "Pending (recent)", value: pending, icon: Clock, tone: "text-warning-foreground" },
    { label: "Approved (recent)", value: approved, icon: CheckCircle2, tone: "text-success" },
    { label: "Rejected (recent)", value: rejected, icon: XCircle, tone: "text-destructive" },
  ];

  return (
    <DashboardShell nav={adminNav} title={isSuper ? "Super Admin Dashboard" : "Officer Dashboard"}>
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Administration</h2>
          <p className="text-sm text-muted-foreground">
            {isSuper
              ? "Overview of all clearance activity across departments."
              : "Recent clearance activity for your department."}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <Card key={s.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">{s.label}</div>
                    <div className={`mt-2 text-2xl font-bold ${s.tone}`}>{s.value}</div>
                  </div>
                  <s.icon className={`h-8 w-8 ${s.tone}`} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader><CardTitle className="text-base">Recent submissions</CardTitle></CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead className="hidden sm:table-cell">Matric No.</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden md:table-cell">Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.slice(0, 10).map((r: any) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-medium">{r.profiles?.full_name ?? "—"}</TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground">{r.profiles?.matric_number ?? "—"}</TableCell>
                      <TableCell>{r.departments?.name}</TableCell>
                      <TableCell><StatusBadge status={r.status} /></TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                        {format(new Date(r.updated_at), "MMM d, h:mm a")}
                      </TableCell>
                    </TableRow>
                  ))}
                  {rows.length === 0 && (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No activity yet.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
