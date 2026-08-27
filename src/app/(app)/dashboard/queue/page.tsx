import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import {
  CaseNoteForm,
  StaffQuickActions,
  StatusUpdateForm,
} from "@/components/dashboard/complaint-actions";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { parseUserRole } from "@/lib/auth/roles";
import { CATEGORY_LABELS, type IssueStatus } from "@/lib/civic/constants";
import { daysSince, formatDate, isEscalationDue } from "@/lib/civic/format";
import {
  getEscalatedQueue,
  getOfficerQueue,
  getOpenQueue,
  sortByUrgency,
} from "@/lib/civic/queries";
import { DashboardPageSkeleton } from "@/components/dashboard/page-skeleton";
import { requireStaff } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Complaint queue",
};

export default function QueuePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <QueueList searchParams={searchParams} />
    </Suspense>
  );
}

async function QueueList({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await requireStaff();
  const role = parseUserRole(session.user.role);
  const params = await searchParams;
  const filter = typeof params.status === "string" ? params.status : "all";

  const issues =
    role === "supervisor"
      ? await getEscalatedQueue()
      : role === "officer"
        ? await getOfficerQueue()
        : await getOpenQueue();

  const sorted = sortByUrgency(issues);
  const visible =
    filter === "all"
      ? sorted
      : filter === "overdue"
        ? sorted.filter((issue) => isEscalationDue(issue))
        : sorted.filter((issue) => issue.status === filter);

  const filters =
    role === "supervisor"
      ? [
          { id: "all", label: "All" },
          { id: "overdue", label: "Still overdue" },
        ]
      : [
          { id: "all", label: "All" },
          { id: "reported", label: "Pending" },
          { id: "filed", label: "Filed" },
          { id: "in_progress", label: "In progress" },
          { id: "overdue", label: "Overdue" },
          ...(role === "admin"
            ? [{ id: "escalated", label: "Escalated" }]
            : []),
        ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {role === "supervisor"
            ? "Escalated complaints"
            : role === "officer"
              ? "Officer inbox"
              : "Complaint queue"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {role === "supervisor"
            ? "These reached you because an officer did not close them in time."
            : role === "admin"
              ? "Citywide open complaints. Officers and supervisors own the handling; assign those roles from Users."
              : "Inspect, leave a case note, update status, and keep the citizen informed."}
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {filters.map((item) => (
          <Link
            key={item.id}
            href={
              item.id === "all"
                ? "/dashboard/queue"
                : `/dashboard/queue?status=${item.id}`
            }
            className={buttonVariants({
              variant: filter === item.id ? "default" : "outline",
              size: "sm",
            })}
          >
            {item.label}
          </Link>
        ))}
      </div>

      <div className="grid gap-4">
        {visible.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Queue is clear</CardTitle>
              <CardDescription>
                Nothing in this filter right now.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          visible.map((issue) => {
            const overdue = isEscalationDue(issue);

            return (
              <Card
                key={issue.id}
                className={cn(overdue ? "border-amber-500/30" : undefined)}
              >
                <CardHeader className="border-b">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <CardTitle>
                        <Link
                          href={`/dashboard/complaints/${issue.id}`}
                          className="hover:underline"
                        >
                          {issue.title}
                        </Link>
                      </CardTitle>
                      <CardDescription>
                        {CATEGORY_LABELS[issue.category]}
                        {issue.department ? ` · ${issue.department}` : ""}
                        {issue.area ? ` · ${issue.area}` : ""} ·{" "}
                        {issue.reporter.name} · {formatDate(issue.createdAt)} ·{" "}
                        {daysSince(issue.createdAt)} days pending
                        {overdue ? " · Waiting period passed" : ""}
                        {` · ${issue.supports.length + 1} affected`}
                      </CardDescription>
                    </div>
                    <StatusBadge status={issue.status as IssueStatus} />
                  </div>
                </CardHeader>
                <CardContent className="grid gap-4 pt-4">
                  <p className="line-clamp-3 text-sm text-muted-foreground">
                    {issue.description}
                  </p>
                  <StaffQuickActions
                    issueId={issue.id}
                    status={issue.status}
                    role={role}
                  />
                  <StatusUpdateForm
                    issueId={issue.id}
                    status={issue.status}
                    allowStaff
                  />
                  <CaseNoteForm issueId={issue.id} />
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
