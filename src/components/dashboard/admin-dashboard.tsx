import Link from "next/link";
import { ArrowRight, Bell, Shield, UserCog, Users } from "lucide-react";

import { AccountabilitySnapshot } from "@/components/dashboard/accountability-snapshot";
import { RoleSelect } from "@/components/dashboard/role-select";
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
import { getRecentUsers, getUserRoleCounts } from "@/lib/auth/queries";
import {
  parseUserRole,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  USER_ROLES,
} from "@/lib/auth/roles";
import { isEscalationDue } from "@/lib/civic/format";
import {
  getAccountabilityStats,
  getStaffIssues,
  groupStaffByDepartment,
  sortByUrgency,
  summarizeStaffIssues,
} from "@/lib/civic/queries";
import { cn } from "@/lib/utils";

export async function AdminDashboard({
  user,
}: {
  user: { id: string; name: string; role?: string | null };
}) {
  const [directory, roleCounts, issues, stats] = await Promise.all([
    getRecentUsers(8),
    getUserRoleCounts(),
    getStaffIssues(),
    getAccountabilityStats(),
  ]);

  const summary = summarizeStaffIssues(issues);
  const overdue = sortByUrgency(
    issues.filter(
      (issue) => issue.status !== "resolved" && isEscalationDue(issue),
    ),
  );
  const departments = groupStaffByDepartment(
    issues.filter((issue) => issue.status !== "resolved"),
  );
  const missingOfficers = roleCounts.byRole.officer === 0;
  const missingSupervisors = roleCounts.byRole.supervisor === 0;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Admin desk, {user.name.split(" ")[0]}
          </h1>
          <p className="text-sm text-muted-foreground">
            {ROLE_DESCRIPTIONS.admin} Assign officers and supervisors, then
            watch citywide pressure from here.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{ROLE_LABELS.admin}</Badge>
          <Link href="/dashboard/users" className={buttonVariants()}>
            Manage users
            <ArrowRight />
          </Link>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Accounts"
          value={roleCounts.total}
          hint={
            roleCounts.banned
              ? `${roleCounts.banned} banned`
              : "Signed-up accounts"
          }
          icon={Users}
        />
        <StatCard
          label="Officers"
          value={roleCounts.byRole.officer}
          hint="First-line complaint handlers"
          icon={UserCog}
        />
        <StatCard
          label="Supervisors"
          value={roleCounts.byRole.supervisor}
          hint="Take over after escalation"
          icon={Shield}
        />
        <StatCard
          label="Open citywide"
          value={summary.open}
          hint={`${summary.officerOverdue + summary.escalatedOverdue} past waiting period`}
          icon={Bell}
          tone={
            summary.officerOverdue + summary.escalatedOverdue
              ? "warn"
              : "default"
          }
        />
      </div>

      {missingOfficers || missingSupervisors ? (
        <Card className="border-amber-500/20">
          <CardHeader>
            <CardTitle>Staff coverage</CardTitle>
            <CardDescription>
              Complaints stay with citizens until you assign the people who
              handle them.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm">
            {missingOfficers ? (
              <p>
                No officers are assigned. New reports will sit until someone has
                the officer role.
              </p>
            ) : null}
            {missingSupervisors ? (
              <p>
                No supervisors are assigned. Escalations will have nowhere to
                go after the officer window.
              </p>
            ) : null}
            <Link
              href="/dashboard/users"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "mt-1 w-fit",
              )}
            >
              Assign roles
            </Link>
          </CardContent>
        </Card>
      ) : null}

      {overdue.length ? (
        <Card className="border-amber-500/20">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle>Past the waiting period</CardTitle>
                <CardDescription>
                  Officers and supervisors own these cases. Use this list to see
                  where work is stalling.
                </CardDescription>
              </div>
              <Link
                href="/dashboard/queue?status=overdue"
                className={buttonVariants({ variant: "ghost", size: "sm" })}
              >
                View queue
              </Link>
            </div>
          </CardHeader>
          <CardContent className="grid gap-2">
            {overdue.slice(0, 6).map((issue) => (
              <StaffIssueRow key={issue.id} issue={issue} />
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="border-b">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>Recent accounts</CardTitle>
              <CardDescription>
                Assign User, Officer, Supervisor, or Admin. You cannot change
                your own role.
              </CardDescription>
            </div>
            <Link
              href="/dashboard/users"
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              View all
            </Link>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {directory.length === 0 ? (
            <p className="text-sm text-muted-foreground">No users found.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {directory.map((account) => {
                  const role = parseUserRole(account.role);
                  const isSelf = account.id === user.id;

                  return (
                    <TableRow key={account.id}>
                      <TableCell className="font-medium">
                        <span className="flex items-center gap-2">
                          {account.name}
                          {account.banned ? (
                            <Badge variant="destructive">Banned</Badge>
                          ) : null}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {account.email}
                      </TableCell>
                      <TableCell>
                        <RoleSelect
                          userId={account.id}
                          role={role}
                          disabled={isSelf}
                        />
                        {isSelf ? (
                          <p className="mt-1 text-xs text-muted-foreground">
                            You cannot change your own role.
                          </p>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Role coverage</CardTitle>
            <CardDescription>
              Who can report, handle, escalate, and administer.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Role</TableHead>
                  <TableHead>People</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {USER_ROLES.map((role) => (
                  <TableRow key={role}>
                    <TableCell className="whitespace-normal">
                      <p className="font-medium">{ROLE_LABELS[role]}</p>
                      <p className="text-xs text-muted-foreground">
                        {ROLE_DESCRIPTIONS[role]}
                      </p>
                    </TableCell>
                    <TableCell>{roleCounts.byRole[role]}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By department</CardTitle>
            <CardDescription>
              Open workload sitting with civic departments.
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
