"use server";

import { eq } from "drizzle-orm";
import { revalidatePath, revalidateTag } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import {
  civicIssue,
  issueAttachment,
  issueEvent,
  issueSupport,
} from "@/db/schema";
import { analyzeCivicIssue, draftEscalationLetter } from "@/lib/ai/grievance";
import {
  ISSUE_CATEGORIES,
  ISSUE_STATUSES,
  type IssueStatus,
} from "@/lib/civic/constants";
import { daysSince, isEscalationDue } from "@/lib/civic/format";
import { lookupRequestCity, reverseGeocode } from "@/lib/civic/geocode";
import {
  CIVIC_ISSUES_TAG,
  findNearbyIssues,
  getIssueById,
} from "@/lib/civic/queries";
import { isStaffRole, parseUserRole } from "@/lib/auth/roles";
import { getSession, requireSession } from "@/lib/session";

const attachmentSchema = z.object({
  url: z.string().url(),
  key: z.string().min(1),
  name: z.string().min(1),
  type: z.string().min(1),
});

const createIssueSchema = z.object({
  description: z.string().trim().min(12).max(4000),
  title: z.string().trim().min(4).max(200),
  category: z.enum(ISSUE_CATEGORIES),
  department: z.string().trim().max(200).optional(),
  authority: z.string().trim().max(200).optional(),
  officialPortal: z.string().trim().max(200).optional(),
  officialPortalUrl: z.string().trim().max(500).optional(),
  filingInstructions: z.string().trim().max(4000).optional(),
  requiredInformation: z.string().trim().max(4000).optional(),
  expectedProcess: z.string().trim().max(4000).optional(),
  generatedSubject: z.string().trim().max(300).optional(),
  generatedBody: z.string().trim().max(8000).optional(),
  waitDays: z.number().int().min(3).max(30).optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().trim().max(500).optional(),
  area: z.string().trim().max(120).optional(),
  photoUrl: z.string().url().optional(),
  attachments: z.array(attachmentSchema).max(6).optional(),
});

const analyzeSchema = z.object({
  description: z.string().trim().min(12).max(4000),
  address: z.string().trim().max(500).optional(),
  area: z.string().trim().max(120).optional(),
  photoUrl: z.string().url().optional(),
});

function newId() {
  return crypto.randomUUID();
}

function revalidateCivic(issueId?: string) {
  revalidateTag(CIVIC_ISSUES_TAG, "max");
  revalidatePath("/dashboard", "layout");
  if (issueId) {
    revalidatePath(`/dashboard/complaints/${issueId}`);
  }
}

const reverseGeocodeSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export async function reverseGeocodeAction(
  input: z.infer<typeof reverseGeocodeSchema>,
) {
  await requireSession();
  const parsed = reverseGeocodeSchema.safeParse(input);
  if (!parsed.success) {
    return null;
  }
  try {
    return await reverseGeocode(parsed.data.lat, parsed.data.lng);
  } catch {
    return null;
  }
}

export async function cityHintLocationAction() {
  const session = await getSession();
  if (!session) {
    return null;
  }
  try {
    return await lookupRequestCity();
  } catch {
    return null;
  }
}

export async function analyzeIssueAction(input: z.infer<typeof analyzeSchema>) {
  const session = await requireSession();
  const parsed = analyzeSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Please add a clearer description." };
  }

  const { analysis } = await analyzeCivicIssue({
    ...parsed.data,
    userId: session.user.id,
  });
  return { ok: true as const, analysis };
}

export async function searchNearbyIssuesAction(input: {
  latitude: number;
  longitude: number;
  category?: z.infer<typeof createIssueSchema>["category"];
}) {
  await requireSession();
  const issues = await findNearbyIssues(input);
  return issues.map((issue) => ({
    id: issue.id,
    title: issue.title,
    category: issue.category,
    status: issue.status,
    address: issue.address,
    area: issue.area,
    affected: issue.supports.length + 1,
    createdAt: issue.createdAt.toISOString(),
  }));
}

