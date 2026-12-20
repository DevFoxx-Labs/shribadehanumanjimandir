CREATE TYPE "public"."checkout_status" AS ENUM('open', 'paid', 'expired');--> statement-breakpoint
CREATE TYPE "public"."consent_status" AS ENUM('granted', 'denied', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."line_status" AS ENUM('pending', 'confirmed', 'refund_pending', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."refund_status" AS ENUM('pending', 'processed', 'failed');--> statement-breakpoint
CREATE TABLE "addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"devotee_id" uuid NOT NULL,
	"name" text NOT NULL,
	"line1" text NOT NULL,
	"line2" text,
	"city" text NOT NULL,
	"state" text NOT NULL,
	"pincode" text NOT NULL,
	"phone" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "addresses_pincode" CHECK ("addresses"."pincode" ~ '^[1-9][0-9]{5}$')
);
--> statement-breakpoint
CREATE TABLE "capacity_pools" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" text NOT NULL,
	"capacity" integer NOT NULL,
	"held" integer DEFAULT 0 NOT NULL,
	"booked" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "capacity_nonneg" CHECK ("capacity_pools"."capacity" >= 0 and "capacity_pools"."held" >= 0 and "capacity_pools"."booked" >= 0),
	CONSTRAINT "capacity_not_exceeded" CHECK ("capacity_pools"."held" + "capacity_pools"."booked" <= "capacity_pools"."capacity")
);
--> statement-breakpoint
CREATE TABLE "checkout_lines" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"checkout_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"kind" text NOT NULL,
	"ref" text NOT NULL,
	"title_hi" text NOT NULL,
	"title_en" text NOT NULL,
	"unit_paise" bigint NOT NULL,
	"qty" integer NOT NULL,
	"amount_paise" bigint NOT NULL,
	"pool_id" uuid,
	"holding" boolean DEFAULT false NOT NULL,
	"status" "line_status" DEFAULT 'pending' NOT NULL,
	"details" jsonb,
	CONSTRAINT "lines_qty_pos" CHECK ("checkout_lines"."qty" > 0 and "checkout_lines"."qty" <= 100),
	CONSTRAINT "lines_unit_pos" CHECK ("checkout_lines"."unit_paise" > 0),
	CONSTRAINT "lines_amount" CHECK ("checkout_lines"."amount_paise" = "checkout_lines"."unit_paise" * "checkout_lines"."qty")
);
--> statement-breakpoint
CREATE TABLE "checkouts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"devotee_id" uuid NOT NULL,
	"status" "checkout_status" DEFAULT 'open' NOT NULL,
	"total_paise" bigint NOT NULL,
	"currency" text DEFAULT 'INR' NOT NULL,
	"idempotency_key" text NOT NULL,
	"gateway_order_id" text,
	"email" text,
	"address" jsonb,
	"notice_version" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"paid_at" timestamp with time zone,
	CONSTRAINT "checkouts_total_pos" CHECK ("checkouts"."total_paise" > 0),
	CONSTRAINT "checkouts_inr" CHECK ("checkouts"."currency" = 'INR')
);
--> statement-breakpoint
CREATE TABLE "consent_records" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "consent_records_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"devotee_id" uuid,
	"visitor_id" text,
	"purpose" text NOT NULL,
	"status" "consent_status" NOT NULL,
	"method" text NOT NULL,
	"source" text DEFAULT 'web' NOT NULL,
	"notice_version" text NOT NULL,
	"ip_masked" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "consent_records_subject" CHECK ("consent_records"."devotee_id" is not null or "consent_records"."visitor_id" is not null)
);
--> statement-breakpoint
CREATE TABLE "devotee_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"devotee_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_masked" text,
	"user_agent" text
);
--> statement-breakpoint
CREATE TABLE "devotees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"name" text,
	"phone_verified_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "devotees_phone_e164_in" CHECK ("devotees"."phone" ~ '^\+91[6-9][0-9]{9}$'),
	CONSTRAINT "devotees_email_lower" CHECK ("devotees"."email" is null or "devotees"."email" = lower("devotees"."email"))
);
--> statement-breakpoint
CREATE TABLE "jobs" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "jobs_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"kind" text NOT NULL,
	"payload" jsonb NOT NULL,
	"dedupe_key" text,
	"run_at" timestamp with time zone DEFAULT now() NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"max_attempts" integer DEFAULT 8 NOT NULL,
	"locked_until" timestamp with time zone,
	"last_error" text,
	"done_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "otp_challenges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"phone" text NOT NULL,
	"code_hash" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"consumed_at" timestamp with time zone,
	"ip_masked" text,
	CONSTRAINT "otp_attempts_range" CHECK ("otp_challenges"."attempts" >= 0 and "otp_challenges"."attempts" <= 5)
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"checkout_id" uuid,
	"gateway" text DEFAULT 'razorpay' NOT NULL,
	"gateway_payment_id" text NOT NULL,
	"gateway_order_id" text NOT NULL,
	"amount_paise" bigint NOT NULL,
	"currency" text NOT NULL,
	"method" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "payments_amount_pos" CHECK ("payments"."amount_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "refunds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"payment_id" uuid NOT NULL,
	"line_id" uuid,
	"amount_paise" bigint NOT NULL,
	"reason" text NOT NULL,
	"status" "refund_status" DEFAULT 'pending' NOT NULL,
	"gateway_refund_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "refunds_amount_pos" CHECK ("refunds"."amount_paise" > 0)
);
--> statement-breakpoint
CREATE TABLE "saved_names" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"devotee_id" uuid NOT NULL,
	"name" text NOT NULL,
	"gotra" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "webhook_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "webhook_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"gateway" text NOT NULL,
	"event_id" text NOT NULL,
	"type" text NOT NULL,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "addresses" ADD CONSTRAINT "addresses_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_lines" ADD CONSTRAINT "checkout_lines_checkout_id_checkouts_id_fk" FOREIGN KEY ("checkout_id") REFERENCES "public"."checkouts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkout_lines" ADD CONSTRAINT "checkout_lines_pool_id_capacity_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "public"."capacity_pools"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "checkouts" ADD CONSTRAINT "checkouts_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "consent_records" ADD CONSTRAINT "consent_records_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "devotee_sessions" ADD CONSTRAINT "devotee_sessions_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_checkout_id_checkouts_id_fk" FOREIGN KEY ("checkout_id") REFERENCES "public"."checkouts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_line_id_checkout_lines_id_fk" FOREIGN KEY ("line_id") REFERENCES "public"."checkout_lines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "saved_names" ADD CONSTRAINT "saved_names_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "addresses_devotee_idx" ON "addresses" USING btree ("devotee_id");--> statement-breakpoint
