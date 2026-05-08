import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { studentNav } from "@/components/nav-config";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { CheckCircle2, Clock, Bell, FileCheck2 } from "lucide-react";
import { format } from "date-fns";

export const Route = createFileRoute("/student/")({
  component: () => (
    <RequireAuth allowed={["student"]}>
      <StudentDashboard />
    </RequireAuth>
  ),
});

type ClearanceRow = {
  id: string;
  status: "pending" | "approved" | "rejected";
  updated_at: string;
  comment: string | null;
  departments: { name: string } | null;
};

function StudentDashboard() {
  const { user } = useAuth();

  const { data: clearance = [] } = useQuery({
    queryKey: ["student-clearance", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<ClearanceRow[]> => {
      const { data, error } = await supabase
        .from("clearance_requests")
        .select("id, status, updated_at, comment, departments(name)")
        .eq("student_id", user!.id)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as ClearanceRow[];
    },
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ["student-notifications", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data } = await supabase
        .from("notifications")
        .select("id, message, read, created_at")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(5);
      return data ?? [];
    },
  });

  const approved = clearance.filter((c) => c.status === "approved").length;
  const pending = clearance.filter((c) => c.status === "pending").length;
  const rejected = clearance.filter((c) => c.status === "rejected").length;
  const total = clearance.length;
  const cleared = total > 0 && approved === total;
  const unread = notifications.filter((n) => !n.read).length;

  const stats = [
    {
      label: "Overall Status",
      value: cleared ? "Cleared" : `${approved}/${total} Approved`,
      icon: CheckCircle2,
      tone: cleared ? "text-success" : "text-primary",
    },
    { label: "Pending Departments", value: String(pending), icon: Clock, tone: "text-warning-foreground" },
    { label: "Approved", value: String(approved), icon: FileCheck2, tone: "text-success" },
    { label: "Notifications", value: String(unread), icon: Bell, tone: "text-primary" },
  ];

  return (
    <DashboardShell nav={studentNav} title="Student Dashboard">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Welcome, {(user?.user_metadata?.full_name as string) || "Student"}
          </h2>
          <p className="text-sm text-muted-foreground">
            Here's an overview of your clearance progress.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <Card key={s.label}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-xs uppercase tracking-wide text-muted-foreground">
                      {s.label}
                    </div>
                    <div className={`mt-2 text-2xl font-bold ${s.tone}`}>{s.value}</div>
                  </div>
                  <s.icon className={`h-8 w-8 ${s.tone}`} />
                </div>
              </CardContent>
            </Card>
          ))}
          {rejected > 0 && (
            <Card className="border-destructive/30 sm:col-span-2 lg:col-span-4">
              <CardContent className="p-4 text-sm text-destructive">
                You have {rejected} rejected clearance{rejected > 1 ? "s" : ""}. Please review the comments and contact the relevant department.
              </CardContent>
            </Card>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Recent clearance activity</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Department</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden sm:table-cell">Last update</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clearance.slice(0, 6).map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="font-medium">
                          {row.departments?.name ?? "—"}
                        </TableCell>
                        <TableCell><StatusBadge status={row.status} /></TableCell>
                        <TableCell className="hidden sm:table-cell text-muted-foreground">
                          {format(new Date(row.updated_at), "MMM d, yyyy")}
                        </TableCell>
                      </TableRow>
                    ))}
                    {clearance.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} className="text-center text-muted-foreground py-8">
                          No clearance records yet.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Notifications</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {notifications.length === 0 && (
                <p className="text-sm text-muted-foreground">No notifications.</p>
              )}
              {notifications.map((n) => (
                <div key={n.id} className="rounded-md border bg-card p-3 text-sm">
                  <p className="leading-snug">{n.message}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {format(new Date(n.created_at), "MMM d, h:mm a")}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}