export async function createIssueAction(input: z.infer<typeof createIssueSchema>) {
  const session = await requireSession();
  const parsed = createIssueSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false as const, error: "Check the report details and try again." };
  }

  const data = parsed.data;
  const id = newId();
  const photoUrl =
    data.photoUrl ??
    data.attachments?.find((file) => file.type.startsWith("image/"))?.url;

  const insertIssue = db.insert(civicIssue).values({
    id,
    reporterId: session.user.id,
    title: data.title,
    description: data.description,
    category: data.category,
    department: data.department,
    authority: data.authority,
    officialPortal: data.officialPortal,
    officialPortalUrl: data.officialPortalUrl,
    filingInstructions: data.filingInstructions,
    requiredInformation: data.requiredInformation,
    expectedProcess: data.expectedProcess,
    generatedSubject: data.generatedSubject,
    generatedBody: data.generatedBody,
    waitDays: data.waitDays ?? 7,
    latitude: data.latitude,
    longitude: data.longitude,
    address: data.address,
    area: data.area,
    photoUrl,
    status: "reported",
  });
  const insertEvent = db.insert(issueEvent).values({
    id: newId(),
    issueId: id,
    actorId: session.user.id,
    type: "reported",
    message: "Issue reported and classified.",
  });

  if (data.attachments?.length) {
    await db.batch([
      insertIssue,
      db.insert(issueAttachment).values(
        data.attachments.map((file) => ({
          id: newId(),
          issueId: id,
          url: file.url,
          key: file.key,
          name: file.name,
          type: file.type,
        })),
      ),
      insertEvent,
    ]);
  } else {
    await db.batch([insertIssue, insertEvent]);
  }

  revalidateCivic(id);
  return { ok: true as const, id };
}

export async function saveOfficialReferenceAction(input: {
  issueId: string;
  officialReference: string;
}) {
  const session = await requireSession();
  const reference = input.officialReference.trim();
  if (reference.length < 3 || reference.length > 80) {
    return { ok: false as const, error: "Enter the official complaint number." };
  }

  const issue = await getIssueById(input.issueId);
  if (!issue) {
    return { ok: false as const, error: "Complaint not found." };
  }
  if (issue.reporterId !== session.user.id) {
    return { ok: false as const, error: "You can only add a reference to your own complaint." };
  }

  const nextStatus: IssueStatus =
    issue.status === "reported" ? "filed" : issue.status;

  await db.batch([
    db
      .update(civicIssue)
      .set({
        officialReference: reference,
        status: nextStatus,
      })
      .where(eq(civicIssue.id, issue.id)),
    db.insert(issueEvent).values({
      id: newId(),
      issueId: issue.id,
      actorId: session.user.id,
      type: "filed",
      message: `Official reference saved: ${reference}.`,
    }),
  ]);

  revalidateCivic(issue.id);
  return { ok: true as const };
}

export async function updateIssueStatusAction(input: {
  issueId: string;
  status: IssueStatus;
}) {
  const session = await requireSession();
  if (!ISSUE_STATUSES.includes(input.status)) {
    return { ok: false as const, error: "Invalid status." };
  }

  const issue = await getIssueById(input.issueId);
  if (!issue) {
    return { ok: false as const, error: "Complaint not found." };
  }

  const role = parseUserRole(session.user.role);
  const isOwner = issue.reporterId === session.user.id;
  const isStaff = isStaffRole(role);

  if (!isOwner && !isStaff) {
    return { ok: false as const, error: "You cannot update this complaint." };
  }

  if (isOwner && !isStaff && !["filed", "resolved"].includes(input.status)) {
    return {
      ok: false as const,
      error: "Citizens can mark a complaint as filed or resolved.",
    };
  }

  await db.batch([
    db
      .update(civicIssue)
      .set({
        status: input.status,
        resolvedAt: input.status === "resolved" ? new Date() : issue.resolvedAt,
      })
      .where(eq(civicIssue.id, issue.id)),
    db.insert(issueEvent).values({
      id: newId(),
      issueId: issue.id,
      actorId: session.user.id,
      type: "status",
      message: `Status updated to ${input.status.replace("_", " ")}.`,
    }),
  ]);

  revalidateCivic(issue.id);
  return { ok: true as const };
}

