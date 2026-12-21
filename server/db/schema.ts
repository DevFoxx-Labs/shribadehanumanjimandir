/**
 * Operational database (Plan C1, PRD §10): what staff change daily without a deploy.
 * Slow content (history, texts, articles, legal) stays typed in `content/`.
 *
 * Rules (database-safety): UTC timestamps, NOT NULL + CHECK for invariants, deliberate ON DELETE,
 * no hard deletes of published rows (they are withdrawn/archived, and every change is in the
 * append-only audit_log, which a trigger in the first migration protects).
 */
import { sql } from "drizzle-orm";
import { bigint, boolean, check, customType, date, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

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

/**
 * A devotee is created at their first verified phone OTP (PRD ACC-10). No passwords. An erased
 * account (ACC-13, Phase H) keeps its row so the consent ledger and statutory financial rows
 * still point somewhere, but loses phone, email and name: phone is null exactly when deleted.
 */
export const devotees = pgTable(
  "devotees",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** E.164, Indian mobile only: +91 followed by 10 digits starting 6–9. */
    phone: text("phone"),
    email: text("email"),
    name: text("name"),
    phoneVerifiedAt: ts("phone_verified_at").notNull(),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
    deletedAt: ts("deleted_at"),
  },
  (t) => [
    uniqueIndex("devotees_phone_uq").on(t.phone),
    check("devotees_phone_e164_in", sql`${t.phone} is null or ${t.phone} ~ '^\\+91[6-9][0-9]{9}$'`),
    check("devotees_erased", sql`(${t.deletedAt} is null) = (${t.phone} is not null)`),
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

/* ---------- Phase E: puja and seva booking ---------- */

/**
 * A seva the temple offers (PRD SEVA-10), created by staff: no seva, price or rule is ever
 * typed into the code. `weekdayMask` bit n = weekday n (0 = Sunday, IST). An event-linked seva
 * (UTSAV-12) has `utsavSlug` and is bookable only on that festival's live dates instead.
 * Times are minutes after midnight IST. Cancellation: self-service until `cancelCutoffHours`
 * before the start, refunding `cancelRefundPercent` of the amount to the original method.
 */
export const proofType = pgEnum("proof_type", ["video", "photo"]);

export const sevas = pgTable(
  "sevas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    titleHi: text("title_hi").notNull(),
    titleEn: text("title_en").notNull(),
    summaryHi: text("summary_hi").notNull(),
    summaryEn: text("summary_en").notNull(),
    deityHi: text("deity_hi").notNull(),
    deityEn: text("deity_en").notNull(),
    whatHi: text("what_hi").notNull(),
    whatEn: text("what_en").notNull(),
    byHi: text("by_hi").notNull(),
    byEn: text("by_en").notNull(),
    whereHi: text("where_hi").notNull(),
    whereEn: text("where_en").notNull(),
    startMinute: integer("start_minute").notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    weekdayMask: integer("weekday_mask").notNull().default(0),
    utsavSlug: text("utsav_slug"),
    dailyCapacity: integer("daily_capacity").notNull(),
    bookingCutoffHours: integer("booking_cutoff_hours").notNull(),
    proofType: proofType("proof_type").notNull(),
    proofSlaHours: integer("proof_sla_hours").notNull(),
    inPerson: boolean("in_person").notNull().default(false),
    cancelCutoffHours: integer("cancel_cutoff_hours").notNull(),
    cancelRefundPercent: integer("cancel_refund_percent").notNull(),
    published: boolean("published").notNull().default(false),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
    archivedAt: ts("archived_at"),
  },
  (t) => [
    uniqueIndex("sevas_slug_uq").on(t.slug),
    check("sevas_slug_fmt", sql`${t.slug} ~ '^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$'`),
    check("sevas_start", sql`${t.startMinute} between 0 and 1439`),
    check("sevas_duration", sql`${t.durationMinutes} between 5 and 1440`),
    check("sevas_weekdays", sql`${t.weekdayMask} between 0 and 127`),
    check("sevas_days_or_utsav", sql`${t.weekdayMask} > 0 or ${t.utsavSlug} is not null`),
    check("sevas_capacity", sql`${t.dailyCapacity} between 1 and 10000`),
    check("sevas_cutoff", sql`${t.bookingCutoffHours} between 0 and 720`),
    check("sevas_sla", sql`${t.proofSlaHours} between 1 and 720`),
    check("sevas_cancel", sql`${t.cancelCutoffHours} between 0 and 720 and ${t.cancelRefundPercent} between 0 and 100`),
  ],
);

/** A package of a seva (₹ price in paise and what it includes). Archived, never deleted. */
export const sevaPackages = pgTable(
  "seva_packages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sevaId: uuid("seva_id")
      .notNull()
      .references(() => sevas.id, { onDelete: "restrict" }),
    titleHi: text("title_hi").notNull(),
    titleEn: text("title_en").notNull(),
    inclusionsHi: text("inclusions_hi").notNull(),
    inclusionsEn: text("inclusions_en").notNull(),
    pricePaise: bigint("price_paise", { mode: "number" }).notNull(),
    popular: boolean("popular").notNull().default(false),
    /** Premium: a proof of its own per booking (otherwise one proof per seva and day). */
    proofPerBooking: boolean("proof_per_booking").notNull().default(false),
    position: integer("position").notNull().default(0),
    createdAt: createdAt(),
    archivedAt: ts("archived_at"),
  },
  (t) => [index("seva_packages_seva_idx").on(t.sevaId), check("seva_packages_price", sql`${t.pricePaise} > 0 and ${t.pricePaise} <= 10000000000`)],
);

