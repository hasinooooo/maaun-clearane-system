import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { adminNav } from "@/components/nav-config";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { supabase } from "@/integrations/supabase/client";
import { Download } from "lucide-react";

export const Route = createFileRoute("/admin/reports")({
  component: () => (
    <RequireAuth allowed={["officer", "super_admin"]}>
      <ReportsPage />
    </RequireAuth>
  ),
});

function ReportsPage() {
  const { data: deptStats = [] } = useQuery({
    queryKey: ["report-dept"],
    queryFn: async () => {
      const { data: depts } = await supabase.from("departments").select("id, name");
      const { data: rows } = await supabase
        .from("clearance_requests")
        .select("department_id, status");
      return (depts ?? []).map((d) => {
        const mine = (rows ?? []).filter((r) => r.department_id === d.id);
        return {
          department: d.name,
          total: mine.length,
          approved: mine.filter((r) => r.status === "approved").length,
          pending: mine.filter((r) => r.status === "pending").length,
          rejected: mine.filter((r) => r.status === "rejected").length,
        };
      });
    },
  });

  const exportCsv = () => {
    const header = ["Department", "Total", "Approved", "Pending", "Rejected"];
    const rows = deptStats.map((s) => [s.department, s.total, s.approved, s.pending, s.rejected]);
    const csv = [header, ...rows].map((r) => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `maaun-clearance-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totals = deptStats.reduce(
    (acc, s) => ({
      total: acc.total + s.total,
      approved: acc.approved + s.approved,
      pending: acc.pending + s.pending,
      rejected: acc.rejected + s.rejected,
    }),
    { total: 0, approved: 0, pending: 0, rejected: 0 },
  );

  return (
    <DashboardShell nav={adminNav} title="Reports">
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Requests", value: totals.total, tone: "text-primary" },
            { label: "Approved", value: totals.approved, tone: "text-success" },
            { label: "Pending", value: totals.pending, tone: "text-warning-foreground" },
            { label: "Rejected", value: totals.rejected, tone: "text-destructive" },
          ].map((s) => (
            <Card key={s.label}>
              <CardContent className="p-5">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">{s.label}</div>
                <div className={`mt-2 text-2xl font-bold ${s.tone}`}>{s.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle>Departmental clearance report</CardTitle>
              <CardDescription>Breakdown of requests by department.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={exportCsv}>
              <Download className="h-4 w-4 mr-2" /> Export CSV
            </Button>
          </CardHeader>
          <CardContent>
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Department</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Approved</TableHead>
                    <TableHead className="text-right">Pending</TableHead>
                    <TableHead className="text-right">Rejected</TableHead>
                    <TableHead className="text-right">Approval rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {deptStats.map((s) => (
                    <TableRow key={s.department}>
                      <TableCell className="font-medium">{s.department}</TableCell>
                      <TableCell className="text-right">{s.total}</TableCell>
                      <TableCell className="text-right text-success">{s.approved}</TableCell>
                      <TableCell className="text-right">{s.pending}</TableCell>
                      <TableCell className="text-right text-destructive">{s.rejected}</TableCell>
                      <TableCell className="text-right">
                        {s.total ? `${Math.round((s.approved / s.total) * 100)}%` : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
