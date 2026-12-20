/**
 * Operational database (Plan C1, PRD §10): what staff change daily without a deploy.
 * Slow content (history, texts, articles, legal) stays typed in `content/`.
 *
 * Rules (database-safety): UTC timestamps, NOT NULL + CHECK for invariants, deliberate ON DELETE,
 * no hard deletes of published rows (they are withdrawn/archived, and every change is in the
 * append-only audit_log, which a trigger in the first migration protects).
 */
import { sql } from "drizzle-orm";
import { bigint, boolean, check, date, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => ts("created_at").notNull().defaultNow();

/** PRD ADM-10. Permissions per role live in server/authz.ts. */
export const staffRole = pgEnum("staff_role", ["admin", "content_editor", "temple_staff", "seva_manager", "prasad_manager", "accounts", "pujari"]);

export const staffUsers = pgTable(
  "staff_users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    role: staffRole("role").notNull(),
    passwordHash: text("password_hash").notNull(),
    /** AES-256-GCM sealed TOTP secret (server/auth/crypto.ts); null until 2FA set-up starts. */
    totpSecretEnc: text("totp_secret_enc"),
    /** Set when the first code is verified: from then on every sign-in needs a code. */
    totpConfirmedAt: ts("totp_confirmed_at"),
    /** Last accepted TOTP time step: a code can't be replayed. */
    totpLastStep: bigint("totp_last_step", { mode: "number" }),
    failedLogins: integer("failed_logins").notNull().default(0),
    lockedUntil: ts("locked_until"),
    disabledAt: ts("disabled_at"),
    passwordChangedAt: ts("password_changed_at").notNull().defaultNow(),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("staff_users_email_uq").on(t.email), check("staff_users_email_lower", sql`${t.email} = lower(${t.email})`), check("staff_users_failed_nonneg", sql`${t.failedLogins} >= 0`)],
);

export const staffSessions = pgTable(
  "staff_sessions",
  {
    /** SHA-256 of the cookie token: a stolen DB row can't be used as a cookie. */
    id: text("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => staffUsers.id, { onDelete: "cascade" }),
    mfaPassed: boolean("mfa_passed").notNull().default(false),
    createdAt: createdAt(),
    lastSeenAt: ts("last_seen_at").notNull().defaultNow(),
    expiresAt: ts("expires_at").notNull(),
    ipMasked: text("ip_masked"),
    userAgent: text("user_agent"),
  },
  (t) => [index("staff_sessions_user_idx").on(t.userId)],
);

/** Fixed-window counters for sign-in throttling (works across instances, unlike memory). */
export const authThrottle = pgTable("auth_throttle", {
  key: text("key").primaryKey(),
  windowStart: ts("window_start").notNull(),
  count: integer("count").notNull().default(0),
});

/** Append-only (trigger in migration 0000): who, what, when, before and after (PRD ADM-12). */
export const auditLog = pgTable(
  "audit_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    at: ts("at").notNull().defaultNow(),
    actorId: uuid("actor_id").references(() => staffUsers.id, { onDelete: "restrict" }),
    /** Snapshot, so the entry still reads correctly after the account changes. */
    actorEmail: text("actor_email"),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: text("entity_id"),
    before: jsonb("before"),
    after: jsonb("after"),
    ipMasked: text("ip_masked"),
  },
  (t) => [index("audit_log_at_idx").on(t.at), index("audit_log_entity_idx").on(t.entity, t.entityId)],
);

/** Date rules for the timings engine (lib/timings.ts DateRule): closures and changed hours. */
export const timingOverrides = pgTable(
  "timing_overrides",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fromDate: date("from_date").notNull(),
    toDate: date("to_date").notNull(),
    closed: boolean("closed").notNull().default(false),
    /** DarshanSlot[] / AartiSlot[]; null keeps the regular schedule for that part. */
    darshan: jsonb("darshan"),
    aarti: jsonb("aarti"),
    noteHi: text("note_hi"),
    noteEn: text("note_en"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
    archivedAt: ts("archived_at"),
  },
  (t) => [check("timing_overrides_range", sql`${t.toDate} >= ${t.fromDate}`), index("timing_overrides_to_idx").on(t.toDate)],
);

export const noticeLevel = pgEnum("notice_level", ["info", "important", "urgent"]);

