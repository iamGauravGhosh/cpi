import "server-only";

import { and, count, desc, eq, gte, lte, ne, notInArray, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { cache } from "react";

import { db } from "@/db";
import { civicIssue, issueSupport } from "@/db/schema";
import type { IssueCategory, IssueStatus } from "@/lib/civic/constants";
import { daysSince, isEscalationDue } from "@/lib/civic/format";

export const CIVIC_ISSUES_TAG = "civic-issues";

const issueListColumns = {
  id: true as const,
  reporterId: true as const,
  title: true as const,
  description: true as const,
  category: true as const,
  department: true as const,
  status: true as const,
  latitude: true as const,
  longitude: true as const,
  address: true as const,
  area: true as const,
  officialReference: true as const,
  waitDays: true as const,
  escalatedAt: true as const,
  resolvedAt: true as const,
  createdAt: true as const,
  updatedAt: true as const,
};

const issueListRelations = {
  reporter: {
    columns: {
      id: true as const,
      name: true as const,
    },
  },
  supports: {
    columns: {
      userId: true as const,
    },
  },
};

const issueWithRelations = {
  reporter: {
    columns: {
      id: true as const,
      name: true as const,
    },
  },
  supports: true as const,
  attachments: true as const,
  events: true as const,
};

export type CivicIssueRecord = NonNullable<
  Awaited<ReturnType<typeof getIssueById>>
>;

export const getIssueById = cache(async (id: string) => {
  return db.query.civicIssue.findFirst({
    where: eq(civicIssue.id, id),
    with: issueWithRelations,
  });
});

export const getUserIssues = cache(async (userId: string) => {
  const [owned, supported] = await Promise.all([
    db.query.civicIssue.findMany({
      where: eq(civicIssue.reporterId, userId),
      columns: issueListColumns,
      with: issueListRelations,
      orderBy: desc(civicIssue.createdAt),
    }),
    db.query.issueSupport.findMany({
      where: eq(issueSupport.userId, userId),
      with: {
        issue: {
          columns: issueListColumns,
          with: issueListRelations,
        },
      },
    }),
  ]);

  const byId = new Map(owned.map((issue) => [issue.id, issue]));
  for (const row of supported) {
    if (row.issue && !byId.has(row.issue.id)) {
      byId.set(row.issue.id, row.issue);
    }
  }

  return [...byId.values()].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );
});

export async function getPublicIssues() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CIVIC_ISSUES_TAG);

  return db.query.civicIssue.findMany({
    columns: issueListColumns,
    with: issueListRelations,
    orderBy: desc(civicIssue.createdAt),
  });
}

export async function getOpenPublicIssueCount() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CIVIC_ISSUES_TAG);

  const [row] = await db
    .select({ value: count() })
    .from(civicIssue)
    .where(ne(civicIssue.status, "resolved"));

  return Number(row?.value ?? 0);
}

export const getStaffIssues = cache(async () => {
  return db.query.civicIssue.findMany({
    columns: issueListColumns,
    with: issueListRelations,
    orderBy: desc(civicIssue.createdAt),
  });
});

export const getOpenQueue = cache(async () => {
  return db.query.civicIssue.findMany({
    where: ne(civicIssue.status, "resolved"),
    columns: issueListColumns,
    with: issueListRelations,
    orderBy: desc(civicIssue.createdAt),
  });
});

export const getOfficerQueue = cache(async () => {
  return db.query.civicIssue.findMany({
    where: notInArray(civicIssue.status, ["resolved", "escalated"]),
    columns: issueListColumns,
    with: issueListRelations,
    orderBy: desc(civicIssue.createdAt),
  });
});

export const getEscalatedQueue = cache(async () => {
  return db.query.civicIssue.findMany({
    where: eq(civicIssue.status, "escalated"),
    columns: issueListColumns,
    with: issueListRelations,
    orderBy: desc(civicIssue.updatedAt),
  });
});

export async function findNearbyIssues(input: {
  latitude: number;
  longitude: number;
  excludeId?: string;
  category?: IssueCategory;
}) {
  const delta = 0.004;
  const filters = [
    gte(civicIssue.latitude, input.latitude - delta),
    lte(civicIssue.latitude, input.latitude + delta),
    gte(civicIssue.longitude, input.longitude - delta),
    lte(civicIssue.longitude, input.longitude + delta),
    ne(civicIssue.status, "resolved"),
  ];

  if (input.excludeId) {
    filters.push(ne(civicIssue.id, input.excludeId));
  }
  if (input.category) {
    filters.push(eq(civicIssue.category, input.category));
  }

  return db.query.civicIssue.findMany({
    where: and(...filters),
    with: {
      supports: true as const,
    },
    limit: 8,
    orderBy: desc(civicIssue.createdAt),
  });
}

export function summarizeIssues<
  T extends {
    status: IssueStatus;
    createdAt: Date;
    waitDays: number;
    escalatedAt: Date | null;
    reporterId: string;
  },
