import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Bell, Clock3, CircleCheck, MapPinned } from "lucide-react";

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CATEGORY_LABELS } from "@/lib/civic/constants";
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
import { requireSession } from "@/lib/session";
import { cn } from "@/lib/utils";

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

  const [mine, publicIssues, stats] = await Promise.all([
    getUserIssues(session.user.id),
    getPublicIssues(),
    getAccountabilityStats(),
  ]);

  const summary = summarizeIssues(mine, session.user.id);
  const alerts = mine.filter((issue) => isEscalationDue(issue));
  const recent = mine.slice(0, 5);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Hello, {session.user.name.split(" ")[0]}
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

      <Card>
        <CardHeader>
          <CardTitle>Accountability snapshot</CardTitle>
          <CardDescription>
            Community totals from reports on CivicResolve.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="area" className="w-full">
            <TabsList>
              <TabsTrigger value="area">Area-wise</TabsTrigger>
              <TabsTrigger value="issue">Issue-wise</TabsTrigger>
            </TabsList>
            <TabsContent
              value="area"
              className="rounded-xl ring-1 ring-foreground/10"
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Area</TableHead>
                    <TableHead>Issues</TableHead>
                    <TableHead>Resolved</TableHead>
                    <TableHead>Pending</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.areas.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-muted-foreground">
                        No community data yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    stats.areas.map((row) => (
                      <TableRow key={row.area}>
                        <TableCell className="font-medium">{row.area}</TableCell>
                        <TableCell>{row.issues}</TableCell>
                        <TableCell>{row.resolved}</TableCell>
                        <TableCell>{row.pending}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TabsContent>
            <TabsContent
              value="issue"
              className="rounded-xl ring-1 ring-foreground/10"
            >
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Issue</TableHead>
                    <TableHead>Reports</TableHead>
                    <TableHead>Avg. days open</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stats.categories.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-muted-foreground">
                        No community data yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    stats.categories.map((row) => (
                      <TableRow key={row.category}>
                        <TableCell className="font-medium">
                          {CATEGORY_LABELS[row.category]}
                        </TableCell>
                        <TableCell>{row.reports}</TableCell>
                        <TableCell>
                          {row.avgDays == null ? "—" : `${row.avgDays} days`}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: number;
  hint: string;
  icon: typeof Clock3;
  tone?: "default" | "warn";
}) {
  return (
    <Card className={tone === "warn" && value > 0 ? "border-amber-500/30" : undefined}>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardDescription>{label}</CardDescription>
          <CardTitle className="font-heading text-3xl">{value}</CardTitle>
        </div>
        <span className="rounded-lg bg-muted p-2 text-muted-foreground">
          <Icon className="size-4" />
        </span>
      </CardHeader>
      <CardContent className="text-xs text-muted-foreground">{hint}</CardContent>
    </Card>
  );
}
