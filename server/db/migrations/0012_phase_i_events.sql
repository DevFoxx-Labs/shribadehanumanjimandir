CREATE TABLE "event_registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"event_id" uuid NOT NULL,
	"devotee_id" uuid NOT NULL,
	"name" text NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "event_registrations_status" CHECK ("event_registrations"."status" in ('confirmed', 'waitlisted', 'cancelled', 'event_cancelled')),
	CONSTRAINT "event_registrations_name" CHECK (char_length("event_registrations"."name") between 1 and 60),
	CONSTRAINT "event_registrations_confirmed_at" CHECK (("event_registrations"."status" <> 'confirmed') or "event_registrations"."confirmed_at" is not null)
);
--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"kind" text NOT NULL,
	"title_hi" text NOT NULL,
	"title_en" text NOT NULL,
	"description_hi" text NOT NULL,
	"description_en" text NOT NULL,
	"place_hi" text,
	"place_en" text,
	"utsav_slug" text,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"closes_at" timestamp with time zone NOT NULL,
	"capacity" integer NOT NULL,
	"waitlist_max" integer DEFAULT 0 NOT NULL,
	"confirmed" integer DEFAULT 0 NOT NULL,
	"waitlisted" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"cancel_reason" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_slug" CHECK ("events"."slug" ~ '^[a-z0-9-]{3,60}$'),
	CONSTRAINT "events_kind" CHECK ("events"."kind" in ('volunteer', 'participant')),
	CONSTRAINT "events_status" CHECK ("events"."status" in ('draft', 'open', 'cancelled')),
	CONSTRAINT "events_capacity" CHECK ("events"."capacity" between 1 and 5000),
	CONSTRAINT "events_waitlist_max" CHECK ("events"."waitlist_max" between 0 and 5000),
	CONSTRAINT "events_confirmed" CHECK ("events"."confirmed" between 0 and "events"."capacity"),
	CONSTRAINT "events_waitlisted" CHECK ("events"."waitlisted" between 0 and "events"."waitlist_max"),
	CONSTRAINT "events_times" CHECK ("events"."closes_at" <= "events"."starts_at" and ("events"."ends_at" is null or "events"."ends_at" >= "events"."starts_at"))
);
--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_event_id_events_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."events"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "event_registrations" ADD CONSTRAINT "event_registrations_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_staff_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff_users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "event_registrations_active_uq" ON "event_registrations" USING btree ("event_id","devotee_id") WHERE "event_registrations"."status" in ('confirmed', 'waitlisted');--> statement-breakpoint
CREATE INDEX "event_registrations_queue_idx" ON "event_registrations" USING btree ("event_id","status","created_at");--> statement-breakpoint
CREATE INDEX "event_registrations_devotee_idx" ON "event_registrations" USING btree ("devotee_id");--> statement-breakpoint
CREATE UNIQUE INDEX "events_slug_uq" ON "events" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "events_starts_idx" ON "events" USING btree ("starts_at");