export const notices = pgTable(
  "notices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    level: noticeLevel("level").notNull().default("info"),
    textHi: text("text_hi").notNull(),
    textEn: text("text_en").notNull(),
    startsAt: ts("starts_at").notNull(),
    endsAt: ts("ends_at").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
    withdrawnAt: ts("withdrawn_at"),
  },
  (t) => [check("notices_window", sql`${t.endsAt} > ${t.startsAt}`), check("notices_text_len", sql`char_length(${t.textHi}) <= 280 and char_length(${t.textEn}) <= 280`), index("notices_ends_idx").on(t.endsAt)],
);

export const crowdLevel = pgEnum("crowd_level", ["low", "moderate", "high", "very_high"]);

/** One row per change; the latest is the current level (history stays for the record). */
export const crowdUpdates = pgTable(
  "crowd_updates",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    level: crowdLevel("level").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
  },
  (t) => [index("crowd_updates_at_idx").on(t.createdAt)],
);

export const shringarPhotos = pgTable(
  "shringar_photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    forDate: date("for_date").notNull(),
    /** Server-chosen random key prefix in object storage; never a user-supplied name. */
    objectKey: text("object_key").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
    withdrawnAt: ts("withdrawn_at"),
  },
  (t) => [uniqueIndex("shringar_photos_key_uq").on(t.objectKey), index("shringar_photos_date_idx").on(t.forDate), check("shringar_photos_size", sql`${t.width} > 0 and ${t.height} > 0`)],
);

/** Confirmed festival dates for the observances in content/temple/utsav.ts (by slug). */
export const utsavDates = pgTable(
  "utsav_dates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    date: date("date").notNull(),
    endDate: date("end_date"),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
    archivedAt: ts("archived_at"),
  },
  (t) => [
    check("utsav_dates_range", sql`${t.endDate} is null or ${t.endDate} >= ${t.date}`),
    /** One live entry per festival and day. */
    uniqueIndex("utsav_dates_live_uq").on(t.slug, t.date).where(sql`${t.archivedAt} is null`),
  ],
);

/** Small switches staff may change (nothing secret, nothing that turns on a money module). */
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedBy: uuid("updated_by").references(() => staffUsers.id, { onDelete: "restrict" }),
  updatedAt: ts("updated_at").notNull().defaultNow(),
});

/* ───────────────────────── Phase D: devotees, consent, basket, payments ───────────────────────── */

/** A devotee is created at their first verified phone OTP (PRD ACC-10). No passwords. */
export const devotees = pgTable(
  "devotees",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** E.164, Indian mobile only: +91 followed by 10 digits starting 6–9. */
    phone: text("phone").notNull(),
    email: text("email"),
    name: text("name"),
    phoneVerifiedAt: ts("phone_verified_at").notNull(),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("devotees_phone_uq").on(t.phone),
    check("devotees_phone_e164_in", sql`${t.phone} ~ '^\\+91[6-9][0-9]{9}$'`),
    check("devotees_email_lower", sql`${t.email} is null or ${t.email} = lower(${t.email})`),
  ],
);

export const devoteeSessions = pgTable(
  "devotee_sessions",
  {
    /** SHA-256 of the cookie token. */
    id: text("id").primaryKey(),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    lastSeenAt: ts("last_seen_at").notNull().defaultNow(),
    expiresAt: ts("expires_at").notNull(),
    ipMasked: text("ip_masked"),
    userAgent: text("user_agent"),
  },
  (t) => [index("devotee_sessions_devotee_idx").on(t.devoteeId), index("devotee_sessions_expires_idx").on(t.expiresAt)],
);

/** One sign-in code. Only an HMAC of the code is stored; single use, 5 minutes, 5 attempts. Purged after 30 days. */
export const otpChallenges = pgTable(
  "otp_challenges",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    phone: text("phone").notNull(),
    codeHash: text("code_hash").notNull(),
    attempts: integer("attempts").notNull().default(0),
    createdAt: createdAt(),
    expiresAt: ts("expires_at").notNull(),
    consumedAt: ts("consumed_at"),
    ipMasked: text("ip_masked"),
  },
  (t) => [index("otp_challenges_phone_idx").on(t.phone, t.createdAt), check("otp_attempts_range", sql`${t.attempts} >= 0 and ${t.attempts} <= 5`)],
);

