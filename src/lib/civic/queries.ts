import "server-only";

import { and, count, desc, eq, gte, lte, ne, sql } from "drizzle-orm";

import { db } from "@/db";
import { civicIssue, issueSupport } from "@/db/schema";
import type { IssueCategory, IssueStatus } from "@/lib/civic/constants";
import { daysSince, isEscalationDue } from "@/lib/civic/format";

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

export async function getIssueById(id: string) {
  return db.query.civicIssue.findFirst({
    where: eq(civicIssue.id, id),
    with: issueWithRelations,
  });
}

export async function getUserIssues(userId: string) {
  const [owned, supported] = await Promise.all([
    db.query.civicIssue.findMany({
      where: eq(civicIssue.reporterId, userId),
      with: issueWithRelations,
      orderBy: desc(civicIssue.createdAt),
    }),
    db.query.issueSupport.findMany({
      where: eq(issueSupport.userId, userId),
      with: {
        issue: {
          with: issueWithRelations,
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
}

export async function getPublicIssues() {
  return db.query.civicIssue.findMany({
    with: {
      reporter: {
        columns: { id: true as const, name: true as const },
      },
      supports: true as const,
    },
    orderBy: desc(civicIssue.createdAt),
  });
}

export async function getOpenQueue() {
  return db.query.civicIssue.findMany({
    where: ne(civicIssue.status, "resolved"),
    with: issueWithRelations,
    orderBy: desc(civicIssue.createdAt),
  });
}

export async function getEscalatedQueue() {
  return db.query.civicIssue.findMany({
    where: eq(civicIssue.status, "escalated"),
    with: issueWithRelations,
    orderBy: desc(civicIssue.updatedAt),
  });
}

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

export async function getAccountabilityStats() {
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


