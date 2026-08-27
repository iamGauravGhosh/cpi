import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink, FileText } from "lucide-react";

import {
  CaseNoteForm,
  EscalateButton,
  GeneratedComplaintEditor,
  OfficialReferenceForm,
  StaffQuickActions,
  StatusUpdateForm,
} from "@/components/dashboard/complaint-actions";
import { IssueLocationMap } from "@/components/dashboard/issue-location-map-lazy";
import { DashboardPageSkeleton } from "@/components/dashboard/page-skeleton";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { SupportButton } from "@/components/dashboard/support-button";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CATEGORY_LABELS } from "@/lib/civic/constants";
import { daysSince, formatDate, isEscalationDue } from "@/lib/civic/format";
import { getIssueById } from "@/lib/civic/queries";
import { isStaffRole, parseUserRole } from "@/lib/auth/roles";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Complaint",
};

export default function ComplaintDetailPage({
  params,
}: PageProps<"/dashboard/complaints/[id]">) {
  return (
    <Suspense fallback={<DashboardPageSkeleton />}>
      <ComplaintDetail params={params} />
    </Suspense>
  );
}

async function ComplaintDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireSession();
  const { id } = await params;
  const issue = await getIssueById(id);

  if (!issue) {
    notFound();
  }

  const role = parseUserRole(session.user.role);
  const isOwner = issue.reporterId === session.user.id;
  const isStaff = isStaffRole(role);
  const supported = issue.supports.some((row) => row.userId === session.user.id);
  const due = isEscalationDue(issue);
  const events = [...issue.events].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );
  const photos = issue.attachments.filter((file) =>
    file.type.startsWith("image/"),
  );
  const documents = issue.attachments.filter(
    (file) => !file.type.startsWith("image/"),
  );
  const waitingForRti =
    issue.status === "escalated" &&
    issue.escalatedAt &&
    daysSince(issue.escalatedAt) >= issue.waitDays;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <Link
            href={isStaff ? "/dashboard/queue" : "/dashboard/complaints"}
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            {isStaff ? "← Queue" : "← My complaints"}
          </Link>
          <h1 className="font-heading text-2xl font-semibold tracking-tight text-balance">
            {issue.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={issue.status} />
            <Badge variant="secondary">{CATEGORY_LABELS[issue.category]}</Badge>
            <span className="text-xs text-muted-foreground">
              Reported {formatDate(issue.createdAt)}
              {issue.status !== "resolved"
                ? ` · ${daysSince(issue.createdAt)} days pending`
                : ""}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isOwner ? (
            <SupportButton issueId={issue.id} alreadySupported={supported} />
          ) : null}
          <Link href="/dashboard/map" className={buttonVariants({ variant: "outline" })}>
            View on map
          </Link>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Location</CardTitle>
              <CardDescription>
                {issue.address || "Pinned location"}
                {issue.area ? ` · ${issue.area}` : ""}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <IssueLocationMap
                lat={issue.latitude}
                lng={issue.longitude}
                title={issue.title}
                address={issue.address}
              />
            </CardContent>
          </Card>

          {photos.length || issue.photoUrl ? (
            <Card>
              <CardHeader>
                <CardTitle>Evidence</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {(photos.length
                  ? photos
                  : issue.photoUrl
                    ? [
                        {
                          id: "primary",
                          url: issue.photoUrl,
                          name: "Photo",
                          type: "image/*",
                        },
                      ]
                    : []
                ).map((file, index) => (
                  <div key={file.id} className="relative aspect-video overflow-hidden rounded-xl bg-muted">
                    <Image
                      src={file.url}
                      alt={file.name}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 400px"
                      priority={index === 0}
                    />
                  </div>
                ))}
                {documents.map((file) => (
                  <a
                    key={file.id}
                    href={file.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-sm"
                  >
                    <FileText className="size-4" />
                    {file.name}
                  </a>
                ))}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>What the citizen reported</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm leading-relaxed">
              <p>{issue.description}</p>
              <p className="text-muted-foreground">
                Reported by {issue.reporter.name} · {issue.supports.length + 1}{" "}
                residents affected
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Generated complaint</CardTitle>
              <CardDescription>
                Copy this into the official portal, then save the reference
                number here.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isOwner ? (
                <GeneratedComplaintEditor
                  issueId={issue.id}
                  subject={issue.generatedSubject ?? issue.title}
                  body={issue.generatedBody ?? issue.description}
                />
              ) : (
                <div className="space-y-2 text-sm">
                  <p className="font-medium">
                    {issue.generatedSubject ?? issue.title}
                  </p>
                  <p className="whitespace-pre-wrap text-muted-foreground">
                    {issue.generatedBody ?? issue.description}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Official channel</CardTitle>
              <CardDescription>{issue.department}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 text-sm">
              <p>
                <span className="text-muted-foreground">Authority: </span>
                {issue.authority || "Municipal authority"}
              </p>
              <p>
                <span className="text-muted-foreground">Portal: </span>
                {issue.officialPortal || "CPGRAMS"}
              </p>
              {issue.officialPortalUrl ? (
                <a
                  href={issue.officialPortalUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  Open filing portal
                  <ExternalLink className="size-3.5" />
                </a>
              ) : null}
              {issue.filingInstructions ? (
                <p className="text-muted-foreground">{issue.filingInstructions}</p>
              ) : null}
              {issue.requiredInformation ? (
                <p>
                  <span className="font-medium">Bring: </span>
                  {issue.requiredInformation}
                </p>
              ) : null}
              {issue.expectedProcess ? (
                <p>
                  <span className="font-medium">What to expect: </span>
                  {issue.expectedProcess}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {isOwner ? (
            <Card>
              <CardHeader>
                <CardTitle>Track the official ticket</CardTitle>
                <CardDescription>
                  After you file on the government portal, paste the complaint
                  number here.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <OfficialReferenceForm
                  issueId={issue.id}
                  current={issue.officialReference}
                />
              </CardContent>
            </Card>
          ) : null}

          {isOwner || isStaff ? (
            <Card>
              <CardHeader>
                <CardTitle>Status</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                {isStaff ? (
                  <StaffQuickActions
                    issueId={issue.id}
                    status={issue.status}
                    role={role}
                  />
                ) : null}
                <StatusUpdateForm
                  issueId={issue.id}
                  status={issue.status}
                  allowStaff={isStaff}
                />
              </CardContent>
            </Card>
          ) : null}

          {isStaff ? (
            <Card>
              <CardHeader>
                <CardTitle>Case note</CardTitle>
                <CardDescription>
                  Visible on the complaint timeline for the citizen.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <CaseNoteForm issueId={issue.id} />
              </CardContent>
            </Card>
          ) : null}

          {!isOwner && issue.officialReference ? (
            <Card>
              <CardHeader>
                <CardTitle>Official reference</CardTitle>
              </CardHeader>
              <CardContent className="text-sm">
                {issue.officialReference}
              </CardContent>
            </Card>
          ) : null}

          {isStaff && (issue.escalationDraft || issue.rtiDraft) ? (
            <Card>
              <CardHeader>
                <CardTitle>Citizen escalation</CardTitle>
                <CardDescription>
                  Draft the resident used to move this case up.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3">
                {issue.escalationDraft ? (
                  <pre className="overflow-x-auto rounded-xl bg-muted/60 p-3 text-xs whitespace-pre-wrap">
                    {issue.escalationDraft}
                  </pre>
                ) : null}
                {issue.rtiDraft ? (
                  <pre className="overflow-x-auto rounded-xl bg-muted/60 p-3 text-xs whitespace-pre-wrap">
                    {issue.rtiDraft}
                  </pre>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {isOwner && issue.status !== "resolved" ? (
            <Card className={due ? "border-amber-500/30" : undefined}>
              <CardHeader>
                <CardTitle>
                  {issue.status === "escalated"
                    ? "Next step"
                    : "Smart escalation"}
                </CardTitle>
                <CardDescription>
                  {due
                    ? "The waiting period has passed. You can move this up."
                    : `Wait ${issue.waitDays} days from the last step before escalating.`}
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3">
                <ol className="grid gap-2 text-sm text-muted-foreground">
                  <li>1. Complaint filed</li>
                  <li>2. Wait {issue.waitDays} days</li>
                  <li>3. Escalate to {issue.authority || "a higher authority"}</li>
                  <li>4. If still unresolved, RTI / appeal draft</li>
                </ol>
                <EscalateButton
                  issueId={issue.id}
                  kind={waitingForRti || issue.status === "escalated" ? "rti" : "escalation"}
                  disabled={!due && issue.status !== "escalated"}
                />
                {issue.escalationDraft ? (
                  <pre className="overflow-x-auto rounded-xl bg-muted/60 p-3 text-xs whitespace-pre-wrap">
                    {issue.escalationDraft}
                  </pre>
                ) : null}
                {issue.rtiDraft ? (
                  <pre className="overflow-x-auto rounded-xl bg-muted/60 p-3 text-xs whitespace-pre-wrap">
                    {issue.rtiDraft}
                  </pre>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              {events.length === 0 ? (
                <p className="text-sm text-muted-foreground">No events yet.</p>
              ) : (
                <ol className="grid gap-3">
                  {events.map((event) => (
                    <li key={event.id} className="border-l-2 border-muted pl-3">
                      <p className="text-sm font-medium">{event.message}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(event.createdAt)}
                      </p>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
