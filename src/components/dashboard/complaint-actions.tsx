"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  escalateIssueAction,
  saveGeneratedComplaintAction,
  saveOfficialReferenceAction,
  updateIssueStatusAction,
} from "@/lib/civic/actions";
import { ISSUE_STATUSES, STATUS_LABELS, type IssueStatus } from "@/lib/civic/constants";

export function OfficialReferenceForm({
  issueId,
  current,
}: {
  issueId: string;
  current: string | null;
}) {
  const router = useRouter();
  const [value, setValue] = useState(current ?? "");
  const [pending, setPending] = useState(false);

  return (
    <form
      className="grid gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        const result = await saveOfficialReferenceAction({
          issueId,
          officialReference: value,
        });
        setPending(false);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Official reference saved. Tracking started.");
        router.refresh();
      }}
    >
      <Field>
        <FieldLabel htmlFor="reference">Official complaint number</FieldLabel>
        <Input
          id="reference"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="e.g. CPG/2026/12345"
        />
      </Field>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : current ? "Update reference" : "Start tracking"}
      </Button>
    </form>
  );
}

export function GeneratedComplaintEditor({
  issueId,
  subject,
  body,
}: {
  issueId: string;
  subject: string;
  body: string;
}) {
  const router = useRouter();
  const [generatedSubject, setSubject] = useState(subject);
  const [generatedBody, setBody] = useState(body);
  const [pending, setPending] = useState(false);

  return (
    <form
      className="grid gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        const result = await saveGeneratedComplaintAction({
          issueId,
          generatedSubject,
          generatedBody,
        });
        setPending(false);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Draft updated.");
        router.refresh();
      }}
    >
      <Field>
        <FieldLabel htmlFor="subject">Subject</FieldLabel>
        <Input
          id="subject"
          value={generatedSubject}
          onChange={(event) => setSubject(event.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="body">Complaint</FieldLabel>
        <Textarea
          id="body"
          className="min-h-40"
          value={generatedBody}
          onChange={(event) => setBody(event.target.value)}
        />
      </Field>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save draft"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={async () => {
            await navigator.clipboard.writeText(
              `${generatedSubject}\n\n${generatedBody}`,
            );
            toast.success("Copied to clipboard.");
          }}
        >
          Copy
        </Button>
      </div>
    </form>
  );
}

export function StatusUpdateForm({
  issueId,
  status,
  allowStaff,
}: {
  issueId: string;
  status: IssueStatus;
  allowStaff: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [pending, setPending] = useState(false);
  const options = allowStaff ? ISSUE_STATUSES : (["filed", "resolved"] as const);

  return (
    <form
      className="flex flex-wrap items-end gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        const result = await updateIssueStatusAction({
          issueId,
          status: value,
        });
        setPending(false);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success("Status updated.");
        router.refresh();
      }}
    >
      <Field>
        <FieldLabel htmlFor="status">Status</FieldLabel>
        <select
          id="status"
          value={value}
          onChange={(event) => setValue(event.target.value as IssueStatus)}
          className="h-8 min-w-40 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30"
        >
          {options.map((item) => (
            <option key={item} value={item}>
              {STATUS_LABELS[item]}
            </option>
          ))}
        </select>
      </Field>
      <Button type="submit" disabled={pending} variant="outline">
        {pending ? "Updating…" : "Update"}
      </Button>
    </form>
  );
}

export function EscalateButton({
  issueId,
  kind,
  disabled,
}: {
  issueId: string;
  kind: "escalation" | "rti";
  disabled?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <Button
      type="button"
      disabled={disabled || pending}
      onClick={async () => {
        setPending(true);
        const result = await escalateIssueAction(issueId);
        setPending(false);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success(
          result.kind === "rti"
            ? "RTI / appeal draft is ready."
            : "Escalation draft is ready.",
        );
        router.refresh();
      }}
    >
      {pending
        ? "Drafting…"
        : kind === "rti"
          ? "Generate RTI / appeal draft"
          : "Escalate now"}
    </Button>
  );
}
