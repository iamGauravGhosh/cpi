"use client";

import dynamic from "next/dynamic";

export const IssueLocationMap = dynamic(
  () =>
    import("@/components/dashboard/issue-location-map").then(
      (mod) => mod.IssueLocationMap,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-56 animate-pulse rounded-xl bg-muted" aria-hidden="true" />
    ),
  },
);
