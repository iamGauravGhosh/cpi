CREATE TYPE "public"."issue_category" AS ENUM('pothole', 'garbage', 'streetlight', 'drainage', 'water', 'government_service', 'other');--> statement-breakpoint
CREATE TYPE "public"."issue_status" AS ENUM('reported', 'filed', 'in_progress', 'escalated', 'resolved');--> statement-breakpoint
CREATE TABLE "civic_issue" (
	"id" text PRIMARY KEY NOT NULL,
	"reporter_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"category" "issue_category" NOT NULL,
	"department" text,
	"authority" text,
	"official_portal" text,
	"official_portal_url" text,
	"filing_instructions" text,
	"required_information" text,
	"expected_process" text,
	"generated_subject" text,
	"generated_body" text,
	"official_reference" text,
	"status" "issue_status" DEFAULT 'reported' NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"address" text,
	"area" text,
	"photo_url" text,
	"wait_days" integer DEFAULT 7 NOT NULL,
	"escalation_draft" text,
	"rti_draft" text,
	"escalated_at" timestamp,
	"resolved_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "issue_attachment" (
	"id" text PRIMARY KEY NOT NULL,
	"issue_id" text NOT NULL,
	"url" text NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "issue_event" (
	"id" text PRIMARY KEY NOT NULL,
	"issue_id" text NOT NULL,
	"actor_id" text,
	"type" text NOT NULL,
	"message" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "issue_support" (
	"id" text PRIMARY KEY NOT NULL,
	"issue_id" text NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "civic_issue" ADD CONSTRAINT "civic_issue_reporter_id_user_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_attachment" ADD CONSTRAINT "issue_attachment_issue_id_civic_issue_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."civic_issue"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_event" ADD CONSTRAINT "issue_event_issue_id_civic_issue_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."civic_issue"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_event" ADD CONSTRAINT "issue_event_actor_id_user_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_support" ADD CONSTRAINT "issue_support_issue_id_civic_issue_id_fk" FOREIGN KEY ("issue_id") REFERENCES "public"."civic_issue"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "issue_support" ADD CONSTRAINT "issue_support_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "civic_issue_reporterId_idx" ON "civic_issue" USING btree ("reporter_id");--> statement-breakpoint
CREATE INDEX "civic_issue_status_idx" ON "civic_issue" USING btree ("status");--> statement-breakpoint
CREATE INDEX "civic_issue_category_idx" ON "civic_issue" USING btree ("category");--> statement-breakpoint
CREATE INDEX "civic_issue_area_idx" ON "civic_issue" USING btree ("area");--> statement-breakpoint
CREATE INDEX "issue_attachment_issueId_idx" ON "issue_attachment" USING btree ("issue_id");--> statement-breakpoint
CREATE INDEX "issue_event_issueId_idx" ON "issue_event" USING btree ("issue_id");--> statement-breakpoint
CREATE UNIQUE INDEX "issue_support_issue_user_uidx" ON "issue_support" USING btree ("issue_id","user_id");--> statement-breakpoint
CREATE INDEX "issue_support_userId_idx" ON "issue_support" USING btree ("user_id");