CREATE TYPE "public"."invoice_kind" AS ENUM('bill_of_supply', 'tax_invoice');--> statement-breakpoint
CREATE TYPE "public"."prasad_mode" AS ENUM('delivery', 'pickup');--> statement-breakpoint
CREATE TYPE "public"."prasad_status" AS ENUM('placed', 'packed', 'dispatched', 'delivered', 'ready', 'collected', 'cancelled', 'refunded');--> statement-breakpoint
CREATE TABLE "invoice_series" (
	"fy" text PRIMARY KEY NOT NULL,
	"last" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "invoice_series_fy" CHECK ("invoice_series"."fy" ~ '^[0-9]{4}-[0-9]{2}$'),
	CONSTRAINT "invoice_series_last" CHECK ("invoice_series"."last" >= 0)
);
--> statement-breakpoint
CREATE TABLE "prasad_invoices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fy" text NOT NULL,
	"serial" integer NOT NULL,
	"invoice_no" text NOT NULL,
	"kind" "invoice_kind" NOT NULL,
	"checkout_id" uuid NOT NULL,
	"devotee_id" uuid NOT NULL,
	"supplier" jsonb NOT NULL,
	"buyer" jsonb,
	"place_of_supply" text,
	"lines" jsonb NOT NULL,
	"total_paise" bigint NOT NULL,
	"tax_paise" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prasad_invoices_total" CHECK ("prasad_invoices"."total_paise" > 0 and "prasad_invoices"."tax_paise" >= 0 and "prasad_invoices"."tax_paise" <= "prasad_invoices"."total_paise" and "prasad_invoices"."serial" > 0),
	CONSTRAINT "prasad_invoices_bos_no_tax" CHECK ("prasad_invoices"."kind" = 'tax_invoice' or "prasad_invoices"."tax_paise" = 0)
);
--> statement-breakpoint
CREATE TABLE "prasad_order_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"from_status" "prasad_status",
	"to_status" "prasad_status" NOT NULL,
	"actor_type" text NOT NULL,
	"actor_id" uuid,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prasad_order_events_actor" CHECK ("prasad_order_events"."actor_type" in ('devotee', 'staff', 'system'))
);
--> statement-breakpoint
CREATE TABLE "prasad_orders" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"devotee_id" uuid NOT NULL,
	"checkout_id" uuid NOT NULL,
	"line_id" uuid NOT NULL,
	"product_id" uuid NOT NULL,
	"pool_id" uuid NOT NULL,
	"title_hi" text NOT NULL,
	"title_en" text NOT NULL,
	"qty" integer NOT NULL,
	"amount_paise" bigint NOT NULL,
	"hsn" text,
	"gst_rate_percent" integer,
	"mode" "prasad_mode" NOT NULL,
	"ship_to" jsonb,
	"gift" boolean DEFAULT false NOT NULL,
	"gift_message" text,
	"eta_days" integer,
	"courier" text,
	"tracking" text,
	"status" "prasad_status" DEFAULT 'placed' NOT NULL,
	"packed_at" timestamp with time zone,
	"dispatched_at" timestamp with time zone,
	"delivered_at" timestamp with time zone,
	"ready_at" timestamp with time zone,
	"collected_at" timestamp with time zone,
	"cancelled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prasad_orders_amount" CHECK ("prasad_orders"."amount_paise" > 0 and "prasad_orders"."qty" between 1 and 20),
	CONSTRAINT "prasad_orders_ship" CHECK (("prasad_orders"."mode" = 'delivery') = ("prasad_orders"."ship_to" is not null)),
	CONSTRAINT "prasad_orders_gift" CHECK (not "prasad_orders"."gift" or "prasad_orders"."mode" = 'delivery')
);
--> statement-breakpoint
CREATE TABLE "prasad_pincodes" (
	"pincode" text PRIMARY KEY NOT NULL,
	"days" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prasad_pincodes_code" CHECK ("prasad_pincodes"."pincode" ~ '^[1-9][0-9]{5}$'),
	CONSTRAINT "prasad_pincodes_days" CHECK ("prasad_pincodes"."days" between 1 and 30)
);
--> statement-breakpoint
CREATE TABLE "prasad_products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title_hi" text NOT NULL,
	"title_en" text NOT NULL,
	"summary_hi" text NOT NULL,
	"summary_en" text NOT NULL,
	"is_food" boolean NOT NULL,
	"weight_grams" integer,
	"ingredients_hi" text,
	"ingredients_en" text,
	"shelf_life_days" integer,
	"sanctum_note_hi" text,
	"sanctum_note_en" text,
	"price_paise" bigint NOT NULL,
	"hsn" text,
	"gst_rate_percent" integer,
	"max_per_order" integer NOT NULL,
	"delivery" boolean DEFAULT false NOT NULL,
	"pickup" boolean DEFAULT false NOT NULL,
	"pool_id" uuid NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone,
	CONSTRAINT "prasad_products_price" CHECK ("prasad_products"."price_paise" > 0 and "prasad_products"."price_paise" <= 10000000),
	CONSTRAINT "prasad_products_max" CHECK ("prasad_products"."max_per_order" between 1 and 20),
	CONSTRAINT "prasad_products_mode" CHECK ("prasad_products"."delivery" or "prasad_products"."pickup"),
	CONSTRAINT "prasad_products_food" CHECK (not "prasad_products"."is_food" or ("prasad_products"."weight_grams" is not null and "prasad_products"."ingredients_hi" is not null and "prasad_products"."ingredients_en" is not null and "prasad_products"."shelf_life_days" is not null)),
	CONSTRAINT "prasad_products_numbers" CHECK (("prasad_products"."weight_grams" is null or "prasad_products"."weight_grams" between 1 and 100000) and ("prasad_products"."shelf_life_days" is null or "prasad_products"."shelf_life_days" between 1 and 3650) and "prasad_products"."position" between 0 and 99),
	CONSTRAINT "prasad_products_gst" CHECK ("prasad_products"."gst_rate_percent" is null or "prasad_products"."gst_rate_percent" in (0, 5, 12, 18, 28))
);
--> statement-breakpoint
CREATE TABLE "prasad_settings" (
	"id" integer PRIMARY KEY NOT NULL,
	"delivery_on" boolean DEFAULT false NOT NULL,
	"delivery_fee_paise" bigint,
	"free_above_paise" bigint,
	"fee_hsn" text,
	"fee_gst_rate_percent" integer,
	"pickup_on" boolean DEFAULT false NOT NULL,
	"pickup_where_hi" text,
	"pickup_where_en" text,
	"updated_by" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "prasad_settings_single" CHECK ("prasad_settings"."id" = 1),
	CONSTRAINT "prasad_settings_fee" CHECK (("prasad_settings"."delivery_fee_paise" is null or "prasad_settings"."delivery_fee_paise" between 0 and 1000000) and ("prasad_settings"."free_above_paise" is null or "prasad_settings"."free_above_paise" > 0)),
	CONSTRAINT "prasad_settings_gst" CHECK ("prasad_settings"."fee_gst_rate_percent" is null or "prasad_settings"."fee_gst_rate_percent" in (0, 5, 12, 18, 28)),
	CONSTRAINT "prasad_settings_delivery" CHECK (not "prasad_settings"."delivery_on" or "prasad_settings"."delivery_fee_paise" is not null),
	CONSTRAINT "prasad_settings_pickup" CHECK (not "prasad_settings"."pickup_on" or ("prasad_settings"."pickup_where_hi" is not null and "prasad_settings"."pickup_where_en" is not null))
);
--> statement-breakpoint
ALTER TABLE "prasad_invoices" ADD CONSTRAINT "prasad_invoices_fy_invoice_series_fy_fk" FOREIGN KEY ("fy") REFERENCES "public"."invoice_series"("fy") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prasad_invoices" ADD CONSTRAINT "prasad_invoices_checkout_id_checkouts_id_fk" FOREIGN KEY ("checkout_id") REFERENCES "public"."checkouts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prasad_invoices" ADD CONSTRAINT "prasad_invoices_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prasad_order_events" ADD CONSTRAINT "prasad_order_events_order_id_prasad_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."prasad_orders"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prasad_orders" ADD CONSTRAINT "prasad_orders_devotee_id_devotees_id_fk" FOREIGN KEY ("devotee_id") REFERENCES "public"."devotees"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prasad_orders" ADD CONSTRAINT "prasad_orders_checkout_id_checkouts_id_fk" FOREIGN KEY ("checkout_id") REFERENCES "public"."checkouts"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prasad_orders" ADD CONSTRAINT "prasad_orders_line_id_checkout_lines_id_fk" FOREIGN KEY ("line_id") REFERENCES "public"."checkout_lines"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prasad_orders" ADD CONSTRAINT "prasad_orders_product_id_prasad_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."prasad_products"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prasad_orders" ADD CONSTRAINT "prasad_orders_pool_id_capacity_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "public"."capacity_pools"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prasad_products" ADD CONSTRAINT "prasad_products_pool_id_capacity_pools_id_fk" FOREIGN KEY ("pool_id") REFERENCES "public"."capacity_pools"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prasad_products" ADD CONSTRAINT "prasad_products_created_by_staff_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "prasad_settings" ADD CONSTRAINT "prasad_settings_updated_by_staff_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."staff_users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "prasad_invoices_serial_uq" ON "prasad_invoices" USING btree ("fy","serial");--> statement-breakpoint
CREATE UNIQUE INDEX "prasad_invoices_no_uq" ON "prasad_invoices" USING btree ("invoice_no");--> statement-breakpoint
CREATE UNIQUE INDEX "prasad_invoices_checkout_uq" ON "prasad_invoices" USING btree ("checkout_id");--> statement-breakpoint
CREATE INDEX "prasad_order_events_order_idx" ON "prasad_order_events" USING btree ("order_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "prasad_orders_code_uq" ON "prasad_orders" USING btree ("code");--> statement-breakpoint
CREATE UNIQUE INDEX "prasad_orders_line_uq" ON "prasad_orders" USING btree ("line_id");--> statement-breakpoint
CREATE INDEX "prasad_orders_devotee_idx" ON "prasad_orders" USING btree ("devotee_id","created_at");--> statement-breakpoint
CREATE INDEX "prasad_orders_status_idx" ON "prasad_orders" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "prasad_products_slug_uq" ON "prasad_products" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "prasad_products_pool_uq" ON "prasad_products" USING btree ("pool_id");