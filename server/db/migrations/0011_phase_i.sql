CREATE TABLE "path_sankalps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"devotee_id" uuid NOT NULL,
	"path_slug" text NOT NULL,
	"goal" integer NOT NULL,
	"count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "path_sankalps_slug" CHECK ("path_sankalps"."path_slug" ~ '^[a-z0-9-]{1,60}$'),
	CONSTRAINT "path_sankalps_goal" CHECK ("path_sankalps"."goal" between 1 and 1008),
	CONSTRAINT "path_sankalps_count" CHECK ("path_sankalps"."count" between 0 and "path_sankalps"."goal"),
	CONSTRAINT "path_sankalps_done" CHECK (("path_sankalps"."completed_at" is null) = ("path_sankalps"."count" < "path_sankalps"."goal"))
);
--> statement-breakpoint
CREATE TABLE "ram_naam_devotees" (
	"devotee_id" uuid PRIMARY KEY NOT NULL,
	"pages" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ram_naam_devotees_pages" CHECK ("ram_naam_devotees"."pages" >= 0)
);
--> statement-breakpoint
CREATE TABLE "ram_naam_site" (
	"id" integer PRIMARY KEY NOT NULL,
	"pages" bigint DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ram_naam_site_single" CHECK ("ram_naam_site"."id" = 1),
	CONSTRAINT "ram_naam_site_pages" CHECK ("ram_naam_site"."pages" >= 0)
);
--> statement-breakpoint
CREATE TABLE "ram_naam_spent" (
	"id" text PRIMARY KEY NOT NULL,
	"spent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ram_naam_spent_id" CHECK ("ram_naam_spent"."id" ~ '^[A-Za-z0-9_-]{43}$')
);
--> statement-breakpoint
ALTER TABLE "path_sankalps" ADD CONSTRAINT "path_sankalps_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ram_naam_devotees" ADD CONSTRAINT "ram_naam_devotees_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "path_sankalps_open_uq" ON "path_sankalps" USING btree ("devotee_id","path_slug") WHERE "path_sankalps"."completed_at" is null;--> statement-breakpoint
CREATE INDEX "path_sankalps_devotee_idx" ON "path_sankalps" USING btree ("devotee_id");--> statement-breakpoint
CREATE INDEX "ram_naam_spent_at_idx" ON "ram_naam_spent" USING btree ("spent_at");