/** Proof media (PRD SEVA-13): private R2 object, delivered by an expiring link, purged at 90 days. */
export const proofStatus = pgEnum("proof_status", ["uploading", "ready", "purged"]);

export const proofs = pgTable(
  "proofs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sevaId: uuid("seva_id")
      .notNull()
      .references(() => sevas.id, { onDelete: "restrict" }),
    date: date("date").notNull(),
    /** Null = the batch proof of this seva and day; set = a premium booking's own proof. */
    bookingId: uuid("booking_id"),
    objectKey: text("object_key").notNull(),
    contentType: text("content_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }),
    status: proofStatus("status").notNull().default("uploading"),
    uploadedBy: uuid("uploaded_by")
      .notNull()
      .references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
    readyAt: ts("ready_at"),
    purgedAt: ts("purged_at"),
  },
  (t) => [uniqueIndex("proofs_key_uq").on(t.objectKey), index("proofs_seva_date_idx").on(t.sevaId, t.date), index("proofs_ready_idx").on(t.status, t.readyAt)],
);

/**
 * A paid booking (Plan E1). It is created by the payment webhook in the same transaction that
 * marks the checkout paid (the unpaid stage is the held checkout line), so a booking always has
 * a payment. Sankalp details and the WhatsApp number are purged 90 days after the proof
 * (PRD §9). Changes go only through server/seva/bookings.ts, which writes booking_events.
 */
export const bookingStatus = pgEnum("booking_status", ["confirmed", "scheduled", "performed", "proof_sent", "closed", "cancelled", "refunded"]);

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Short code for the counter and messages (no personal data in it). */
    code: text("code").notNull(),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "restrict" }),
    checkoutId: uuid("checkout_id")
      .notNull()
      .references(() => checkouts.id, { onDelete: "restrict" }),
    lineId: uuid("line_id")
      .notNull()
      .references(() => checkoutLines.id, { onDelete: "restrict" }),
    sevaId: uuid("seva_id")
      .notNull()
      .references(() => sevas.id, { onDelete: "restrict" }),
    packageId: uuid("package_id")
      .notNull()
      .references(() => sevaPackages.id, { onDelete: "restrict" }),
    date: date("date").notNull(),
    /** date + the seva's start time, fixed at booking (moved only by a reschedule). */
    startsAt: ts("starts_at").notNull(),
    /** The cancellation rule shown before payment, kept as it was then. */
    cancelCutoffHours: integer("cancel_cutoff_hours").notNull(),
    cancelRefundPercent: integer("cancel_refund_percent").notNull(),
    poolId: uuid("pool_id")
      .notNull()
      .references(() => capacityPools.id, { onDelete: "restrict" }),
    amountPaise: bigint("amount_paise", { mode: "number" }).notNull(),
    status: bookingStatus("status").notNull().default("confirmed"),
    proofPerBooking: boolean("proof_per_booking").notNull().default(false),
    sankalp: jsonb("sankalp"),
    whatsapp: text("whatsapp"),
    proofId: uuid("proof_id").references(() => proofs.id, { onDelete: "restrict" }),
    rescheduleCount: integer("reschedule_count").notNull().default(0),
    checkedInAt: ts("checked_in_at"),
    performedAt: ts("performed_at"),
    proofSentAt: ts("proof_sent_at"),
    cancelledAt: ts("cancelled_at"),
    closedAt: ts("closed_at"),
    purgedAt: ts("purged_at"),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("bookings_code_uq").on(t.code),
    uniqueIndex("bookings_line_uq").on(t.lineId),
    index("bookings_devotee_idx").on(t.devoteeId, t.date),
    index("bookings_seva_date_idx").on(t.sevaId, t.date, t.status),
    check("bookings_amount", sql`${t.amountPaise} > 0`),
    check("bookings_cancel_rule", sql`${t.cancelCutoffHours} between 0 and 720 and ${t.cancelRefundPercent} between 0 and 100`),
    check("bookings_reschedules", sql`${t.rescheduleCount} between 0 and 3`),
    check("bookings_whatsapp", sql`${t.whatsapp} is null or ${t.whatsapp} ~ '^\\+91[6-9][0-9]{9}$'`),
  ],
);

