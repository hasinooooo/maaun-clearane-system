import { LayoutDashboard, FileCheck2, User } from "lucide-react";
import type { NavItem } from "@/components/dashboard-shell";

export const studentNav: NavItem[] = [
  { to: "/student", label: "Dashboard", icon: LayoutDashboard },
  { to: "/student/clearance", label: "Clearance Status", icon: FileCheck2 },
  { to: "/student/profile", label: "My Profile", icon: User },
];

import { Users, ClipboardList, BarChart3 } from "lucide-react";

export const adminNav: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { to: "/admin/clearance", label: "Approvals", icon: ClipboardList },
  { to: "/admin/students", label: "Students", icon: Users },
  { to: "/admin/reports", label: "Reports", icon: BarChart3 },
];
