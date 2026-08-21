import type { Metadata } from "next";

import { ReportIssueForm } from "@/components/dashboard/report-issue-form";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Report an issue",
};

export default async function ReportIssuePage() {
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