/** Each booking's history (devotee-visible). Append-only by trigger. */
export const bookingEvents = pgTable(
  "booking_events",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "restrict" }),
    fromStatus: bookingStatus("from_status"),
    toStatus: bookingStatus("to_status").notNull(),
    /** devotee | staff | system */
    actorType: text("actor_type").notNull(),
    actorId: uuid("actor_id"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [index("booking_events_booking_idx").on(t.bookingId, t.id), check("booking_events_actor", sql`${t.actorType} in ('devotee', 'staff', 'system')`)],
);

/* ---------- Phase F: donations and receipts ---------- */

/**
 * A donation purpose (PRD DAAN-10), created by staff (owner decision 2026-12-20: nothing is
 * seeded). `where*` is the one line "where your donation goes" shown under the chip.
 */
export const daanPurposes = pgTable(
  "daan_purposes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    titleHi: text("title_hi").notNull(),
    titleEn: text("title_en").notNull(),
    whereHi: text("where_hi").notNull(),
    whereEn: text("where_en").notNull(),
    position: integer("position").notNull().default(0),
    active: boolean("active").notNull().default(false),
    createdBy: uuid("created_by").references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
    archivedAt: ts("archived_at"),
  },
  (t) => [check("daan_purposes_position", sql`${t.position} between 0 and 99`)],
);

/**
 * Receipt serials, one row per Indian financial year ("2026-27"). The serial is taken with
 * `insert … on conflict do update set last = last + 1 returning last` inside the payment
 * transaction: the row lock serialises donors, and a rollback gives the number back, so the
 * serials have no gaps and no duplicates (PRD DAAN-12).
 */
export const receiptSeries = pgTable(
  "receipt_series",
  {
    fy: text("fy").primaryKey(),
    last: integer("last").notNull().default(0),
  },
  (t) => [check("receipt_series_fy", sql`${t.fy} ~ '^[0-9]{4}-[0-9]{2}$'`), check("receipt_series_last", sql`${t.last} >= 0`)],
);

/**
 * One receipt per donation line (PRD DAAN-12), written in the payment transaction. Append-only
 * by trigger: a receipt is never edited or deleted; a mistake or refund is a row in
 * `receipt_cancellations` (a reversing entry) and the serial stays used.
 * PAN is sealed (AES-256-GCM, AUTH_ENCRYPTION_KEY); only the last four characters are plain.
 */
export const donations = pgTable(
  "donations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fy: text("fy")
      .notNull()
      .references(() => receiptSeries.fy, { onDelete: "restrict" }),
    serial: integer("serial").notNull(),
    receiptNo: text("receipt_no").notNull(),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "restrict" }),
    checkoutId: uuid("checkout_id")
      .notNull()
      .references(() => checkouts.id, { onDelete: "restrict" }),
    lineId: uuid("line_id")
      .notNull()
      .references(() => checkoutLines.id, { onDelete: "restrict" }),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "restrict" }),
    purposeId: uuid("purpose_id")
      .notNull()
      .references(() => daanPurposes.id, { onDelete: "restrict" }),
    purposeHi: text("purpose_hi").notNull(),
    purposeEn: text("purpose_en").notNull(),
    amountPaise: bigint("amount_paise", { mode: "number" }).notNull(),
    /** Null when the donor chose anonymous (then never 80G). */
    donorName: text("donor_name"),
    anonymous: boolean("anonymous").notNull().default(false),
    /** "In the name of" (dedication), shown on the receipt. */
    dedication: text("dedication"),
    panSealed: text("pan_sealed"),
    panLast4: text("pan_last4"),
    address: jsonb("address"),
    /** True only if the trust had 80G on (with PAN + URN) at payment AND the donor asked for it. */
    is80G: boolean("is_80g").notNull().default(false),
    /** The trust's facts as printed on the receipt, fixed at payment. */
    trust: jsonb("trust").notNull(),
    method: text("method"),
    gatewayPaymentId: text("gateway_payment_id").notNull(),
    /** The donor's declaration: Indian citizen, own funds, from an Indian source (DAAN-13). */
    declaredIndian: boolean("declared_indian").notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("donations_fy_serial_uq").on(t.fy, t.serial),
    uniqueIndex("donations_receipt_uq").on(t.receiptNo),
    uniqueIndex("donations_line_uq").on(t.lineId),
    index("donations_devotee_idx").on(t.devoteeId, t.createdAt),
    index("donations_fy_idx").on(t.fy, t.purposeId),
    check("donations_amount", sql`${t.amountPaise} > 0`),
    check("donations_serial", sql`${t.serial} > 0`),
    check("donations_declared", sql`${t.declaredIndian}`),
    check("donations_80g_pan", sql`not ${t.is80G} or (${t.panSealed} is not null and ${t.address} is not null and not ${t.anonymous})`),
    check("donations_anonymous", sql`${t.anonymous} = (${t.donorName} is null)`),
  ],
);

