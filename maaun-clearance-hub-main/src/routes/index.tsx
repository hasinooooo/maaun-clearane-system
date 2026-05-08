import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { MaaunLogo } from "@/components/maaun-logo";
import { CheckCircle2, ShieldCheck, FileCheck, Clock } from "lucide-react";

export const Route = createFileRoute("/")({
  component: HomePage,
  head: () => ({
    meta: [
      { title: "MAAUN Online Clearance Management System" },
      {
        name: "description",
        content:
          "Official online clearance portal for Maryam Abacha American University of Nigeria. Track and complete your graduation clearance online.",
      },
    ],
  }),
});

function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Top bar */}
      <header className="border-b bg-card">
        <div className="mx-auto max-w-6xl flex items-center justify-between px-6 py-4">
          <MaaunLogo />
          <nav className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link to="/login">Login</Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/register">Register</Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="flex-1 bg-gradient-to-b from-secondary/40 to-background">
        <div className="mx-auto max-w-6xl px-6 py-20 md:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-primary" />
              Official University Portal
            </div>
            <h1 className="mt-5 text-4xl md:text-5xl font-bold tracking-tight text-foreground">
              Maryam Abacha American University of Nigeria
            </h1>
            <p className="mt-3 text-xl md:text-2xl font-medium text-primary">
              Online Clearance Management System
            </p>
            <p className="mt-5 max-w-2xl text-base text-muted-foreground leading-relaxed">
              A simple, secure way for final-year students to complete their
              graduation clearance. Submit, track, and receive approval from every
              university department — all in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/login">Login to Portal</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/register">Create Student Account</Link>
              </Button>
            </div>
          </div>

          {/* Feature grid */}
          <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: FileCheck, title: "Apply Online", desc: "Submit clearance requests to all 7 departments instantly." },
              { icon: Clock, title: "Track Progress", desc: "Monitor approval status in real time on your dashboard." },
              { icon: CheckCircle2, title: "Get Approved", desc: "Officers review and approve directly from the system." },
              { icon: ShieldCheck, title: "Secure & Verified", desc: "Built with secure authentication and audit trails." },
            ].map((f) => (
              <div key={f.title} className="rounded-lg border bg-card p-5">
                <f.icon className="h-5 w-5 text-primary" />
                <div className="mt-3 text-sm font-semibold">{f.title}</div>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t bg-card">
        <div className="mx-auto max-w-6xl px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-muted-foreground">
          <div>© {new Date().getFullYear()} Maryam Abacha American University of Nigeria (MAAUN)</div>
          <div>Office of the Registrar — Clearance Unit</div>
        </div>
      </footer>
    </div>
  );
}
