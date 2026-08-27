"use client";

import { Sparkles } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import type { UploadedMedia } from "@/components/dashboard/file-uploader";
import type { MapLocation } from "@/components/dashboard/location-picker";
import { FormSkeleton } from "@/components/dashboard/page-skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { IssueAnalysis } from "@/lib/civic/analysis";
import {
  analyzeIssueAction,
  createIssueAction,
  searchNearbyIssuesAction,
} from "@/lib/civic/actions";
import {
  CATEGORY_LABELS,
  type IssueCategory,
} from "@/lib/civic/constants";

const FileUploader = dynamic(
  () =>
    import("@/components/dashboard/file-uploader").then(
      (mod) => mod.FileUploader,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-24 animate-pulse rounded-xl bg-muted" aria-hidden="true" />
    ),
  },
);

const LocationPicker = dynamic(
  () =>
    import("@/components/dashboard/location-picker").then(
      (mod) => mod.LocationPicker,
    ),
  {
    ssr: false,
    loading: () => <FormSkeleton />,
  },
);

type NearbyIssue = {
  id: string;
  title: string;
  category: IssueCategory;
  status: string;
  address: string | null;
  area: string | null;
  affected: number;
  createdAt: string;
};

export function ReportIssueForm() {
  const router = useRouter();
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState<MapLocation | null>(null);
  const [files, setFiles] = useState<UploadedMedia[]>([]);
  const [analysis, setAnalysis] = useState<IssueAnalysis | null>(null);
  const [source, setSource] = useState<"ai" | "fallback" | null>(null);
  const [nearby, setNearby] = useState<NearbyIssue[]>([]);
  const [pending, startTransition] = useTransition();
  const [analyzing, setAnalyzing] = useState(false);

  const photoUrl = useMemo(
    () => files.find((file) => file.type.startsWith("image/"))?.url,
    [files],
  );

  async function analyze() {
    if (description.trim().length < 12) {
      toast.error("Describe the issue in a bit more detail.");
      return;
    }
    setAnalyzing(true);
    const result = await analyzeIssueAction({
      description,
      address: location?.address,
      area: location?.area,
      photoUrl,
    });
    setAnalyzing(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    setAnalysis(result.analysis);
    setSource(result.source);
    toast.success(
      result.source === "ai"
        ? "AI classified the issue."
        : "Classified with the built-in civic guide.",
    );

    if (location) {
      const matches = await searchNearbyIssuesAction({
        latitude: location.lat,
        longitude: location.lng,
        category: result.analysis.category,
      });
      setNearby(matches);
    }
  }

  function submit() {
    if (!analysis) {
      toast.error("Analyze the issue before saving.");
      return;
    }
    if (!location || Number.isNaN(location.lat) || Number.isNaN(location.lng)) {
      toast.error("Drop a pin or use your location.");
      return;
    }

    startTransition(async () => {
      const result = await createIssueAction({
        description,
        title: analysis.title,
        category: analysis.category,
        department: analysis.department,
        authority: analysis.authority,
        officialPortal: analysis.officialPortal,
        officialPortalUrl: analysis.officialPortalUrl,
        filingInstructions: analysis.filingInstructions,
        requiredInformation: analysis.requiredInformation,
        expectedProcess: analysis.expectedProcess,
        generatedSubject: analysis.generatedSubject,
        generatedBody: analysis.generatedBody,
        waitDays: analysis.waitDays,
        latitude: location.lat,
        longitude: location.lng,
        address: location.address,
        area: location.area ?? analysis.areaGuess,
        photoUrl,
        attachments: files,
      });

      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      toast.success("Complaint saved to your dashboard.");
      router.push(`/dashboard/complaints/${result.id}`);
      router.refresh();
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <Card>
        <CardHeader className="border-b">
          <CardTitle>Report an issue</CardTitle>
          <CardDescription>
            Describe what you see. Upload evidence, pin the location, then let
            AI classify the department and draft the complaint.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="description">What is the problem?</FieldLabel>
              <Textarea
                id="description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="There is a large pothole near my apartment that has been there for two weeks."
              />
              <FieldDescription>
                Include how long it has been there and who it affects.
              </FieldDescription>
            </Field>
            <Field>
              <FieldLabel>Photo or file</FieldLabel>
              <FileUploader files={files} onChange={setFiles} />
            </Field>
            <Field>
              <FieldLabel>Location</FieldLabel>
              <LocationPicker value={location} onChange={setLocation} />
            </Field>
            <Button
              type="button"
              onClick={() => void analyze()}
              disabled={analyzing}
            >
              <Sparkles className="size-4" />
              {analyzing ? "Identifying…" : "Identify with AI"}
            </Button>
          </FieldGroup>
        </CardContent>
      </Card>

      <div className="flex flex-col gap-4">
        {nearby.length ? (
          <Card>
            <CardHeader>
              <CardTitle>Nearby reports</CardTitle>
              <CardDescription>
                Join an existing issue instead of filing a duplicate.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2">
              {nearby.map((issue) => (
                <Link
                  key={issue.id}
                  href={`/dashboard/complaints/${issue.id}`}
                  className="rounded-xl border px-3 py-2 text-sm hover:bg-muted/50"
                >
                  <p className="font-medium">{issue.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {issue.affected} affected
                    {issue.area ? ` · ${issue.area}` : ""}
                  </p>
                </Link>
              ))}
            </CardContent>
          </Card>
        ) : null}

        {analysis ? (
          <Card>
            <CardHeader className="border-b">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                <Sparkles className="size-3.5" />
                {source === "ai" ? "AI identified" : "Classified"}
              </p>
              <CardTitle>Complaint draft</CardTitle>
              <CardDescription>
                Review this before saving it to your tracker.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="secondary">Issue: {analysis.issue}</Badge>
                <Badge variant="secondary">
                  {CATEGORY_LABELS[analysis.category]}
                </Badge>
                <Badge variant="secondary">{analysis.department}</Badge>
              </div>
              <div className="rounded-xl bg-muted/60 p-3 text-sm">
                <p className="text-xs font-medium text-muted-foreground">
                  Official channel
                </p>
                <p className="mt-1 font-medium">{analysis.authority}</p>
                <p className="text-muted-foreground">{analysis.officialPortal}</p>
                {analysis.officialPortalUrl ? (
                  <a
                    href={analysis.officialPortalUrl}
                    className="text-primary underline-offset-4 hover:underline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open portal
                  </a>
                ) : null}
              </div>
              <p className="text-sm text-muted-foreground">
                {analysis.filingInstructions}
              </p>
              <Field>
                <FieldLabel htmlFor="title">Title</FieldLabel>
                <Input
                  id="title"
                  value={analysis.title}
                  onChange={(event) =>
                    setAnalysis({ ...analysis, title: event.target.value })
                  }
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="subject">Subject</FieldLabel>
                <Input
                  id="subject"
                  value={analysis.generatedSubject}
                  onChange={(event) =>
                    setAnalysis({
                      ...analysis,
                      generatedSubject: event.target.value,
                    })
                  }
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="body">Generated complaint</FieldLabel>
                <Textarea
                  id="body"
                  className="min-h-36"
                  value={analysis.generatedBody}
                  onChange={(event) =>
                    setAnalysis({
                      ...analysis,
                      generatedBody: event.target.value,
                    })
                  }
                />
              </Field>
              <Button type="button" onClick={submit} disabled={pending} size="lg">
                {pending ? "Saving…" : "Save to My Complaints"}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>What happens next</CardTitle>
              <CardDescription>
                CivicResolve classifies the issue, names the responsible
                authority, and drafts a complaint you can file on the official
                portal. Tracking stays here.
              </CardDescription>
            </CardHeader>
          </Card>
        )}
      </div>
    </div>
  );
}