export const consentStatus = pgEnum("consent_status", ["granted", "denied", "withdrawn"]);

/**
 * DPDP consent ledger (global rule §3): append-only by trigger (migration 0003). Every account
 * creation, checkout notice and optional-consent change is a new row with the notice versions.
 */
export const consentRecords = pgTable(
  "consent_records",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    devoteeId: uuid("devotee_id").references(() => devotees.id, { onDelete: "restrict" }),
    /** Anonymous id for choices made before sign-in (unused until a cookie banner exists). */
    visitorId: text("visitor_id"),
    purpose: text("purpose").notNull(),
    status: consentStatus("status").notNull(),
    /** signup_notice | checkout_notice | checkbox | preferences */
    method: text("method").notNull(),
    source: text("source").notNull().default("web"),
    /** e.g. "terms@1.1;privacy@1.2" */
    noticeVersion: text("notice_version").notNull(),
    ipMasked: text("ip_masked"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
  },
  (t) => [index("consent_records_devotee_idx").on(t.devoteeId, t.createdAt), check("consent_records_subject", sql`${t.devoteeId} is not null or ${t.visitorId} is not null`)],
);

/** Delivery / 80G addresses (PRD §9: only collected for delivery or 80G). */
export const addresses = pgTable(
  "addresses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    line1: text("line1").notNull(),
    line2: text("line2"),
    city: text("city").notNull(),
    state: text("state").notNull(),
    pincode: text("pincode").notNull(),
    phone: text("phone"),
    createdAt: createdAt(),
    archivedAt: ts("archived_at"),
  },
  (t) => [index("addresses_devotee_idx").on(t.devoteeId), check("addresses_pincode", sql`${t.pincode} ~ '^[1-9][0-9]{5}$'`)],
);

/** Sankalp names the devotee chose to save (opt-in; PRD §9 third parties' data). */
export const savedNames = pgTable(
  "saved_names",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    gotra: text("gotra"),
    createdAt: createdAt(),
  },
  (t) => [index("saved_names_devotee_idx").on(t.devoteeId)],
);

/**
 * Limited capacity (a puja slot, a festival seva, a stock batch). Invariant in the DB:
 * held (unpaid reservations) + booked (paid) never exceeds capacity. Changed only by
 * conditional UPDATEs in server/commerce/capacity.ts.
 */
export const capacityPools = pgTable(
  "capacity_pools",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    key: text("key").notNull(),
    capacity: integer("capacity").notNull(),
    held: integer("held").notNull().default(0),
    booked: integer("booked").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("capacity_pools_key_uq").on(t.key),
    check("capacity_nonneg", sql`${t.capacity} >= 0 and ${t.held} >= 0 and ${t.booked} >= 0`),
    check("capacity_not_exceeded", sql`${t.held} + ${t.booked} <= ${t.capacity}`),
  ],
);

export const checkoutStatus = pgEnum("checkout_status", ["open", "paid", "expired"]);

/** A server-priced snapshot of the basket (PRD BASKET-02). The client never sets an amount. */
export const checkouts = pgTable(
  "checkouts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "restrict" }),
    status: checkoutStatus("status").notNull().default("open"),
    totalPaise: bigint("total_paise", { mode: "number" }).notNull(),
    currency: text("currency").notNull().default("INR"),
    /** Client-generated per attempt: a double click or retry returns the same checkout. */
    idempotencyKey: text("idempotency_key").notNull(),
    gatewayOrderId: text("gateway_order_id"),
    email: text("email"),
    address: jsonb("address"),
    noticeVersion: text("notice_version").notNull(),
    createdAt: createdAt(),
    expiresAt: ts("expires_at").notNull(),
    paidAt: ts("paid_at"),
  },
  (t) => [
    uniqueIndex("checkouts_idem_uq").on(t.devoteeId, t.idempotencyKey),
    uniqueIndex("checkouts_order_uq").on(t.gatewayOrderId),
    index("checkouts_status_idx").on(t.status, t.expiresAt),
    check("checkouts_total_pos", sql`${t.totalPaise} > 0`),
    check("checkouts_inr", sql`${t.currency} = 'INR'`),
  ],
);

export const lineStatus = pgEnum("line_status", ["pending", "confirmed", "refund_pending", "refunded"]);

