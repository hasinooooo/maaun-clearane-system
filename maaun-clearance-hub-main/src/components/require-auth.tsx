import { useEffect, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth, type AppRole } from "@/hooks/use-auth";

export function RequireAuth({
  children,
  allowed,
}: {
  children: ReactNode;
  allowed: AppRole[];
}) {
  const { session, roles, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!session) {
      navigate({ to: "/login" });
      return;
    }
    if (allowed.length && !roles.some((r) => allowed.includes(r))) {
      // Send user to their proper dashboard
      if (roles.includes("super_admin") || roles.includes("officer")) {
        navigate({ to: "/admin" });
      } else {
        navigate({ to: "/student" });
      }
    }
  }, [loading, session, roles, allowed, navigate]);

  if (loading || !session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
        Loading...
      </div>
    );
  }
  if (allowed.length && !roles.some((r) => allowed.includes(r))) {
    return null;
  }
  return <>{children}</>;
}
