import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { StatusBadge } from "@/components/dashboard/status-badge";
import { StatusUpdateForm } from "@/components/dashboard/complaint-actions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CATEGORY_LABELS } from "@/lib/civic/constants";
import { daysSince, formatDate } from "@/lib/civic/format";
import { getEscalatedQueue, getOpenQueue } from "@/lib/civic/queries";
import { parseUserRole } from "@/lib/auth/roles";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Complaint queue",
};

export default async function QueuePage() {
  const session = await requireSession();
  const role = parseUserRole(session.user.role);

  if (role === "user") {
    redirect("/dashboard");
  }

  const issues =
    role === "supervisor" ? await getEscalatedQueue() : await getOpenQueue();

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <div>
        <h1 className="font-heading text-2xl font-semibold tracking-tight">
          {role === "supervisor" ? "Escalated complaints" : "Officer queue"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {role === "supervisor"
            ? "These reached you because an officer did not close them in time."
            : "Inspect, update status, and keep the citizen informed."}
        </p>
      </div>
      <div className="grid gap-4">
        {issues.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>Queue is clear</CardTitle>
              <CardDescription>No open complaints right now.</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          issues.map((issue) => (
            <Card key={issue.id}>
              <CardHeader className="border-b">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <CardTitle>
                      <Link
                        href={`/dashboard/complaints/${issue.id}`}
                        className="hover:underline"
                      >
                        {issue.title}
                      </Link>
                    </CardTitle>
                    <CardDescription>
                      {CATEGORY_LABELS[issue.category]} · {issue.reporter.name} ·{" "}
                      {formatDate(issue.createdAt)} · {daysSince(issue.createdAt)}{" "}
                      days pending
                    </CardDescription>
                  </div>
                  <StatusBadge status={issue.status} />
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <StatusUpdateForm
                  issueId={issue.id}
                  status={issue.status}
                  allowStaff
                />
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
