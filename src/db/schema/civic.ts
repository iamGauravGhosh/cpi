import { relations } from "drizzle-orm";
import {
  doublePrecision,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { user } from "./auth";

export const issueCategoryEnum = pgEnum("issue_category", [
  "pothole",
  "garbage",
  "streetlight",
  "drainage",
  "water",
  "government_service",
  "other",
]);

export const issueStatusEnum = pgEnum("issue_status", [
  "reported",
  "filed",
  "in_progress",
  "escalated",
  "resolved",
]);

export const civicIssue = pgTable(
  "civic_issue",
  {
    id: text("id").primaryKey(),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    description: text("description").notNull(),
    category: issueCategoryEnum("category").notNull(),
    department: text("department"),
    authority: text("authority"),
    officialPortal: text("official_portal"),
    officialPortalUrl: text("official_portal_url"),
    filingInstructions: text("filing_instructions"),
    requiredInformation: text("required_information"),
    expectedProcess: text("expected_process"),
    generatedSubject: text("generated_subject"),
    generatedBody: text("generated_body"),
    officialReference: text("official_reference"),
    status: issueStatusEnum("status").default("reported").notNull(),
    latitude: doublePrecision("latitude").notNull(),
    longitude: doublePrecision("longitude").notNull(),
    address: text("address"),
    area: text("area"),
    photoUrl: text("photo_url"),
    waitDays: integer("wait_days").default(7).notNull(),
    escalationDraft: text("escalation_draft"),
    rtiDraft: text("rti_draft"),
    escalatedAt: timestamp("escalated_at"),
    resolvedAt: timestamp("resolved_at"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("civic_issue_reporterId_idx").on(table.reporterId),
    index("civic_issue_status_idx").on(table.status),
    index("civic_issue_category_idx").on(table.category),
    index("civic_issue_area_idx").on(table.area),
  ],
);

export const issueSupport = pgTable(
  "issue_support",
  {
    id: text("id").primaryKey(),
    issueId: text("issue_id")
      .notNull()
      .references(() => civicIssue.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("issue_support_issue_user_uidx").on(table.issueId, table.userId),
    index("issue_support_userId_idx").on(table.userId),
  ],
);

export const issueAttachment = pgTable(
  "issue_attachment",
  {
    id: text("id").primaryKey(),
    issueId: text("issue_id")
      .notNull()
      .references(() => civicIssue.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    key: text("key").notNull(),
    name: text("name").notNull(),
    type: text("type").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("issue_attachment_issueId_idx").on(table.issueId)],
);

export const issueEvent = pgTable(
  "issue_event",
  {
    id: text("id").primaryKey(),
    issueId: text("issue_id")
      .notNull()
      .references(() => civicIssue.id, { onDelete: "cascade" }),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    type: text("type").notNull(),
    message: text("message").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [index("issue_event_issueId_idx").on(table.issueId)],
);

export const civicIssueRelations = relations(civicIssue, ({ one, many }) => ({
  reporter: one(user, {
    fields: [civicIssue.reporterId],
    references: [user.id],
  }),
  supports: many(issueSupport),
  attachments: many(issueAttachment),
  events: many(issueEvent),
}));

export const issueSupportRelations = relations(issueSupport, ({ one }) => ({
  issue: one(civicIssue, {
    fields: [issueSupport.issueId],
    references: [civicIssue.id],
  }),
  user: one(user, {
    fields: [issueSupport.userId],
    references: [user.id],
  }),
}));

export const issueAttachmentRelations = relations(issueAttachment, ({ one }) => ({
  issue: one(civicIssue, {
    fields: [issueAttachment.issueId],
    references: [civicIssue.id],
  }),
}));

export const issueEventRelations = relations(issueEvent, ({ one }) => ({
  issue: one(civicIssue, {
    fields: [issueEvent.issueId],
    references: [civicIssue.id],
  }),
  actor: one(user, {
    fields: [issueEvent.actorId],
    references: [user.id],
  }),
}));