/** A reversing entry for a receipt (staff with a reason, or an automatic refund). Append-only. */
export const receiptCancellations = pgTable(
  "receipt_cancellations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    donationId: uuid("donation_id")
      .notNull()
      .references(() => donations.id, { onDelete: "restrict" }),
    /** staff | refund */
    kind: text("kind").notNull(),
    reason: text("reason").notNull(),
    actorId: uuid("actor_id").references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("receipt_cancellations_donation_uq").on(t.donationId), check("receipt_cancellations_kind", sql`${t.kind} in ('staff', 'refund')`)],
);

/**
 * Lines of the gateway's settlement recon report (owner decision: Settlements API), stored as
 * fetched so the accounts screen can match them to our payments. Re-fetching a day is a no-op.
 */
export const settlementItems = pgTable(
  "settlement_items",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    gateway: text("gateway").notNull().default("razorpay"),
    /** payment | refund | adjustment | transfer … */
    type: text("type").notNull(),
    entityId: text("entity_id").notNull(),
    paymentId: text("payment_id"),
    orderId: text("order_id"),
    settlementId: text("settlement_id").notNull(),
    utr: text("utr"),
    /** Signed: credit positive, debit negative. */
    amountPaise: bigint("amount_paise", { mode: "number" }).notNull(),
    feePaise: bigint("fee_paise", { mode: "number" }).notNull().default(0),
    taxPaise: bigint("tax_paise", { mode: "number" }).notNull().default(0),
    settledAt: ts("settled_at"),
    reportDay: date("report_day").notNull(),
    fetchedAt: ts("fetched_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("settlement_items_uq").on(t.gateway, t.type, t.entityId, t.settlementId), index("settlement_items_payment_idx").on(t.paymentId), index("settlement_items_day_idx").on(t.reportDay)],
);

/* ---------- Phase G: prasad (PRD PRASAD-10…13, BASKET-03) ---------- */

/**
 * A prasad product. Staff create every product, price and food fact in /admin/prasad; nothing
 * is seeded. Stock is a capacity pool (server/commerce/capacity.ts), never a column here.
 */
export const prasadProducts = pgTable(
  "prasad_products",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    titleHi: text("title_hi").notNull(),
    titleEn: text("title_en").notNull(),
    summaryHi: text("summary_hi").notNull(),
    summaryEn: text("summary_en").notNull(),
    /** Food needs weight, ingredients and shelf life on the page (FSS labelling, PRASAD-10). */
    isFood: boolean("is_food").notNull(),
    weightGrams: integer("weight_grams"),
    ingredientsHi: text("ingredients_hi"),
    ingredientsEn: text("ingredients_en"),
    shelfLifeDays: integer("shelf_life_days"),
    /** "Offered at the sanctum …": shown only when staff enter it (it must be true). */
    sanctumNoteHi: text("sanctum_note_hi"),
    sanctumNoteEn: text("sanctum_note_en"),
    pricePaise: bigint("price_paise", { mode: "number" }).notNull(),
    /** Printed on a tax invoice; the CA gives the code and rate. */
    hsn: text("hsn"),
    gstRatePercent: integer("gst_rate_percent"),
    maxPerOrder: integer("max_per_order").notNull(),
    delivery: boolean("delivery").notNull().default(false),
    pickup: boolean("pickup").notNull().default(false),
    poolId: uuid("pool_id")
      .notNull()
      .references(() => capacityPools.id, { onDelete: "restrict" }),
    position: integer("position").notNull().default(0),
    published: boolean("published").notNull().default(false),
    createdBy: uuid("created_by").references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
    archivedAt: ts("archived_at"),
  },
  (t) => [
    uniqueIndex("prasad_products_slug_uq").on(t.slug),
    uniqueIndex("prasad_products_pool_uq").on(t.poolId),
    check("prasad_products_price", sql`${t.pricePaise} > 0 and ${t.pricePaise} <= 10000000`),
    check("prasad_products_max", sql`${t.maxPerOrder} between 1 and 20`),
    check("prasad_products_mode", sql`${t.delivery} or ${t.pickup}`),
    check("prasad_products_food", sql`not ${t.isFood} or (${t.weightGrams} is not null and ${t.ingredientsHi} is not null and ${t.ingredientsEn} is not null and ${t.shelfLifeDays} is not null)`),
    check("prasad_products_numbers", sql`(${t.weightGrams} is null or ${t.weightGrams} between 1 and 100000) and (${t.shelfLifeDays} is null or ${t.shelfLifeDays} between 1 and 3650) and ${t.position} between 0 and 99`),
    check("prasad_products_gst", sql`${t.gstRatePercent} is null or ${t.gstRatePercent} in (0, 5, 12, 18, 28)`),
  ],
);

