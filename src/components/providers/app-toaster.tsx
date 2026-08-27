"use client";

import dynamic from "next/dynamic";

export const AppToaster = dynamic(
  () => import("@/components/ui/sonner").then((mod) => mod.Toaster),
  { ssr: false },
);
