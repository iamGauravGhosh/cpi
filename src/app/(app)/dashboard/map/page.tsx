import type { Metadata } from "next";
import { Suspense } from "react";

import { CivicIssueMap } from "@/components/dashboard/civic-issue-map-lazy";
import { MapSkeleton } from "@/components/dashboard/page-skeleton";
import { getPublicIssues } from "@/lib/civic/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Civic map",
};

export default async function CivicMapPage() {
  const session = await requireSession();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Civic issue map
        </h1>
        <p className="text-sm text-muted-foreground">
          Recurring and unresolved problems, colour-coded by type. Confirm if
          an existing pin affects you too.
        </p>
      </div>
      <Suspense fallback={<MapSkeleton />}>
        <CivicMapPanel userId={session.user.id} />
      </Suspense>
    </div>
  );
}

async function CivicMapPanel({ userId }: { userId: string }) {
  const issues = await getPublicIssues();

  return (
    <CivicIssueMap
      issues={issues.map((issue) => ({
        id: issue.id,
        title: issue.title,
        category: issue.category,
        status: issue.status,
        latitude: issue.latitude,
        longitude: issue.longitude,
        address: issue.address,
        area: issue.area,
        affected: issue.supports.length + 1,
        isReporter: issue.reporterId === userId,
        supported: issue.supports.some((row) => row.userId === userId),
      }))}
    />
  );
}