/** One row (id = 1): delivery fee and pickup place, set by staff. Unset = that mode is off. */
export const prasadSettings = pgTable(
  "prasad_settings",
  {
    id: integer("id").primaryKey(),
    deliveryOn: boolean("delivery_on").notNull().default(false),
    deliveryFeePaise: bigint("delivery_fee_paise", { mode: "number" }),
    freeAbovePaise: bigint("free_above_paise", { mode: "number" }),
    feeHsn: text("fee_hsn"),
    feeGstRatePercent: integer("fee_gst_rate_percent"),
    pickupOn: boolean("pickup_on").notNull().default(false),
    pickupWhereHi: text("pickup_where_hi"),
    pickupWhereEn: text("pickup_where_en"),
    updatedBy: uuid("updated_by").references(() => staffUsers.id, { onDelete: "restrict" }),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    check("prasad_settings_single", sql`${t.id} = 1`),
    check("prasad_settings_fee", sql`(${t.deliveryFeePaise} is null or ${t.deliveryFeePaise} between 0 and 1000000) and (${t.freeAbovePaise} is null or ${t.freeAbovePaise} > 0)`),
    check("prasad_settings_gst", sql`${t.feeGstRatePercent} is null or ${t.feeGstRatePercent} in (0, 5, 12, 18, 28)`),
    check("prasad_settings_delivery", sql`not ${t.deliveryOn} or ${t.deliveryFeePaise} is not null`),
    check("prasad_settings_pickup", sql`not ${t.pickupOn} or (${t.pickupWhereHi} is not null and ${t.pickupWhereEn} is not null)`),
  ],
);

/** Pincodes staff deliver to (uploaded list; a courier API can replace it later), with days. */
export const prasadPincodes = pgTable(
  "prasad_pincodes",
  {
    pincode: text("pincode").primaryKey(),
    days: integer("days").notNull(),
    createdAt: createdAt(),
  },
  (t) => [check("prasad_pincodes_code", sql`${t.pincode} ~ '^[1-9][0-9]{5}$'`), check("prasad_pincodes_days", sql`${t.days} between 1 and 30`)],
);

export const prasadMode = pgEnum("prasad_mode", ["delivery", "pickup"]);
export const prasadStatus = pgEnum("prasad_status", ["placed", "packed", "dispatched", "delivered", "ready", "collected", "cancelled", "refunded"]);

/** One order per paid prasad line (one product, one destination). Made only by the payment. */
export const prasadOrders = pgTable(
  "prasad_orders",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Short code for the counter and messages: "PR-7K2M9QXA". */
    code: text("code").notNull(),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "restrict" }),
    checkoutId: uuid("checkout_id")
      .notNull()
      .references(() => checkouts.id, { onDelete: "restrict" }),
    lineId: uuid("line_id")
      .notNull()
      .references(() => checkoutLines.id, { onDelete: "restrict" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => prasadProducts.id, { onDelete: "restrict" }),
    poolId: uuid("pool_id")
      .notNull()
      .references(() => capacityPools.id, { onDelete: "restrict" }),
    titleHi: text("title_hi").notNull(),
    titleEn: text("title_en").notNull(),
    qty: integer("qty").notNull(),
    amountPaise: bigint("amount_paise", { mode: "number" }).notNull(),
    /** HSN and GST rate as they were at payment (the invoice prints these). */
    hsn: text("hsn"),
    gstRatePercent: integer("gst_rate_percent"),
    mode: prasadMode("mode").notNull(),
    /** Delivery address (the devotee's own or a gift recipient's). Null for pickup. */
    shipTo: jsonb("ship_to"),
    gift: boolean("gift").notNull().default(false),
    /** Printed on the gift card; erased once the order is delivered or cancelled. */
    giftMessage: text("gift_message"),
    etaDays: integer("eta_days"),
    courier: text("courier"),
    tracking: text("tracking"),
    status: prasadStatus("status").notNull().default("placed"),
    packedAt: ts("packed_at"),
    dispatchedAt: ts("dispatched_at"),
    deliveredAt: ts("delivered_at"),
    readyAt: ts("ready_at"),
    collectedAt: ts("collected_at"),
    cancelledAt: ts("cancelled_at"),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("prasad_orders_code_uq").on(t.code),
    uniqueIndex("prasad_orders_line_uq").on(t.lineId),
    index("prasad_orders_devotee_idx").on(t.devoteeId, t.createdAt),
    index("prasad_orders_status_idx").on(t.status, t.createdAt),
    check("prasad_orders_amount", sql`${t.amountPaise} > 0 and ${t.qty} between 1 and 20`),
    check("prasad_orders_ship", sql`(${t.mode} = 'delivery') = (${t.shipTo} is not null)`),
    check("prasad_orders_gift", sql`not ${t.gift} or ${t.mode} = 'delivery'`),
  ],
);

