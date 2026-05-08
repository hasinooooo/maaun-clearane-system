import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { studentNav } from "@/components/nav-config";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

export const Route = createFileRoute("/student/clearance")({
  component: () => (
    <RequireAuth allowed={["student"]}>
      <ClearancePage />
    </RequireAuth>
  ),
});

type Row = {
  id: string;
  status: "pending" | "approved" | "rejected";
  comment: string | null;
  updated_at: string;
  departments: { name: string; description: string | null } | null;
};

function ClearancePage() {
  const { user } = useAuth();

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["clearance-full", user?.id],
    enabled: !!user,
    queryFn: async (): Promise<Row[]> => {
      const { data, error } = await supabase
        .from("clearance_requests")
        .select("id, status, comment, updated_at, departments(name, description)")
        .eq("student_id", user!.id);
      if (error) throw error;
      // Sort: pending first, then rejected, then approved
      const order = { pending: 0, rejected: 1, approved: 2 } as const;
      return ((data ?? []) as unknown as Row[]).sort(
        (a, b) => order[a.status] - order[b.status]
      );
    },
  });

  return (
    <DashboardShell nav={studentNav} title="Clearance Status">
      <Card>
        <CardHeader>
          <CardTitle>Clearance Status</CardTitle>
          <CardDescription>
            Status of your clearance across all university departments.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Department</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">Last update</TableHead>
                  <TableHead className="hidden md:table-cell">Comment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      Loading...
                    </TableCell>
                  </TableRow>
                )}
                {!isLoading && rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="font-medium">{r.departments?.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {r.departments?.description}
                      </div>
                    </TableCell>
                    <TableCell><StatusBadge status={r.status} /></TableCell>
                    <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                      {format(new Date(r.updated_at), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground max-w-sm">
                      {r.comment || "—"}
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
