import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: "approved" | "pending" | "rejected" }) {
  const map = {
    approved: "bg-success/15 text-success border-success/30 hover:bg-success/15",
    pending: "bg-warning/15 text-warning-foreground border-warning/40 hover:bg-warning/15",
    rejected: "bg-destructive/10 text-destructive border-destructive/30 hover:bg-destructive/10",
  } as const;
  const label = { approved: "Approved", pending: "Pending", rejected: "Rejected" }[status];
  return (
    <Badge variant="outline" className={cn("font-medium capitalize", map[status])}>
      {label}
    </Badge>
  );
}