>(issues: T[], userId: string) {
  const mine = issues.filter((issue) => issue.reporterId === userId);
  const open = mine.filter((issue) => issue.status !== "resolved");
  const resolved = mine.filter((issue) => issue.status === "resolved");
  const inProgress = mine.filter((issue) => issue.status === "in_progress");
  const escalated = mine.filter((issue) => issue.status === "escalated");
  const readyToEscalate = mine.filter((issue) => isEscalationDue(issue));

  return {
    total: mine.length,
    open: open.length,
    resolved: resolved.length,
    inProgress: inProgress.length,
    escalated: escalated.length,
    readyToEscalate: readyToEscalate.length,
    oldestOpenDays: open.reduce((max, issue) => {
      return Math.max(max, daysSince(issue.createdAt));
    }, 0),
  };
}

type StaffIssueShape = {
  status: IssueStatus;
  createdAt: Date;
  waitDays: number;
  escalatedAt: Date | null;
  category: IssueCategory;
  department: string | null;
  area: string | null;
};

export function summarizeStaffIssues<T extends StaffIssueShape>(issues: T[]) {
  const open = issues.filter((issue) => issue.status !== "resolved");
  const awaitingOfficer = open.filter((issue) => issue.status !== "escalated");
  const incoming = issues.filter(
    (issue) => issue.status === "reported" || issue.status === "filed",
  );
  const inProgress = issues.filter((issue) => issue.status === "in_progress");
  const escalated = issues.filter((issue) => issue.status === "escalated");
  const resolved = issues.filter((issue) => issue.status === "resolved");
  const officerOverdue = awaitingOfficer.filter((issue) => isEscalationDue(issue));
  const escalatedOverdue = escalated.filter((issue) => isEscalationDue(issue));

  return {
    total: issues.length,
    open: open.length,
    incoming: incoming.length,
    inProgress: inProgress.length,
    escalated: escalated.length,
    resolved: resolved.length,
    officerOverdue: officerOverdue.length,
    escalatedOverdue: escalatedOverdue.length,
    oldestOpenDays: open.reduce((max, issue) => {
      return Math.max(max, daysSince(issue.createdAt));
    }, 0),
  };
}

export function sortByUrgency<T extends StaffIssueShape>(issues: T[]) {
  return [...issues].sort((a, b) => {
    const aDue = isEscalationDue(a) ? 1 : 0;
    const bDue = isEscalationDue(b) ? 1 : 0;
    if (aDue !== bDue) {
      return bDue - aDue;
    }
    return a.createdAt.getTime() - b.createdAt.getTime();
  });
}

export function groupStaffByDepartment<T extends StaffIssueShape>(issues: T[]) {
  const map = new Map<
    string,
    { department: string; open: number; overdue: number }
  >();

  for (const issue of issues) {
    if (issue.status === "resolved") {
      continue;
    }
    const department = issue.department?.trim() || "Unassigned department";
    const row = map.get(department) ?? {
      department,
      open: 0,
      overdue: 0,
    };
    row.open += 1;
    if (isEscalationDue(issue)) {
      row.overdue += 1;
    }
    map.set(department, row);
  }

  return [...map.values()].sort((a, b) => b.overdue - a.overdue || b.open - a.open);
}

export async function getAccountabilityStats() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CIVIC_ISSUES_TAG);

  const [areaRows, categoryRows] = await Promise.all([
    db
      .select({
        area: sql<string>`coalesce(${civicIssue.area}, 'Unspecified')`.as(
          "area",
        ),
        issues: count(),
        resolved:
          sql<number>`sum(case when ${civicIssue.status} = 'resolved' then 1 else 0 end)`.as(
            "resolved",
          ),
        pending:
          sql<number>`sum(case when ${civicIssue.status} <> 'resolved' then 1 else 0 end)`.as(
            "pending",
          ),
      })
      .from(civicIssue)
      .groupBy(sql`coalesce(${civicIssue.area}, 'Unspecified')`)
      .orderBy(desc(count())),
    db
      .select({
        category: civicIssue.category,
        reports: count(),
        avgDays: sql<number | null>`round(
          avg(
            extract(
              epoch from (
                coalesce(${civicIssue.resolvedAt}, now()) - ${civicIssue.createdAt}
              )
            ) / 86400
          )::numeric
        , 1)`.as("avg_days"),
      })
      .from(civicIssue)
      .groupBy(civicIssue.category)
      .orderBy(desc(count())),
  ]);

  return {
    areas: areaRows.map((row) => ({
      area: row.area,
      issues: Number(row.issues),
      resolved: Number(row.resolved),
      pending: Number(row.pending),
    })),
    categories: categoryRows.map((row) => ({
      category: row.category,
      reports: Number(row.reports),
      avgDays: row.avgDays === null ? null : Number(row.avgDays),
    })),
  };
}