/** An order's history: append-only (trigger in 0009_prasad_guards.sql). */
export const prasadOrderEvents = pgTable(
  "prasad_order_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => prasadOrders.id, { onDelete: "restrict" }),
    fromStatus: prasadStatus("from_status"),
    toStatus: prasadStatus("to_status").notNull(),
    actorType: text("actor_type").notNull(),
    actorId: uuid("actor_id"),
    note: text("note"),
    createdAt: createdAt(),
  },
  (t) => [index("prasad_order_events_order_idx").on(t.orderId, t.createdAt), check("prasad_order_events_actor", sql`${t.actorType} in ('devotee', 'staff', 'system')`)],
);

/** Gap-free invoice / bill-of-supply numbers per financial year (like receipt_series). */
export const invoiceSeries = pgTable(
  "invoice_series",
  {
    fy: text("fy").primaryKey(),
    last: integer("last").notNull().default(0),
  },
  (t) => [check("invoice_series_fy", sql`${t.fy} ~ '^[0-9]{4}-[0-9]{2}$'`), check("invoice_series_last", sql`${t.last} >= 0`)],
);

export const invoiceKind = pgEnum("invoice_kind", ["bill_of_supply", "tax_invoice"]);

/** One sale document per paid checkout with prasad (BASKET-03). Append-only. */
export const prasadInvoices = pgTable(
  "prasad_invoices",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fy: text("fy")
      .notNull()
      .references(() => invoiceSeries.fy, { onDelete: "restrict" }),
    serial: integer("serial").notNull(),
    invoiceNo: text("invoice_no").notNull(),
    kind: invoiceKind("kind").notNull(),
    checkoutId: uuid("checkout_id")
      .notNull()
      .references(() => checkouts.id, { onDelete: "restrict" }),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "restrict" }),
    /** Seller facts as printed (trust name, address, GSTIN, state, FSSAI). */
    supplier: jsonb("supplier").notNull(),
    /** Buyer name and address as printed (null for a pickup-only sale with no address). */
    buyer: jsonb("buyer"),
    placeOfSupply: text("place_of_supply"),
    /** Printed rows: title, hsn, qty, unit, amount, taxable, rate, cgst, sgst, igst (paise). */
    lines: jsonb("lines").notNull(),
    totalPaise: bigint("total_paise", { mode: "number" }).notNull(),
    taxPaise: bigint("tax_paise", { mode: "number" }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("prasad_invoices_serial_uq").on(t.fy, t.serial),
    uniqueIndex("prasad_invoices_no_uq").on(t.invoiceNo),
    uniqueIndex("prasad_invoices_checkout_uq").on(t.checkoutId),
    check("prasad_invoices_total", sql`${t.totalPaise} > 0 and ${t.taxPaise} >= 0 and ${t.taxPaise} <= ${t.totalPaise} and ${t.serial} > 0`),
    check("prasad_invoices_bos_no_tax", sql`${t.kind} = 'tax_invoice' or ${t.taxPaise} = 0`),
  ],
);

/* ───────────────────────── Phase H: reminders, web push, live ───────────────────────── */

/**
 * A browser's web-push subscription (owner decision 2026-12-20: web-push package). The endpoint
 * is a push-service URL the browser gave us; only allow-listed push-service hosts are stored, so
 * the sender can't be pointed at any other server (SSRF). Dropped on 404/410 or repeated failure.
 */
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    failures: integer("failures").notNull().default(0),
    createdAt: createdAt(),
    lastOkAt: ts("last_ok_at"),
  },
  (t) => [uniqueIndex("push_subscriptions_endpoint_uq").on(t.endpoint), index("push_subscriptions_devotee_idx").on(t.devoteeId), check("push_subscriptions_https", sql`${t.endpoint} like 'https://%'`)],
);

/**
 * Which aartis a devotee wants a reminder for (PRD DARSHAN-04). The channels are NOT stored
 * here: each channel is its own optional consent in the ledger (aarti_push, aarti_email), read
 * at send time, so withdrawing consent stops the next reminder.
 */
