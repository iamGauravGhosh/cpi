import Link from "next/link";

import { StatusBadge } from "@/components/dashboard/status-badge";
import { CATEGORY_LABELS, type IssueCategory, type IssueStatus } from "@/lib/civic/constants";
import { daysSince, formatDate, isEscalationDue } from "@/lib/civic/format";
import { cn } from "@/lib/utils";

export type StaffIssueRowData = {
  id: string;
  title: string;
  category: IssueCategory;
  status: IssueStatus;
  area: string | null;
  address: string | null;
  createdAt: Date;
  waitDays: number;
  escalatedAt: Date | null;
  officialReference: string | null;
  reporter: { name: string };
  supports: { userId: string }[];
};

export function StaffIssueRow({ issue }: { issue: StaffIssueRowData }) {
  const overdue = isEscalationDue(issue);
  const pendingDays = daysSince(issue.createdAt);

  return (
    <Link
      href={`/dashboard/complaints/${issue.id}`}
      className={cn(
        "flex flex-col gap-2 rounded-xl border bg-muted/30 px-3 py-3 sm:flex-row sm:items-center sm:justify-between",
        overdue ? "border-amber-500/30" : undefined,
      )}
    >
      <div>
        <p className="font-medium">{issue.title}</p>
        <p className="mt-1 text-xs text-muted-foreground">
          {CATEGORY_LABELS[issue.category]}
          {issue.area ? ` · ${issue.area}` : ""} · {issue.reporter.name} · Filed{" "}
          {formatDate(issue.createdAt)}
          {issue.status !== "resolved" ? ` · ${pendingDays} days pending` : ""}
          {overdue ? " · Waiting period passed" : ""}
          {issue.officialReference ? ` · ${issue.officialReference}` : ""}
          {` · ${issue.supports.length + 1} affected`}
        </p>
      </div>
      <StatusBadge status={issue.status} />
    </Link>
  );
}
