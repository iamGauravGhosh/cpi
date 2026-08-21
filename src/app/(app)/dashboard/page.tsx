import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  COMPLAINT_PATH,
  isAdminRole,
  parseUserRole,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  type UserRole,
} from "@/lib/auth/roles";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Dashboard",
};

const roleBadgeVariant: Record<UserRole, "default" | "secondary" | "outline"> = {
  user: "secondary",
  officer: "outline",
  supervisor: "default",
  admin: "default",
};

export default async function DashboardPage() {
  const session = await requireSession();
  const role = parseUserRole(session.user.role);
  const isAdmin = isAdminRole(session.user.role);

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Dashboard
        </h1>
        <p className="text-sm text-muted-foreground">
          Your CivicResolve profile.
        </p>
      </div>
      <Card className="max-w-md">
        <CardHeader>
          <CardTitle>{session.user.name}</CardTitle>
          <CardDescription>Signed in as {session.user.email}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm text-muted-foreground">Role</span>
            <Badge variant={roleBadgeVariant[role]}>{ROLE_LABELS[role]}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {ROLE_DESCRIPTIONS[role]}
          </p>
          {isAdmin ? (
            <Link
              href="/dashboard/users"
              className={buttonVariants({ variant: "outline" })}
            >
              Manage user roles
            </Link>
          ) : null}
        </CardContent>
      </Card>
      {role === "user" ? <UserEscalationCard /> : null}
      {role === "officer" ? (
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle>If you cannot resolve a complaint</CardTitle>
            <CardDescription>
              You are the first handler, not the last. Overdue complaints are
              escalated to a Supervisor so the user is not stuck with a silent
              officer.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}
      {role === "supervisor" ? (
        <Card className="max-w-xl">
          <CardHeader>
            <CardTitle>Escalated complaints</CardTitle>
            <CardDescription>
              Users reach you when an officer does not act in time. Your job is
              to take over, chase the department, and keep the user informed.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}
    </div>
  );
}

function UserEscalationCard() {
  return (
    <Card className="max-w-xl">
      <CardHeader>
        <CardTitle>If an officer does not work</CardTitle>
        <CardDescription>
          You do not have to keep waiting on the same person. CivicResolve moves
          the complaint up.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="grid gap-4">
          {COMPLAINT_PATH.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {index + 1}
              </span>
              <div>
                <p className="font-medium">{step.title}</p>
                <p className="text-sm text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