export const checkoutLines = pgTable(
  "checkout_lines",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    checkoutId: uuid("checkout_id")
      .notNull()
      .references(() => checkouts.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    /** seva | prasad | daan (server/commerce/catalog.ts) */
    kind: text("kind").notNull(),
    /** The catalogue reference the price came from (package id, product id, purpose id). */
    ref: text("ref").notNull(),
    titleHi: text("title_hi").notNull(),
    titleEn: text("title_en").notNull(),
    unitPaise: bigint("unit_paise", { mode: "number" }).notNull(),
    qty: integer("qty").notNull(),
    amountPaise: bigint("amount_paise", { mode: "number" }).notNull(),
    poolId: uuid("pool_id").references(() => capacityPools.id, { onDelete: "restrict" }),
    /** True while this line's units are counted in the pool's `held`. */
    holding: boolean("holding").notNull().default(false),
    status: lineStatus("status").notNull().default("pending"),
    /** Line details (sankalp names, slot, gift note) validated by the line's catalogue entry. */
    details: jsonb("details"),
  },
  (t) => [
    index("checkout_lines_checkout_idx").on(t.checkoutId),
    check("lines_qty_pos", sql`${t.qty} > 0 and ${t.qty} <= 100`),
    check("lines_unit_pos", sql`${t.unitPaise} > 0`),
    check("lines_amount", sql`${t.amountPaise} = ${t.unitPaise} * ${t.qty}`),
  ],
);

/** Captured gateway payments: append-only by trigger (money tables, plan §0). */
export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Null when the gateway order is unknown to us (it is refunded in full). */
    checkoutId: uuid("checkout_id").references(() => checkouts.id, { onDelete: "restrict" }),
    gateway: text("gateway").notNull().default("razorpay"),
    gatewayPaymentId: text("gateway_payment_id").notNull(),
    gatewayOrderId: text("gateway_order_id").notNull(),
    amountPaise: bigint("amount_paise", { mode: "number" }).notNull(),
    currency: text("currency").notNull(),
    method: text("method"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("payments_gateway_payment_uq").on(t.gateway, t.gatewayPaymentId), check("payments_amount_pos", sql`${t.amountPaise} > 0`)],
);

export const refundStatus = pgEnum("refund_status", ["pending", "processed", "failed"]);

/** One refund per line (or per whole stray payment). `status` follows the gateway's events. */
export const refunds = pgTable(
  "refunds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "restrict" }),
    /** Null = the whole payment (duplicate or unmatched payment). */
    lineId: uuid("line_id").references(() => checkoutLines.id, { onDelete: "restrict" }),
    amountPaise: bigint("amount_paise", { mode: "number" }).notNull(),
    reason: text("reason").notNull(),
    status: refundStatus("status").notNull().default("pending"),
    gatewayRefundId: text("gateway_refund_id"),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    /** A line is refunded at most once; a whole payment at most once. */
    uniqueIndex("refunds_line_uq").on(t.lineId).where(sql`${t.lineId} is not null`),
    uniqueIndex("refunds_whole_payment_uq").on(t.paymentId).where(sql`${t.lineId} is null`),
    uniqueIndex("refunds_gateway_uq").on(t.gatewayRefundId),
    check("refunds_amount_pos", sql`${t.amountPaise} > 0`),
  ],
);

/** Webhook deliveries already handled (replay protection by the gateway's event id). */
export const webhookEvents = pgTable(
  "webhook_events",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    gateway: text("gateway").notNull(),
    eventId: text("event_id").notNull(),
    type: text("type").notNull(),
    receivedAt: ts("received_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("webhook_events_uq").on(t.gateway, t.eventId)],
);

/**
 * Outbox (owner decision: DB jobs + cron route). Written in the same transaction as the change
 * that needs it; run by /api/jobs/run with retries and backoff. `dedupeKey` makes enqueueing idempotent.
 */
export const jobs = pgTable(
  "jobs",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    kind: text("kind").notNull(),
    payload: jsonb("payload").notNull(),
    dedupeKey: text("dedupe_key"),
    runAt: ts("run_at").notNull().defaultNow(),
    attempts: integer("attempts").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(8),
    lockedUntil: ts("locked_until"),
    lastError: text("last_error"),
    doneAt: ts("done_at"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("jobs_dedupe_uq").on(t.dedupeKey), index("jobs_due_idx").on(t.doneAt, t.runAt)],
);
