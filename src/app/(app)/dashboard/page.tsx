import type { Metadata } from "next";
import { Suspense } from "react";

import { AdminDashboard } from "@/components/dashboard/admin-dashboard";
import { OfficerDashboard } from "@/components/dashboard/officer-dashboard";
import { DashboardPageSkeleton } from "@/components/dashboard/page-skeleton";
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

  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      {role === "officer" ? (
        <OfficerDashboard user={user} />
      ) : role === "supervisor" ? (
        <SupervisorDashboard user={user} />
      ) : role === "admin" ? (
        <AdminDashboard user={user} />
      ) : (
        <UserDashboard user={user} />
      )}
    </Suspense>
  );
}
