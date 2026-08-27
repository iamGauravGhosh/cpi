"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  Inbox,
  LayoutDashboard,
  MapPinned,
  PenLine,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { UserRole } from "@/lib/auth/roles";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  match?: "exact";
};

export function DashboardNav({ role }: { role: UserRole }) {
  const pathname = usePathname();
  const items: NavItem[] = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, match: "exact" },
  ];

  if (role === "officer" || role === "supervisor" || role === "admin") {
    items.push({
      href: "/dashboard/queue",
      label:
        role === "supervisor"
          ? "Escalations"
          : role === "admin"
            ? "Queue"
            : "Inbox",
      icon: Inbox,
    });
  }

  items.push(
    { href: "/dashboard/map", label: "Civic map", icon: MapPinned },
    { href: "/dashboard/complaints", label: "My complaints", icon: ClipboardList },
    { href: "/dashboard/report", label: "Report issue", icon: PenLine },
  );

  if (role === "admin") {
    items.push({ href: "/dashboard/users", label: "Users", icon: Users });
  }

  return (
    <nav className="-mb-px flex gap-1 overflow-x-auto">
      {items.map((item) => {
        const active =
          item.match === "exact"
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        const Icon = item.icon;

        return (
          <Link
            key={item.href}
            href={item.href}
            prefetch
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
