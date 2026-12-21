CREATE TYPE "public"."booking_status" AS ENUM('confirmed', 'scheduled', 'performed', 'proof_sent', 'closed', 'cancelled', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."proof_status" AS ENUM('uploading', 'ready', 'purged');--> statement-breakpoint
CREATE TYPE "public"."proof_type" AS ENUM('video', 'photo');--> statement-breakpoint
CREATE TABLE "booking_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "booking_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"booking_id" uuid NOT NULL,
	"from_status" "booking_status",
	"to_status" "booking_status" NOT NULL,
	"actor_type" text NOT NULL,
	"actor_id" uuid,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "booking_events_actor" CHECK ("booking_events"."actor_type" in ('devotee', 'staff', 'system'))
);
--> statement-breakpoint
CREATE TABLE "bookings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"devotee_id" uuid NOT NULL,
	"checkout_id" uuid NOT NULL,
	"line_id" uuid NOT NULL,
	"seva_id" uuid NOT NULL,
	"package_id" uuid NOT NULL,
	"date" date NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"cancel_cutoff_hours" integer NOT NULL,
	"cancel_refund_percent" integer NOT NULL,
	"pool_id" uuid NOT NULL,
	"amount_paise" bigint NOT NULL,
	"status" "booking_status" DEFAULT 'confirmed' NOT NULL,
	"proof_per_booking" boolean DEFAULT false NOT NULL,
	"sankalp" jsonb,
	"whatsapp" text,
	"proof_id" uuid,
	"reschedule_count" integer DEFAULT 0 NOT NULL,
	"checked_in_at" timestamp with time zone,
	"performed_at" timestamp with time zone,
	"proof_sent_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"purged_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bookings_amount" CHECK ("bookings"."amount_paise" > 0),
	CONSTRAINT "bookings_cancel_rule" CHECK ("bookings"."cancel_cutoff_hours" between 0 and 720 and "bookings"."cancel_refund_percent" between 0 and 100),
	CONSTRAINT "bookings_reschedules" CHECK ("bookings"."reschedule_count" between 0 and 3),
	CONSTRAINT "bookings_whatsapp" CHECK ("bookings"."whatsapp" is null or "bookings"."whatsapp" ~ '^\+91[6-9][0-9]{9}$')
);
--> statement-breakpoint
CREATE TABLE "proofs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seva_id" uuid NOT NULL,
	"date" date NOT NULL,
	"booking_id" uuid,
	"object_key" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" bigint,
	"status" "proof_status" DEFAULT 'uploading' NOT NULL,
	"uploaded_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ready_at" timestamp with time zone,
	"purged_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "seva_packages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"seva_id" uuid NOT NULL,
	"title_hi" text NOT NULL,
	"title_en" text NOT NULL,
	"inclusions_hi" text NOT NULL,
	"inclusions_en" text NOT NULL,
	"price_paise" bigint NOT NULL,
	"popular" boolean DEFAULT false NOT NULL,
	"proof_per_booking" boolean DEFAULT false NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "seva_packages_price" CHECK ("seva_packages"."price_paise" > 0 and "seva_packages"."price_paise" <= 10000000000)
);
--> statement-breakpoint
CREATE TABLE "sevas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title_hi" text NOT NULL,
	"title_en" text NOT NULL,
	"summary_hi" text NOT NULL,
	"summary_en" text NOT NULL,
	"deity_hi" text NOT NULL,
	"deity_en" text NOT NULL,
	"what_hi" text NOT NULL,
	"what_en" text NOT NULL,
	"by_hi" text NOT NULL,
	"by_en" text NOT NULL,
	"where_hi" text NOT NULL,
	"where_en" text NOT NULL,
	"start_minute" integer NOT NULL,
	"duration_minutes" integer NOT NULL,
	"weekday_mask" integer DEFAULT 0 NOT NULL,
	"utsav_slug" text,
	"daily_capacity" integer NOT NULL,
	"booking_cutoff_hours" integer NOT NULL,
	"proof_type" "proof_type" NOT NULL,
	"proof_sla_hours" integer NOT NULL,
	"in_person" boolean DEFAULT false NOT NULL,
	"cancel_cutoff_hours" integer NOT NULL,
	"cancel_refund_percent" integer NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"created_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "sevas_slug_fmt" CHECK ("sevas"."slug" ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'),
	CONSTRAINT "sevas_start" CHECK ("sevas"."start_minute" between 0 and 1439),
	CONSTRAINT "sevas_duration" CHECK ("sevas"."duration_minutes" between 5 and 1440),
	CONSTRAINT "sevas_weekdays" CHECK ("sevas"."weekday_mask" between 0 and 127),
	CONSTRAINT "sevas_days_or_utsav" CHECK ("sevas"."weekday_mask" > 0 or "sevas"."utsav_slug" is not null),
	CONSTRAINT "sevas_capacity" CHECK ("sevas"."daily_capacity" between 1 and 10000),
	CONSTRAINT "sevas_cutoff" CHECK ("sevas"."booking_cutoff_hours" between 0 and 720),
	CONSTRAINT "sevas_sla" CHECK ("sevas"."proof_sla_hours" between 1 and 720),
	CONSTRAINT "sevas_cancel" CHECK ("sevas"."cancel_cutoff_hours" between 0 and 720 and "sevas"."cancel_refund_percent" between 0 and 100)
);
--> statement-breakpoint
ALTER TABLE "booking_events" ADD CONSTRAINT "booking_events_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_checkout_id_checkouts_id_fk" FOREIGN KEY ("checkout_id") REFERENCES "public"."checkouts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_line_id_checkout_lines_id_fk" FOREIGN KEY ("line_id") REFERENCES "public"."checkout_lines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_seva_id_sevas_id_fk" FOREIGN KEY ("seva_id") REFERENCES "public"."sevas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_package_id_seva_packages_id_fk" FOREIGN KEY ("package_id") REFERENCES "public"."seva_packages"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_pool_id_capacity_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "public"."capacity_pools"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_proof_id_proofs_id_fk" FOREIGN KEY ("proof_id") REFERENCES "public"."proofs"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proofs" ADD CONSTRAINT "proofs_seva_id_sevas_id_fk" FOREIGN KEY ("seva_id") REFERENCES "public"."sevas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proofs" ADD CONSTRAINT "proofs_uploaded_by_staff_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."staff_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "seva_packages" ADD CONSTRAINT "seva_packages_seva_id_sevas_id_fk" FOREIGN KEY ("seva_id") REFERENCES "public"."sevas"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sevas" ADD CONSTRAINT "sevas_created_by_staff_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "booking_events_booking_idx" ON "booking_events" USING btree ("booking_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_code_uq" ON "bookings" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "bookings_line_uq" ON "bookings" USING btree ("line_id");--> statement-breakpoint
CREATE INDEX "bookings_devotee_idx" ON "bookings" USING btree ("devotee_id","date");--> statement-breakpoint
CREATE INDEX "bookings_seva_date_idx" ON "bookings" USING btree ("seva_id","date","status");--> statement-breakpoint
CREATE UNIQUE INDEX "proofs_key_uq" ON "proofs" USING btree ("object_key");--> statement-breakpoint
CREATE INDEX "proofs_seva_date_idx" ON "proofs" USING btree ("seva_id","date");--> statement-breakpoint
CREATE INDEX "proofs_ready_idx" ON "proofs" USING btree ("status","ready_at");--> statement-breakpoint
CREATE INDEX "seva_packages_seva_idx" ON "seva_packages" USING btree ("seva_id");--> statement-breakpoint
CREATE UNIQUE INDEX "sevas_slug_uq" ON "sevas" USING btree ("slug");