CREATE UNIQUE INDEX "capacity_pools_key_uq" ON "capacity_pools" USING btree ("key");--> statement-breakpoint
CREATE INDEX "checkout_lines_checkout_idx" ON "checkout_lines" USING btree ("checkout_id");--> statement-breakpoint
CREATE UNIQUE INDEX "checkouts_idem_uq" ON "checkouts" USING btree ("devotee_id","idempotency_key");--> statement-breakpoint
CREATE UNIQUE INDEX "checkouts_order_uq" ON "checkouts" USING btree ("gateway_order_id");--> statement-breakpoint
CREATE INDEX "checkouts_status_idx" ON "checkouts" USING btree ("status","expires_at");--> statement-breakpoint
CREATE INDEX "consent_records_devotee_idx" ON "consent_records" USING btree ("devotee_id","created_at");--> statement-breakpoint
CREATE INDEX "devotee_sessions_devotee_idx" ON "devotee_sessions" USING btree ("devotee_id");--> statement-breakpoint
CREATE INDEX "devotee_sessions_expires_idx" ON "devotee_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE UNIQUE INDEX "devotees_phone_uq" ON "devotees" USING btree ("phone");--> statement-breakpoint
CREATE UNIQUE INDEX "jobs_dedupe_uq" ON "jobs" USING btree ("dedupe_key");--> statement-breakpoint
CREATE INDEX "jobs_due_idx" ON "jobs" USING btree ("done_at","run_at");--> statement-breakpoint
CREATE INDEX "otp_challenges_phone_idx" ON "otp_challenges" USING btree ("phone","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payments_gateway_payment_uq" ON "payments" USING btree ("gateway","gateway_payment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "refunds_line_uq" ON "refunds" USING btree ("line_id") WHERE "refunds"."line_id" is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "refunds_whole_payment_uq" ON "refunds" USING btree ("payment_id") WHERE "refunds"."line_id" is null;--> statement-breakpoint
CREATE UNIQUE INDEX "refunds_gateway_uq" ON "refunds" USING btree ("gateway_refund_id");--> statement-breakpoint
CREATE INDEX "saved_names_devotee_idx" ON "saved_names" USING btree ("devotee_id");--> statement-breakpoint
CREATE UNIQUE INDEX "webhook_events_uq" ON "webhook_events" USING btree ("gateway","event_id");