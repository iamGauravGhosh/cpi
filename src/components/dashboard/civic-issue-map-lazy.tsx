"use client";

import dynamic from "next/dynamic";

import { MapSkeleton } from "@/components/dashboard/page-skeleton";

export const CivicIssueMap = dynamic(
  () =>
    import("@/components/dashboard/civic-issue-map").then(
      (mod) => mod.CivicIssueMap,
    ),
  {
    ssr: false,
    loading: () => <MapSkeleton />,
  },
);
