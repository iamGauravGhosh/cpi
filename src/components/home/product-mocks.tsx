import Link from "next/link";
import {
  Camera,
  FileText,
  MapPin,
  Sparkles,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function ReportComposerMock() {
  return (
    <Card className="relative shadow-xl shadow-primary/5">
      <CardHeader className="border-b">
        <CardTitle>Report an issue</CardTitle>
        <CardDescription>Describe what you see. AI classifies the rest.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 pt-4">
        <div className="rounded-xl bg-muted/70 p-3 text-sm leading-relaxed">
          There is a large pothole near my apartment that has been there for two
          weeks.
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-2 py-1">
            <Camera className="size-3.5" />
            Photo attached
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg border bg-background px-2 py-1">
            <MapPin className="size-3.5" />
            XYZ Road, Ward 12
          </span>
        </div>
        <div className="grid gap-2 rounded-xl border bg-primary/5 p-3 text-sm">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" />
            AI identified
          </p>
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="secondary">Issue: Pothole</Badge>
            <Badge variant="secondary">Road infrastructure</Badge>
            <Badge variant="secondary">Municipal roads</Badge>
          </div>
        </div>
        <div className="rounded-xl border p-3">
          <p className="mb-1 inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <FileText className="size-3.5" />
            Generated complaint
          </p>
          <p className="text-sm font-medium">Complaint regarding pothole on XYZ Road</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            A large pothole has been present on XYZ Road for approximately two weeks
            and is causing inconvenience and safety concerns for commuters. Kindly
            inspect and repair the affected section.
          </p>
        </div>
        <Link href="/sign-up" className={buttonVariants({ className: "w-full", size: "lg" })}>
          File through official channel
        </Link>
      </CardContent>
    </Card>
  );
}

const complaints = [
  {
    title: "Pothole – XYZ Road",
    status: "In Progress",
    filed: "10 Aug",
    pending: "8 days pending",
    tone: "amber",
  },
  {
    title: "Garbage Collection – ABC Area",
    status: "Resolved",
    filed: "5 Aug",
    pending: null,
    tone: "emerald",
  },
  {
    title: "Streetlight – DEF Road",
    status: "Pending",
    filed: "2 Aug",
    pending: "19 days pending",
    tone: "rose",
  },
];

export function ComplaintDashboardMock() {
  return (
    <Card className="shadow-xl shadow-primary/5">
      <CardHeader className="border-b">
        <CardTitle>My Complaints</CardTitle>
        <CardDescription>
          One dashboard, even when filings live on different government portals.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3 pt-4">
        {complaints.map((item) => (
          <div
            key={item.title}
            className="flex items-start justify-between gap-4 rounded-xl border bg-muted/40 px-3 py-3"
          >
            <div>
              <p className="font-medium">{item.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Filed {item.filed}
                {item.pending ? ` · ${item.pending}` : ""}
              </p>
            </div>
            <StatusBadge tone={item.tone} label={item.status} />
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function StatusBadge({ tone, label }: { tone: string; label: string }) {
  const className =
    tone === "emerald"
      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
      : tone === "amber"
        ? "border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300"
        : "border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300";

  return (
    <Badge variant="outline" className={className}>
      {label}
    </Badge>
  );
}

export function CommunityIssueCard() {
  return (
    <Card className="shadow-xl shadow-primary/5">
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <Badge variant="secondary">Community report</Badge>
          <Badge
            variant="outline"
            className="border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          >
            Unresolved
          </Badge>
        </div>
        <CardTitle className="pt-2">Broken streetlight – XYZ Road</CardTitle>
        <CardDescription>
          One person reported it. Fifteen neighbours confirmed it affects them too.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Affected" value="17" />
          <Stat label="Reported" value="9 days" />
          <Stat label="Official file" value="Yes" />
        </div>
        <Link
          href="/sign-up"
          className={buttonVariants({ variant: "outline", className: "w-full" })}
        >
          This issue affects me too
        </Link>
      </CardContent>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted/70 px-3 py-2">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="font-heading text-base font-semibold">{value}</p>
    </div>
  );
}
