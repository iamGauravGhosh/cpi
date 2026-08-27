import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { StatusBadge } from "@/components/dashboard/status-badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CATEGORY_LABELS, type IssueStatus } from "@/lib/civic/constants";
import { daysSince, formatDate, isEscalationDue } from "@/lib/civic/format";
import { DashboardPageSkeleton } from "@/components/dashboard/page-skeleton";
import { getUserIssues } from "@/lib/civic/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "My complaints",
};

export default function ComplaintsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <ComplaintsList searchParams={searchParams} />
    </Suspense>
  );
}

async function ComplaintsList({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const filter =
    typeof params.status === "string" ? params.status : "all";
  const issues = await getUserIssues(session.user.id);
  const visible =
    filter === "all"
      ? issues
      : issues.filter((issue) => issue.status === filter);

  const filters: { id: string; label: string }[] = [
    { id: "all", label: "All" },
    { id: "reported", label: "Pending" },
    { id: "filed", label: "Filed" },
    { id: "in_progress", label: "In progress" },
    { id: "escalated", label: "Escalated" },
    { id: "resolved", label: "Resolved" },
  ];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            My complaints
          </h1>
          <p className="text-sm text-muted-foreground">
            Personal tracking for every civic issue you reported or joined.
          </p>
        </div>
        <Link href="/dashboard/report" className={buttonVariants()}>
          New report
        </Link>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {filters.map((item) => (
          <Link
            key={item.id}
            href={
              item.id === "all"
                ? "/dashboard/complaints"
                : `/dashboard/complaints?status=${item.id}`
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

      <Card>
        <CardHeader>
          <CardTitle>
            {visible.length} {visible.length === 1 ? "complaint" : "complaints"}
          </CardTitle>
          <CardDescription>
            Status stays here even when the official ticket is on another portal.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {visible.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing in this filter. Report an issue to start tracking.
            </p>
          ) : (
            visible.map((issue) => (
              <Link
                key={issue.id}
                href={`/dashboard/complaints/${issue.id}`}
                className="flex flex-col gap-2 rounded-xl border bg-muted/30 px-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-medium">{issue.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {CATEGORY_LABELS[issue.category]} · Filed{" "}
                    {formatDate(issue.createdAt)}
                    {issue.status !== "resolved"
                      ? ` · ${daysSince(issue.createdAt)} days pending`
                      : ""}
                    {isEscalationDue(issue) ? " · Escalation available" : ""}
                  </p>
                </div>
                <StatusBadge status={issue.status as IssueStatus} />
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
