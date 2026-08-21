"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  addIssueNoteAction,
  escalateIssueAction,
  saveGeneratedComplaintAction,
  saveOfficialReferenceAction,
  updateIssueStatusAction,
} from "@/lib/civic/actions";
import { ISSUE_STATUSES, STATUS_LABELS, type IssueStatus } from "@/lib/civic/constants";
import type { UserRole } from "@/lib/auth/roles";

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
        <FieldLabel htmlFor={`status-${issueId}`}>Status</FieldLabel>
        <select
          id={`status-${issueId}`}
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

export function StaffQuickActions({
  issueId,
  status,
  role,
}: {
  issueId: string;
  status: IssueStatus;
  role: UserRole;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  if (status === "resolved") {
    return null;
  }

  async function setStatus(next: IssueStatus) {
    setPending(next);
    const result = await updateIssueStatusAction({ issueId, status: next });
    setPending(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Status updated.");
    router.refresh();
  }

  async function takeOver() {
    setPending("takeover");
    const result = await addIssueNoteAction({
      issueId,
      message: "Supervisor took over this case after the officer did not resolve it.",
    });
    setPending(null);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("You have taken over this case.");
    router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status !== "in_progress" && status !== "escalated" ? (
        <Button
          type="button"
          disabled={!!pending}
          onClick={() => setStatus("in_progress")}
        >
          {pending === "in_progress" ? "Updating…" : "Start work"}
        </Button>
      ) : null}
      {role === "supervisor" && status === "escalated" ? (
        <Button
          type="button"
          variant="outline"
          disabled={!!pending}
          onClick={takeOver}
        >
          {pending === "takeover" ? "Saving…" : "Take over"}
        </Button>
      ) : null}
      <Button
        type="button"
        variant="outline"
        disabled={!!pending}
        onClick={() => setStatus("resolved")}
      >
        {pending === "resolved" ? "Updating…" : "Mark resolved"}
      </Button>
    </div>
  );
}

export function CaseNoteForm({ issueId }: { issueId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  return (
    <form
      className="grid gap-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        const result = await addIssueNoteAction({ issueId, message });
        setPending(false);
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        setMessage("");
        toast.success("Case note added.");
        router.refresh();
      }}
    >
      <Field>
        <FieldLabel htmlFor={`case-note-${issueId}`}>Case note</FieldLabel>
        <Textarea
          id={`case-note-${issueId}`}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="Inspection visit, next step, or what the citizen should know."
          className="min-h-24"
        />
      </Field>
      <Button type="submit" disabled={pending || message.trim().length < 4}>
        {pending ? "Saving…" : "Add note"}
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
