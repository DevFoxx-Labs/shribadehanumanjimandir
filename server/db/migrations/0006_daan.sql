CREATE TABLE "daan_purposes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title_hi" text NOT NULL,
	"title_en" text NOT NULL,
	"where_hi" text NOT NULL,
	"where_en" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT false NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "daan_purposes_position" CHECK ("daan_purposes"."position" between 0 and 99)
);
--> statement-breakpoint
CREATE TABLE "donations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fy" text NOT NULL,
	"serial" integer NOT NULL,
	"receipt_no" text NOT NULL,
	"devotee_id" uuid NOT NULL,
	"checkout_id" uuid NOT NULL,
	"line_id" uuid NOT NULL,
	"payment_id" uuid NOT NULL,
	"purpose_id" uuid NOT NULL,
	"purpose_hi" text NOT NULL,
	"purpose_en" text NOT NULL,
	"amount_paise" bigint NOT NULL,
	"donor_name" text,
	"anonymous" boolean DEFAULT false NOT NULL,
	"dedication" text,
	"pan_sealed" text,
	"pan_last4" text,
	"address" jsonb,
	"is_80g" boolean DEFAULT false NOT NULL,
	"trust" jsonb NOT NULL,
	"method" text,
	"gateway_payment_id" text NOT NULL,
	"declared_indian" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "donations_amount" CHECK ("donations"."amount_paise" > 0),
	CONSTRAINT "donations_serial" CHECK ("donations"."serial" > 0),
	CONSTRAINT "donations_declared" CHECK ("donations"."declared_indian"),
	CONSTRAINT "donations_80g_pan" CHECK (not "donations"."is_80g" or ("donations"."pan_sealed" is not null and "donations"."address" is not null and not "donations"."anonymous")),
	CONSTRAINT "donations_anonymous" CHECK ("donations"."anonymous" = ("donations"."donor_name" is null))
);
--> statement-breakpoint
CREATE TABLE "receipt_cancellations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"donation_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"reason" text NOT NULL,
	"actor_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "receipt_cancellations_kind" CHECK ("receipt_cancellations"."kind" in ('staff', 'refund'))
);
--> statement-breakpoint
CREATE TABLE "receipt_series" (
	"fy" text PRIMARY KEY NOT NULL,
	"last" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "receipt_series_fy" CHECK ("receipt_series"."fy" ~ '^[0-9]{4}-[0-9]{2}$'),
	CONSTRAINT "receipt_series_last" CHECK ("receipt_series"."last" >= 0)
);
--> statement-breakpoint
CREATE TABLE "settlement_items" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "settlement_items_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"gateway" text DEFAULT 'razorpay' NOT NULL,
	"type" text NOT NULL,
	"entity_id" text NOT NULL,
	"payment_id" text,
	"order_id" text,
	"settlement_id" text NOT NULL,
	"utr" text,
	"amount_paise" bigint NOT NULL,
	"fee_paise" bigint DEFAULT 0 NOT NULL,
	"tax_paise" bigint DEFAULT 0 NOT NULL,
	"settled_at" timestamp with time zone,
	"report_day" date NOT NULL,
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "daan_purposes" ADD CONSTRAINT "daan_purposes_created_by_staff_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "donations" ADD CONSTRAINT "donations_fy_receipt_series_fy_fk" FOREIGN KEY ("fy") REFERENCES "public"."receipt_series"("fy") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "donations" ADD CONSTRAINT "donations_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "donations" ADD CONSTRAINT "donations_checkout_id_checkouts_id_fk" FOREIGN KEY ("checkout_id") REFERENCES "public"."checkouts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "donations" ADD CONSTRAINT "donations_line_id_checkout_lines_id_fk" FOREIGN KEY ("line_id") REFERENCES "public"."checkout_lines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "donations" ADD CONSTRAINT "donations_payment_id_payments_id_fk" FOREIGN KEY ("payment_id") REFERENCES "public"."payments"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "donations" ADD CONSTRAINT "donations_purpose_id_daan_purposes_id_fk" FOREIGN KEY ("purpose_id") REFERENCES "public"."daan_purposes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt_cancellations" ADD CONSTRAINT "receipt_cancellations_donation_id_donations_id_fk" FOREIGN KEY ("donation_id") REFERENCES "public"."donations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "receipt_cancellations" ADD CONSTRAINT "receipt_cancellations_actor_id_staff_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."staff_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "donations_fy_serial_uq" ON "donations" USING btree ("fy","serial");--> statement-breakpoint
CREATE UNIQUE INDEX "donations_receipt_uq" ON "donations" USING btree ("receipt_no");--> statement-breakpoint
CREATE UNIQUE INDEX "donations_line_uq" ON "donations" USING btree ("line_id");--> statement-breakpoint
CREATE INDEX "donations_devotee_idx" ON "donations" USING btree ("devotee_id","created_at");--> statement-breakpoint
CREATE INDEX "donations_fy_idx" ON "donations" USING btree ("fy","purpose_id");--> statement-breakpoint
CREATE UNIQUE INDEX "receipt_cancellations_donation_uq" ON "receipt_cancellations" USING btree ("donation_id");--> statement-breakpoint
CREATE UNIQUE INDEX "settlement_items_uq" ON "settlement_items" USING btree ("gateway","type","entity_id","settlement_id");--> statement-breakpoint
CREATE INDEX "settlement_items_payment_idx" ON "settlement_items" USING btree ("payment_id");--> statement-breakpoint
CREATE INDEX "settlement_items_day_idx" ON "settlement_items" USING btree ("report_day");