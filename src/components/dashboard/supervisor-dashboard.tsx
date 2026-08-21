import Link from "next/link";
import { ArrowRight, Bell, CircleCheck, ShieldAlert, Timer } from "lucide-react";

import { AccountabilitySnapshot } from "@/components/dashboard/accountability-snapshot";
import { StaffIssueRow } from "@/components/dashboard/staff-issue-row";
import { StatCard } from "@/components/dashboard/stat-card";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/auth/roles";
import { isEscalationDue } from "@/lib/civic/format";
import {
  getAccountabilityStats,
  getStaffIssues,
  sortByUrgency,
  summarizeStaffIssues,
} from "@/lib/civic/queries";

export async function SupervisorDashboard({
  user,
}: {
  user: { id: string; name: string; role?: string | null };
}) {
  const [issues, stats] = await Promise.all([
    getStaffIssues(),
    getAccountabilityStats(),
  ]);

  const summary = summarizeStaffIssues(issues);
  const escalated = sortByUrgency(
    issues.filter((issue) => issue.status === "escalated"),
  );
  const officerBacklog = sortByUrgency(
    issues.filter(
      (issue) =>
        issue.status !== "resolved" &&
        issue.status !== "escalated" &&
        isEscalationDue(issue),
    ),
  );
  const escalatedOverdue = escalated.filter((issue) => isEscalationDue(issue));

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Supervisor desk, {user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-muted-foreground">
            {ROLE_DESCRIPTIONS.supervisor} Review escalations, overdue officer
            cases, and the areas that keep failing.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{ROLE_LABELS.supervisor}</Badge>
          <Link href="/dashboard/queue" className={buttonVariants()}>
            Open escalations
            <ArrowRight />
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Escalated"
          value={summary.escalated}
          hint="Waiting on supervisor action"
          icon={ShieldAlert}
        />
        <StatCard
          label="Officer overdue"
          value={summary.officerOverdue}
          hint="Waiting period passed, not escalated"
          icon={Timer}
          tone={summary.officerOverdue ? "warn" : "default"}
        />
        <StatCard
          label="Still overdue"
          value={summary.escalatedOverdue}
          hint="Escalated and still unresolved"
          icon={Bell}
          tone={summary.escalatedOverdue ? "warn" : "default"}
        />
        <StatCard
          label="Resolved"
          value={summary.resolved}
          hint={`${summary.open} still open citywide`}
          icon={CircleCheck}
        />
      </div>

      {escalatedOverdue.length ? (
        <Card className="border-amber-500/20">
          <CardHeader>
            <CardTitle>Escalations past the next window</CardTitle>
            <CardDescription>
              These already reached a supervisor and are still waiting. The
              citizen can now take the RTI or appeal path.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {escalatedOverdue.slice(0, 6).map((issue) => (
              <StaffIssueRow key={issue.id} issue={issue} />
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Escalated complaints</CardTitle>
                <CardDescription>
                  Citizens moved these up because an officer did not close them
                  in time.
                </CardDescription>
              </div>
              <Link
                href="/dashboard/queue"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 pt-4">
            {escalated.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No escalated complaints right now.
              </p>
            ) : (
              escalated.slice(0, 8).map((issue) => (
                <StaffIssueRow key={issue.id} issue={issue} />
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Officer backlog</CardTitle>
            <CardDescription>
              Waiting period has passed and the officer has not finished. Open
              the case now, or wait for the citizen to escalate.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {officerBacklog.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Officers are within the waiting period on open cases.
              </p>
            ) : (
              officerBacklog.slice(0, 8).map((issue) => (
                <StaffIssueRow key={issue.id} issue={issue} />
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <AccountabilitySnapshot
        title="Where work is stalling"
        description="Area-wise and issue-wise pressure across CivicResolve."
        areas={stats.areas}
        categories={stats.categories}
      />
    </div>
  );
}
