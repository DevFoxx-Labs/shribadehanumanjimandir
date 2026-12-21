CREATE TYPE "public"."live_kind" AS ENUM('video', 'channel');--> statement-breakpoint
CREATE TABLE "live_settings" (
	"id" integer PRIMARY KEY NOT NULL,
	"kind" "live_kind",
	"youtube_id" text,
	"note_hi" text,
	"note_en" text,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "live_settings_single" CHECK ("live_settings"."id" = 1),
	CONSTRAINT "live_settings_id" CHECK (("live_settings"."kind" is null and "live_settings"."youtube_id" is null) or ("live_settings"."kind" = 'video' and "live_settings"."youtube_id" ~ '^[A-Za-z0-9_-]{11}$') or ("live_settings"."kind" = 'channel' and "live_settings"."youtube_id" ~ '^UC[A-Za-z0-9_-]{22}$'))
);
--> statement-breakpoint
CREATE TABLE "push_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"devotee_id" uuid NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"failures" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_ok_at" timestamp with time zone,
	CONSTRAINT "push_subscriptions_https" CHECK ("push_subscriptions"."endpoint" like 'https://%')
);
--> statement-breakpoint
CREATE TABLE "reminder_prefs" (
	"devotee_id" uuid PRIMARY KEY NOT NULL,
	"aartis" text[] NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reminder_prefs_count" CHECK (cardinality("reminder_prefs"."aartis") between 1 and 10)
);
--> statement-breakpoint
ALTER TABLE "devotees" DROP CONSTRAINT "devotees_phone_e164_in";--> statement-breakpoint
ALTER TABLE "devotees" ALTER COLUMN "phone" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "devotees" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "live_settings" ADD CONSTRAINT "live_settings_updated_by_staff_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."staff_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reminder_prefs" ADD CONSTRAINT "reminder_prefs_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "push_subscriptions_endpoint_uq" ON "push_subscriptions" USING btree ("endpoint");--> statement-breakpoint
CREATE INDEX "push_subscriptions_devotee_idx" ON "push_subscriptions" USING btree ("devotee_id");--> statement-breakpoint
ALTER TABLE "devotees" ADD CONSTRAINT "devotees_erased" CHECK (("devotees"."deleted_at" is null) = ("devotees"."phone" is not null));--> statement-breakpoint
ALTER TABLE "devotees" ADD CONSTRAINT "devotees_phone_e164_in" CHECK ("devotees"."phone" is null or "devotees"."phone" ~ '^\+91[6-9][0-9]{9}$');