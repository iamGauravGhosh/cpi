import { Suspense } from "react";

import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { MapsProvider } from "@/components/dashboard/maps-provider";
import { DashboardNavSkeleton } from "@/components/dashboard/page-skeleton";
import { parseUserRole } from "@/lib/auth/roles";
import { requireSession } from "@/lib/session";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <>
      <link rel="preconnect" href="https://maps.googleapis.com" />
      <link rel="preconnect" href="https://maps.gstatic.com" />
      <MapsProvider>
        <div className="border-b bg-background/80">
          <div className="mx-auto w-full max-w-6xl px-4">
            <Suspense fallback={<DashboardNavSkeleton />}>
              <DashboardNavFromSession />
            </Suspense>
          </div>
        </div>
        {children}
      </MapsProvider>
    </>
  );
}

async function DashboardNavFromSession() {
  const session = await requireSession();
  return <DashboardNav role={parseUserRole(session.user.role)} />;
}
