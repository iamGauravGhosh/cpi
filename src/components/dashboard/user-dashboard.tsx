import Link from "next/link";
import { ArrowRight, Bell, Clock3, CircleCheck, MapPinned } from "lucide-react";

import { AccountabilitySnapshot } from "@/components/dashboard/accountability-snapshot";
import { StatCard } from "@/components/dashboard/stat-card";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { daysSince, formatDate, isEscalationDue } from "@/lib/civic/format";
import {
  getAccountabilityStats,
  getPublicIssues,
  getUserIssues,
  summarizeIssues,
} from "@/lib/civic/queries";
import {
  COMPLAINT_PATH,
  isAdminRole,
  parseUserRole,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  type UserRole,
} from "@/lib/auth/roles";
import { cn } from "@/lib/utils";

const roleBadgeVariant: Record<UserRole, "default" | "secondary" | "outline"> = {
  user: "secondary",
  officer: "outline",
  supervisor: "default",
  admin: "default",
};

export async function UserDashboard({
  user,
}: {
  user: { id: string; name: string; role?: string | null };
}) {
  const role = parseUserRole(user.role);
  const isAdmin = isAdminRole(user.role);

  const [mine, publicIssues, stats] = await Promise.all([
    getUserIssues(user.id),
    getPublicIssues(),
    getAccountabilityStats(),
  ]);

  const summary = summarizeIssues(mine, user.id);
  const alerts = mine.filter((issue) => isEscalationDue(issue));
  const recent = mine.slice(0, 5);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Hello, {user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-muted-foreground">
            Track complaints, escalate when nothing happens, and see what the
            neighbourhood is reporting.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={roleBadgeVariant[role]}>{ROLE_LABELS[role]}</Badge>
          <Link href="/dashboard/report" className={buttonVariants()}>
            Report an issue
            <ArrowRight />
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open complaints"
          value={summary.open}
          hint={`${summary.total} total`}
          icon={Clock3}
        />
        <StatCard
          label="Ready to escalate"
          value={summary.readyToEscalate}
          hint="Waiting period has passed"
          icon={Bell}
          tone={summary.readyToEscalate ? "warn" : "default"}
        />
        <StatCard
          label="Resolved"
          value={summary.resolved}
          hint="Closed from your tracker"
          icon={CircleCheck}
        />
        <StatCard
          label="Area reports"
          value={publicIssues.filter((issue) => issue.status !== "resolved").length}
          hint="Unresolved on the public map"
          icon={MapPinned}
        />
      </div>

      {alerts.length ? (
        <Card className="border-amber-500/20">
          <CardHeader>
            <CardTitle>Escalation ready</CardTitle>
            <CardDescription>
              These complaints have stayed unresolved past the waiting period.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {alerts.map((issue) => (
              <Link
                key={issue.id}
                href={`/dashboard/complaints/${issue.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 px-3 py-3"
              >
                <div>
                  <p className="font-medium">{issue.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {daysSince(issue.createdAt)} days pending
                  </p>
                </div>
                <StatusBadge status={issue.status} />
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>My complaints</CardTitle>
                <CardDescription>
                  One list, even when the official filing lives on another portal.
                </CardDescription>
              </div>
              <Link
                href="/dashboard/complaints"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 pt-4">
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                You have not reported an issue yet. Start with a photo and a pin
                on the map.
              </p>
            ) : (
              recent.map((issue) => (
                <Link
                  key={issue.id}
                  href={`/dashboard/complaints/${issue.id}`}
                  className="flex items-start justify-between gap-4 rounded-xl border bg-muted/40 px-3 py-3"
                >
                  <div>
                    <p className="font-medium">{issue.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Filed {formatDate(issue.createdAt)}
                      {issue.status !== "resolved"
                        ? ` · ${daysSince(issue.createdAt)} days pending`
                        : ""}
                    </p>
                  </div>
                  <StatusBadge status={issue.status} />
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Your path</CardTitle>
            <CardDescription>{ROLE_DESCRIPTIONS[role]}</CardDescription>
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
            {isAdmin ? (
              <Link
                href="/dashboard/users"
                className={cn(buttonVariants({ variant: "outline" }), "mt-4")}
              >
                Manage user roles
              </Link>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <AccountabilitySnapshot areas={stats.areas} categories={stats.categories} />
    </div>
  );
}