export const reminderPrefs = pgTable(
  "reminder_prefs",
  {
    devoteeId: uuid("devotee_id")
      .primaryKey()
      .references(() => devotees.id, { onDelete: "cascade" }),
    aartis: text("aartis").array().notNull(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [check("reminder_prefs_count", sql`cardinality(${t.aartis}) between 1 and 10`)],
);

export const liveKind = pgEnum("live_kind", ["video", "channel"]);

/** The live stream (PRD DARSHAN-12; owner decision: YouTube, no-cookie, click to load). One row. */
export const liveSettings = pgTable(
  "live_settings",
  {
    id: integer("id").primaryKey(),
    kind: liveKind("kind"),
    youtubeId: text("youtube_id"),
    noteHi: text("note_hi"),
    noteEn: text("note_en"),
    updatedBy: uuid("updated_by").references(() => staffUsers.id, { onDelete: "restrict" }),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    check("live_settings_single", sql`${t.id} = 1`),
    check(
      "live_settings_id",
      sql`(${t.kind} is null and ${t.youtubeId} is null) or (${t.kind} = 'video' and ${t.youtubeId} ~ '^[A-Za-z0-9_-]{11}$') or (${t.kind} = 'channel' and ${t.youtubeId} ~ '^UC[A-Za-z0-9_-]{22}$')`,
    ),
  ],
);

/* ---------- Phase I: engagement (batch 1) ---------- */

/**
 * A devotee's path sankalp (PRD PATH-04, P2 sync): "11 Hanuman Chalisa", counted on the account.
 * One open sankalp per path; a finished one keeps its row (completedAt) as the devotee's history.
 */
export const pathSankalps = pgTable(
  "path_sankalps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "cascade" }),
    pathSlug: text("path_slug").notNull(),
    goal: integer("goal").notNull(),
    count: integer("count").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
    completedAt: ts("completed_at"),
  },
  (t) => [
    uniqueIndex("path_sankalps_open_uq").on(t.devoteeId, t.pathSlug).where(sql`${t.completedAt} is null`),
    index("path_sankalps_devotee_idx").on(t.devoteeId),
    check("path_sankalps_slug", sql`${t.pathSlug} ~ '^[a-z0-9-]{1,60}$'`),
    check("path_sankalps_goal", sql`${t.goal} between 1 and 1008`),
    check("path_sankalps_count", sql`${t.count} between 0 and ${t.goal}`),
    check("path_sankalps_done", sql`(${t.completedAt} is null) = (${t.count} < ${t.goal})`),
  ],
);

/** Ram naam lekhan (PRD RAM-02): a signed-in devotee's own total, counted in pages of 108. */
export const ramNaamDevotees = pgTable(
  "ram_naam_devotees",
  {
    devoteeId: uuid("devotee_id")
      .primaryKey()
      .references(() => devotees.id, { onDelete: "cascade" }),
    pages: integer("pages").notNull().default(0),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [check("ram_naam_devotees_pages", sql`${t.pages} >= 0`)],
);

/** The site-wide Ram naam total (one row): pages of 108, anonymous, no personal data. */
export const ramNaamSite = pgTable(
  "ram_naam_site",
  {
    id: integer("id").primaryKey(),
    pages: bigint("pages", { mode: "number" }).notNull().default(0),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [check("ram_naam_site_single", sql`${t.id} = 1`), check("ram_naam_site_pages", sql`${t.pages} >= 0`)],
);

/**
 * Spent proof-of-work challenges (owner decision 2026-12-22: own PoW, no third party). The id is
 * the challenge's HMAC tag: UNIQUE makes each challenge count once (no replay). Purged after a day.
 */
export const ramNaamSpent = pgTable(
  "ram_naam_spent",
  {
    id: text("id").primaryKey(),
    spentAt: ts("spent_at").notNull().defaultNow(),
  },
  (t) => [index("ram_naam_spent_at_idx").on(t.spentAt), check("ram_naam_spent_id", sql`${t.id} ~ '^[A-Za-z0-9_-]{43}$'`)],
);

/* ---------- Phase I: engagement (batch 2) — event registration + waitlist ---------- */

/**
 * A free programme devotees sign up for (PRD UTSAV-13): bhandara volunteers, akhand path
 * participants. Staff enter every fact (no defaults). `confirmed` and `waitlisted` are counters
 * changed only by server/events/events.ts under a row lock; the checks below are the last line
 * of defence against overbooking.
 */
export const events = pgTable(
  "events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull(),
    kind: text("kind").notNull(),
    titleHi: text("title_hi").notNull(),
    titleEn: text("title_en").notNull(),
    descriptionHi: text("description_hi").notNull(),
    descriptionEn: text("description_en").notNull(),
    placeHi: text("place_hi"),
    placeEn: text("place_en"),
    utsavSlug: text("utsav_slug"),
    startsAt: ts("starts_at").notNull(),
    endsAt: ts("ends_at"),
    closesAt: ts("closes_at").notNull(),
    capacity: integer("capacity").notNull(),
    waitlistMax: integer("waitlist_max").notNull().default(0),
    confirmed: integer("confirmed").notNull().default(0),
    waitlisted: integer("waitlisted").notNull().default(0),
    /** draft (staff only) → open (public) → cancelled (final). */
    status: text("status").notNull().default("draft"),
    cancelReason: text("cancel_reason"),
    createdBy: uuid("created_by").references(() => staffUsers.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("events_slug_uq").on(t.slug),
    index("events_starts_idx").on(t.startsAt),
    check("events_slug", sql`${t.slug} ~ '^[a-z0-9-]{3,60}$'`),
    check("events_kind", sql`${t.kind} in ('volunteer', 'participant')`),
    check("events_status", sql`${t.status} in ('draft', 'open', 'cancelled')`),
    check("events_capacity", sql`${t.capacity} between 1 and 5000`),
    check("events_waitlist_max", sql`${t.waitlistMax} between 0 and 5000`),
    check("events_confirmed", sql`${t.confirmed} between 0 and ${t.capacity}`),
    check("events_waitlisted", sql`${t.waitlisted} between 0 and ${t.waitlistMax}`),
    check("events_times", sql`${t.closesAt} <= ${t.startsAt} and (${t.endsAt} is null or ${t.endsAt} >= ${t.startsAt})`),
  ],
);

/**
 * One devotee's sign-up. Queue order = (created_at, id). One active (confirmed or waitlisted)
 * sign-up per devotee per event. Deleted 90 days after the event (retention) or on erasure.
 */
export const eventRegistrations = pgTable(
  "event_registrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    eventId: uuid("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "restrict" }),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    status: text("status").notNull(),
    createdAt: createdAt(),
    confirmedAt: ts("confirmed_at"),
    cancelledAt: ts("cancelled_at"),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("event_registrations_active_uq").on(t.eventId, t.devoteeId).where(sql`${t.status} in ('confirmed', 'waitlisted')`),
    index("event_registrations_queue_idx").on(t.eventId, t.status, t.createdAt),
    index("event_registrations_devotee_idx").on(t.devoteeId),
    check("event_registrations_status", sql`${t.status} in ('confirmed', 'waitlisted', 'cancelled', 'event_cancelled')`),
    check("event_registrations_name", sql`char_length(${t.name}) between 1 and 60`),
    check("event_registrations_confirmed_at", sql`(${t.status} <> 'confirmed') or ${t.confirmedAt} is not null`),
  ],
);

