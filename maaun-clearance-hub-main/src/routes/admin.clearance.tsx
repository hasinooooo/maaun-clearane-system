import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { RequireAuth } from "@/components/require-auth";
import { DashboardShell } from "@/components/dashboard-shell";
import { adminNav } from "@/components/nav-config";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import {
  Tabs, TabsList, TabsTrigger, TabsContent,
} from "@/components/ui/tabs";
import { StatusBadge } from "@/components/status-badge";
import { useAuth } from "@/hooks/use-auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";

export const Route = createFileRoute("/admin/clearance")({
  component: () => (
    <RequireAuth allowed={["officer", "super_admin"]}>
      <ApprovalsPage />
    </RequireAuth>
  ),
});

type ReqRow = {
  id: string;
  status: "pending" | "approved" | "rejected";
  comment: string | null;
  updated_at: string;
  department_id: string;
  departments: { name: string } | null;
  profiles: { full_name: string; matric_number: string | null } | null;
};

function ApprovalsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending");
  const [dialog, setDialog] = useState<{
    open: boolean; row?: ReqRow; action: "approve" | "reject";
  }>({ open: false, action: "approve" });
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const { data: rows = [], isLoading } = useQuery({
    queryKey: ["admin-approvals", tab],
    queryFn: async (): Promise<ReqRow[]> => {
      const { data, error } = await supabase
        .from("clearance_requests")
        .select("id, status, comment, updated_at, department_id, departments(name), profiles!clearance_requests_student_id_fkey(full_name, matric_number)")
        .eq("status", tab)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as ReqRow[];
    },
  });

  const openDialog = (row: ReqRow, action: "approve" | "reject") => {
    setComment(row.comment ?? "");
    setDialog({ open: true, row, action });
  };

  const submit = async () => {
    if (!dialog.row || !user) return;
    setSubmitting(true);
    const { error } = await supabase
      .from("clearance_requests")
      .update({
        status: dialog.action === "approve" ? "approved" : "rejected",
        comment: comment || null,
        decided_by: user.id,
        decided_at: new Date().toISOString(),
      })
      .eq("id", dialog.row.id);
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Request ${dialog.action === "approve" ? "approved" : "rejected"}`);
    setDialog({ open: false, action: "approve" });
    qc.invalidateQueries({ queryKey: ["admin-approvals"] });
  };

  return (
    <DashboardShell nav={adminNav} title="Clearance Approvals">
      <Card>
        <CardHeader>
          <CardTitle>Approvals queue</CardTitle>
          <CardDescription>
            Review and decide on student clearance requests.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
            <TabsList>
              <TabsTrigger value="pending">Pending</TabsTrigger>
              <TabsTrigger value="approved">Approved</TabsTrigger>
              <TabsTrigger value="rejected">Rejected</TabsTrigger>
            </TabsList>
            <TabsContent value={tab} className="mt-4">
              <div className="rounded-md border overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead className="hidden sm:table-cell">Matric No.</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden md:table-cell">Updated</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading && (
                      <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">Loading...</TableCell></TableRow>
                    )}
                    {!isLoading && rows.length === 0 && (
                      <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No {tab} requests.</TableCell></TableRow>
                    )}
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell className="font-medium">{r.profiles?.full_name ?? "—"}</TableCell>
                        <TableCell className="hidden sm:table-cell text-muted-foreground">{r.profiles?.matric_number ?? "—"}</TableCell>
                        <TableCell>{r.departments?.name}</TableCell>
                        <TableCell><StatusBadge status={r.status} /></TableCell>
                        <TableCell className="hidden md:table-cell text-muted-foreground text-sm">
                          {format(new Date(r.updated_at), "MMM d, h:mm a")}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button size="sm" variant="outline" onClick={() => openDialog(r, "approve")}>Approve</Button>
                            <Button size="sm" variant="outline"
                              className="text-destructive hover:text-destructive"
                              onClick={() => openDialog(r, "reject")}>Reject</Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog open={dialog.open} onOpenChange={(o) => setDialog({ ...dialog, open: o })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog.action === "approve" ? "Approve clearance" : "Reject clearance"}
            </DialogTitle>
            <DialogDescription>
              {dialog.row?.profiles?.full_name} — {dialog.row?.departments?.name}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Comment (optional)</Label>
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add a note for the student..."
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setDialog({ ...dialog, open: false })}>Cancel</Button>
            <Button
              onClick={submit}
              disabled={submitting}
              className={dialog.action === "reject" ? "bg-destructive hover:bg-destructive/90" : ""}
            >
              {submitting ? "Saving..." : dialog.action === "approve" ? "Confirm approval" : "Confirm rejection"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
