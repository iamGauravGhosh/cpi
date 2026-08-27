import type { Metadata } from "next";
import { Suspense } from "react";

import { FormSkeleton } from "@/components/dashboard/page-skeleton";
import { ReportIssueForm } from "@/components/dashboard/report-issue-form";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Report an issue",
};

export default function ReportIssuePage() {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <ReportIssueContent />
    </Suspense>
  );
}

async function ReportIssueContent() {
  await requireSession();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          Report an issue
        </h1>
        <p className="text-sm text-muted-foreground">
          AI finds the department, drafts the complaint, and places it on the
          civic map.
        </p>
      </div>
      <ReportIssueForm />
    </div>
  );
}
