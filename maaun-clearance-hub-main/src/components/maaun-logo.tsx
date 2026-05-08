import { GraduationCap } from "lucide-react";
import { cn } from "@/lib/utils";

export function MaaunLogo({
  className,
  variant = "dark",
  showText = true,
}: {
  className?: string;
  variant?: "dark" | "light";
  showText?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-md border-2 shrink-0",
          variant === "light"
            ? "border-primary-foreground/30 bg-primary-foreground/10 text-primary-foreground"
            : "border-primary/20 bg-primary text-primary-foreground"
        )}
      >
        <GraduationCap className="h-5 w-5" />
      </div>
      {showText && (
        <div className="leading-tight">
          <div
            className={cn(
              "text-sm font-bold tracking-tight",
              variant === "light" ? "text-primary-foreground" : "text-foreground"
            )}
          >
            MAAUN
          </div>
          <div
            className={cn(
              "text-[10px] uppercase tracking-wider",
              variant === "light"
                ? "text-primary-foreground/70"
                : "text-muted-foreground"
            )}
          >
            Clearance Portal
          </div>
        </div>
      )}
    </div>
  );
}
