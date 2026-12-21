CREATE TABLE "tenbd_filings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fy" text NOT NULL,
	"revision" integer NOT NULL,
	"arn" text NOT NULL,
	"filed_on" date NOT NULL,
	"actor_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tenbd_filings_revision" CHECK ("tenbd_filings"."revision" >= 0),
	CONSTRAINT "tenbd_filings_arn" CHECK ("tenbd_filings"."arn" ~ '^[A-Za-z0-9/-]{5,40}$')
);
--> statement-breakpoint
CREATE TABLE "tenbe_certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fy" text NOT NULL,
	"filing_id" uuid NOT NULL,
	"devotee_id" uuid NOT NULL,
	"pan_last4" text NOT NULL,
	"pdf" "bytea" NOT NULL,
	"size_bytes" integer NOT NULL,
	"sha256" text NOT NULL,
	"uploaded_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tenbe_certificates_size" CHECK ("tenbe_certificates"."size_bytes" between 1 and 1048576 and octet_length("tenbe_certificates"."pdf") = "tenbe_certificates"."size_bytes"),
	CONSTRAINT "tenbe_certificates_pan" CHECK ("tenbe_certificates"."pan_last4" ~ '^[0-9]{3}[A-Z]$'),
	CONSTRAINT "tenbe_certificates_sha" CHECK ("tenbe_certificates"."sha256" ~ '^[0-9a-f]{64}$')
);
--> statement-breakpoint
ALTER TABLE "tenbd_filings" ADD CONSTRAINT "tenbd_filings_fy_receipt_series_fy_fk" FOREIGN KEY ("fy") REFERENCES "public"."receipt_series"("fy") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenbd_filings" ADD CONSTRAINT "tenbd_filings_actor_id_staff_users_id_fk" FOREIGN KEY ("actor_id") REFERENCES "public"."staff_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenbe_certificates" ADD CONSTRAINT "tenbe_certificates_fy_receipt_series_fy_fk" FOREIGN KEY ("fy") REFERENCES "public"."receipt_series"("fy") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenbe_certificates" ADD CONSTRAINT "tenbe_certificates_filing_id_tenbd_filings_id_fk" FOREIGN KEY ("filing_id") REFERENCES "public"."tenbd_filings"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenbe_certificates" ADD CONSTRAINT "tenbe_certificates_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tenbe_certificates" ADD CONSTRAINT "tenbe_certificates_uploaded_by_staff_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."staff_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tenbd_filings_fy_revision_uq" ON "tenbd_filings" USING btree ("fy","revision");--> statement-breakpoint
CREATE INDEX "tenbe_certificates_devotee_idx" ON "tenbe_certificates" USING btree ("devotee_id","fy","pan_last4","created_at");--> statement-breakpoint
CREATE INDEX "tenbe_certificates_fy_idx" ON "tenbe_certificates" USING btree ("fy");