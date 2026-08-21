import Link from "next/link";
import { ArrowRight, Bell, CircleCheck, ClipboardList, Timer } from "lucide-react";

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from "@/lib/auth/roles";
import { isEscalationDue } from "@/lib/civic/format";
import {
  getAccountabilityStats,
  getStaffIssues,
  groupStaffByDepartment,
  sortByUrgency,
  summarizeStaffIssues,
} from "@/lib/civic/queries";

export async function OfficerDashboard({
  user,
}: {
  user: { id: string; name: string; role?: string | null };
}) {
  const [issues, stats] = await Promise.all([
    getStaffIssues(),
    getAccountabilityStats(),
  ]);

  const summary = summarizeStaffIssues(issues);
  const inbox = sortByUrgency(
    issues.filter(
      (issue) => issue.status !== "resolved" && issue.status !== "escalated",
    ),
  );
  const overdue = inbox.filter((issue) => isEscalationDue(issue));
  const departments = groupStaffByDepartment(inbox);
  const handedOff = issues
    .filter((issue) => issue.status === "escalated")
    .slice(0, 4);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Officer desk, {user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-muted-foreground">
            {ROLE_DESCRIPTIONS.officer} Inspect new reports, update status, and
            close them before the waiting period runs out.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{ROLE_LABELS.officer}</Badge>
          <Link href="/dashboard/queue" className={buttonVariants()}>
            Open inbox
            <ArrowRight />
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="New / filed"
          value={summary.incoming}
          hint="Waiting for first action"
          icon={ClipboardList}
        />
        <StatCard
          label="In progress"
          value={summary.inProgress}
          hint="Currently being handled"
          icon={Timer}
        />
        <StatCard
          label="Overdue"
          value={summary.officerOverdue}
          hint="Waiting period has passed"
          icon={Bell}
          tone={summary.officerOverdue ? "warn" : "default"}
        />
        <StatCard
          label="Resolved"
          value={summary.resolved}
          hint={`${summary.open} still open citywide`}
          icon={CircleCheck}
        />
      </div>

      {overdue.length ? (
        <Card className="border-amber-500/20">
          <CardHeader>
            <CardTitle>Needs action now</CardTitle>
            <CardDescription>
              These complaints have waited past the officer response window. If
              they stay unresolved, the citizen can escalate to a supervisor.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2">
            {overdue.slice(0, 6).map((issue) => (
              <StaffIssueRow key={issue.id} issue={issue} />
            ))}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <Card>
          <CardHeader className="border-b">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Officer inbox</CardTitle>
                <CardDescription>
                  Open complaints that have not been escalated yet. Oldest and
                  overdue cases are listed first.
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
            {inbox.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No open complaints in the officer queue.
              </p>
            ) : (
              inbox.slice(0, 8).map((issue) => (
                <StaffIssueRow key={issue.id} issue={issue} />
              ))
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>By department</CardTitle>
              <CardDescription>
                Where the current officer workload is sitting.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {departments.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No open departmental workload.
                </p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Department</TableHead>
                      <TableHead>Open</TableHead>
                      <TableHead>Overdue</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {departments.map((row) => (
                      <TableRow key={row.department}>
                        <TableCell className="font-medium">
                          {row.department}
                        </TableCell>
                        <TableCell>{row.open}</TableCell>
                        <TableCell>{row.overdue}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Handed to supervisor</CardTitle>
              <CardDescription>
                Escalated because they were not closed in time.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2">
              {handedOff.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Nothing has been escalated from the officer queue.
                </p>
              ) : (
                handedOff.map((issue) => (
                  <StaffIssueRow key={issue.id} issue={issue} />
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <AccountabilitySnapshot
        title="Area pressure"
        description="Use this to see which wards and issue types keep coming back."
        areas={stats.areas}
        categories={stats.categories}
      />
    </div>
  );
}