/* ---------- Phase I: engagement (batch 3) — Form 10BD filings, Form 10BE certificates ---------- */

/** Raw bytes (Postgres bytea). postgres-js gives a Buffer, PGlite a Uint8Array: both become Uint8Array. */
const bytea = customType<{ data: Uint8Array; driverData: Uint8Array }>({
  dataType: () => "bytea",
  toDriver: (value) => Buffer.from(value),
  fromDriver: (value) => new Uint8Array(value),
});

/**
 * The trust's Form 10BD filing for a financial year, as staff record it from the income-tax
 * portal (ARN + date). A revised filing is a new row with the next revision. Append-only (trigger).
 */
export const tenbdFilings = pgTable(
  "tenbd_filings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fy: text("fy")
      .notNull()
      .references(() => receiptSeries.fy, { onDelete: "restrict" }),
    revision: integer("revision").notNull(),
    arn: text("arn").notNull(),
    filedOn: date("filed_on", { mode: "string" }).notNull(),
    actorId: uuid("actor_id").references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("tenbd_filings_fy_revision_uq").on(t.fy, t.revision),
    check("tenbd_filings_revision", sql`${t.revision} >= 0`),
    check("tenbd_filings_arn", sql`${t.arn} ~ '^[A-Za-z0-9/-]{5,40}$'`),
  ],
);

/**
 * A donor's Form 10BE as generated on the income-tax portal, attached by accounts staff to the
 * devotee whose 80G receipts it covers (one per PAN per year; a newer upload replaces it for the
 * donor). Never updated (trigger); deleted only on erasure (the portal keeps the original).
 */
export const tenbeCertificates = pgTable(
  "tenbe_certificates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    fy: text("fy")
      .notNull()
      .references(() => receiptSeries.fy, { onDelete: "restrict" }),
    filingId: uuid("filing_id")
      .notNull()
      .references(() => tenbdFilings.id, { onDelete: "restrict" }),
    devoteeId: uuid("devotee_id")
      .notNull()
      .references(() => devotees.id, { onDelete: "cascade" }),
    panLast4: text("pan_last4").notNull(),
    pdf: bytea("pdf").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sha256: text("sha256").notNull(),
    uploadedBy: uuid("uploaded_by").references(() => staffUsers.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
  },
  (t) => [
    index("tenbe_certificates_devotee_idx").on(t.devoteeId, t.fy, t.panLast4, t.createdAt),
    index("tenbe_certificates_fy_idx").on(t.fy),
    check("tenbe_certificates_size", sql`${t.sizeBytes} between 1 and 1048576 and octet_length(${t.pdf}) = ${t.sizeBytes}`),
    check("tenbe_certificates_pan", sql`${t.panLast4} ~ '^[0-9]{3}[A-Z]$'`),
    check("tenbe_certificates_sha", sql`${t.sha256} ~ '^[0-9a-f]{64}$'`),
  ],
);
