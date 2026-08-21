import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { MapsProvider } from "@/components/dashboard/maps-provider";
import { parseUserRole } from "@/lib/auth/roles";
import { requireSession } from "@/lib/session";

export default async function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  const session = await requireSession();
  const role = parseUserRole(session.user.role);

  return (
    <MapsProvider>
      <div className="border-b bg-background/80">
        <div className="mx-auto w-full max-w-6xl px-4">
          <DashboardNav role={role} />
        </div>
      </div>
      {children}
    </MapsProvider>
  );
}
