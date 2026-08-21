import type { Metadata } from "next";

import { OfficerDashboard } from "@/components/dashboard/officer-dashboard";
import { SupervisorDashboard } from "@/components/dashboard/supervisor-dashboard";
import { UserDashboard } from "@/components/dashboard/user-dashboard";
import { parseUserRole } from "@/lib/auth/roles";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const session = await requireSession();
  const role = parseUserRole(session.user.role);
  const user = {
    id: session.user.id,
    name: session.user.name,
    role: session.user.role,
  };

  if (role === "officer") {
    return <OfficerDashboard user={user} />;
  }

  if (role === "supervisor") {
    return <SupervisorDashboard user={user} />;
  }

  return <UserDashboard user={user} />;
}