export async function saveGeneratedComplaintAction(input: {
  issueId: string;
  generatedSubject: string;
  generatedBody: string;
}) {
  const session = await requireSession();
  const issue = await getIssueById(input.issueId);
  if (!issue || issue.reporterId !== session.user.id) {
    return { ok: false as const, error: "You can only edit your own complaint draft." };
  }

  await db
    .update(civicIssue)
    .set({
      generatedSubject: input.generatedSubject.trim(),
      generatedBody: input.generatedBody.trim(),
    })
    .where(eq(civicIssue.id, issue.id));

  revalidateCivic(issue.id);
  return { ok: true as const };
}

export async function supportIssueAction(issueId: string) {
  const session = await requireSession();
  const issue = await getIssueById(issueId);
  if (!issue) {
    return { ok: false as const, error: "Issue not found." };
  }
  if (issue.reporterId === session.user.id) {
    return { ok: false as const, error: "You already reported this issue." };
  }

  const already = issue.supports.some((row) => row.userId === session.user.id);
  if (already) {
    return { ok: false as const, error: "You have already marked this issue." };
  }

  await db.batch([
    db.insert(issueSupport).values({
      id: newId(),
      issueId,
      userId: session.user.id,
    }),
    db.insert(issueEvent).values({
      id: newId(),
      issueId,
      actorId: session.user.id,
      type: "supported",
      message: "Another resident confirmed this issue affects them too.",
    }),
  ]);

  revalidateCivic(issueId);
  return { ok: true as const };
}

export async function escalateIssueAction(issueId: string) {
  const session = await requireSession();
  const issue = await getIssueById(issueId);
  if (!issue || issue.reporterId !== session.user.id) {
    return { ok: false as const, error: "You can only escalate your own complaint." };
  }
  if (issue.status === "resolved") {
    return { ok: false as const, error: "Resolved complaints cannot be escalated." };
  }
  if (!isEscalationDue(issue) && issue.status !== "escalated") {
    return {
      ok: false as const,
      error: `Wait ${issue.waitDays} days before escalating.`,
    };
  }

  const kind = issue.status === "escalated" ? "rti" : "escalation";
  const { draft } = await draftEscalationLetter({
    title: issue.title,
    description: issue.description,
    address: issue.address,
    officialReference: issue.officialReference,
    authority: issue.authority,
    daysPending: daysSince(issue.createdAt),
    kind,
    userId: session.user.id,
  });

  await db.batch([
    db
      .update(civicIssue)
      .set(
        kind === "rti"
          ? { rtiDraft: draft }
          : {
              status: "escalated",
              escalationDraft: draft,
              escalatedAt: new Date(),
            },
      )
      .where(eq(civicIssue.id, issue.id)),
    db.insert(issueEvent).values({
      id: newId(),
      issueId: issue.id,
      actorId: session.user.id,
      type: kind,
      message:
        kind === "rti"
          ? "RTI / appeal draft generated."
          : "Complaint escalated to a higher authority.",
    }),
  ]);

  revalidateCivic(issue.id);
  return { ok: true as const, draft, kind };
}

export async function addIssueNoteAction(input: {
  issueId: string;
  message: string;
}) {
  const session = await requireSession();
  if (!isStaffRole(session.user.role)) {
    return {
      ok: false as const,
      error: "Only officers and supervisors can add case notes.",
    };
  }

  const message = input.message.trim();
  if (message.length < 4 || message.length > 1000) {
    return { ok: false as const, error: "Write a short note about this case." };
  }

  const issue = await getIssueById(input.issueId);
  if (!issue) {
    return { ok: false as const, error: "Complaint not found." };
  }

  await db.insert(issueEvent).values({
    id: newId(),
    issueId: issue.id,
    actorId: session.user.id,
    type: "note",
    message,
  });

  revalidateCivic(issue.id);
  return { ok: true as const };
}
