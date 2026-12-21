/**
 * The one site config (PRD v2 GLB-13; Plan A2): brand, public origin, SEO defaults, contact,
 * trust and grievance facts, and the module switches. Rename the portal here only.
 * The site carries the temple's own name (home design, 2026-12-20); "Ramdoot" was the kit's placeholder.
 *
 * Facts come from server-only env vars (never prefix them with NEXT_PUBLIC_). Until the owner
 * supplies one, a visible "[… — पुष्टि बाकी]" placeholder renders, so nothing is invented.
 * The rules live in pure functions over an env object so tests can check them (tests/site.test.mjs).
 */
import type { Localized } from "@/lib/i18n";

type Env = Record<string, string | undefined>;

function read(env: Env, key: string): string | null {
  const value = env[key]?.trim();
  return value ? value : null;
}

/** Feature flags fail closed: on only when the variable is exactly "true". */
function readFlag(env: Env, key: string): boolean {
  return env[key]?.trim() === "true";
}

export type Fact = Localized<string> & { isPlaceholder: boolean };

function readFact(env: Env, key: string, hi: string, en: string): Fact {
  const value = read(env, key);
  return value
    ? { hi: value, en: value, isPlaceholder: false }
    : { hi: `[${hi} — पुष्टि बाकी]`, en: `[${en} — to be confirmed]`, isPlaceholder: true };
}

/**
 * Official (authorised in writing by the temple trust) or independent devotee guide (PRD §8 G1.1).
 * Anything but exactly "official" is independent: the safe default.
 */
export function readStatus(env: Env): "official" | "independent" {
  return read(env, "RAMDOOT_STATUS") === "official" ? "official" : "independent";
}

/**
 * Module switches: the one place that decides whether a module exists (PRD GLB-10/13).
 * A money module needs official mode, its own flag and the registered trust's legal name.
 * Prasad also needs an FSSAI number (PRD §8 G1.5). Independent mode forces every one off.
 */
export function readFeatures(env: Env) {
  const official = readStatus(env) === "official";
  const trustNamed = read(env, "RAMDOOT_TRUST_NAME") !== null;
  const money = (key: string) => official && trustNamed && readFlag(env, key);
  // A receipt must carry the trust's registration number and PAN (PRD DAAN-12): without them, no donations.
  const donations = money("FEATURE_DONATIONS") && read(env, "RAMDOOT_TRUST_REG_NO") !== null && read(env, "RAMDOOT_TRUST_PAN") !== null;
  const sevaBooking = money("FEATURE_SEVA_BOOKING");
  // Prasad also needs the CA's GST decision (PRD §8 G1.6): which document the sale gets (readGst).
  const prasadShop = money("FEATURE_PRASAD_SHOP") && read(env, "RAMDOOT_FSSAI_NO") !== null && readGst(env) !== null;
  return {
    donations,
    sevaBooking,
    prasadShop,
    /** Basket, checkout and devotee sign-in (Plan D): exist only while a money module is on. */
    checkout: donations || sevaBooking || prasadShop,
    liveDarshan: official && readFlag(env, "FEATURE_LIVE_DARSHAN"),
    /** Aarti reminders (Plan H4): opt-in, signed-in devotees only; see remindersReady(). */
    aartiReminders: official && readFlag(env, "FEATURE_AARTI_REMINDERS"),
    /**
     * Ram naam lekhan (Plan I, PRD RAM-02): counts pages in the database with a proof-of-work key
     * derived from AUTH_ENCRYPTION_KEY, so it needs official mode, the flag, a database and that key (fail closed).
     */
    ramNaam: official && readFlag(env, "FEATURE_RAM_NAAM") && read(env, "DATABASE_URL") !== null && authKeyValid(env),
    /**
     * Event registration + waitlist (Plan I batch 2, PRD UTSAV-13): free, but it needs devotee
     * sign-in, which exists only with checkout (a money module); the pages also need commerceReady.
     */
    events: official && readFlag(env, "FEATURE_EVENTS") && (donations || sevaBooking || prasadShop),
    /**
     * Public donation transparency (Plan I batch 3): income by fund and month from issued
     * receipts. Only while donations are on (official + flag + trust facts) and its own flag is set.
     */
    transparency: donations && readFlag(env, "FEATURE_TRANSPARENCY"),
    /** Staff admin (/admin, Plan C): kill switch. Also needs DATABASE_URL + AUTH_ENCRYPTION_KEY. */
    admin: readFlag(env, "FEATURE_ADMIN"),
  };
}

export const GSTIN_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

/**
 * The prasad sale document, as the CA decided (owner decision 2026-12-20, PRD G1.6):
 * RAMDOOT_GST_MODE = "bill_of_supply" or "tax_invoice". A tax invoice also needs the trust's
 * GSTIN and its registered state (RAMDOOT_GST_STATE, e.g. "Uttar Pradesh"). Anything else = null,
 * and the prasad shop stays off. Never guessed.
 */
export function readGst(env: Env): { mode: "bill_of_supply" | "tax_invoice"; gstin: string | null; state: string | null } | null {
  const mode = read(env, "RAMDOOT_GST_MODE");
  const gstinRaw = read(env, "RAMDOOT_GSTIN");
  const gstin = gstinRaw && GSTIN_RE.test(gstinRaw) ? gstinRaw : null;
  const state = read(env, "RAMDOOT_GST_STATE");
  if (mode === "bill_of_supply") return { mode, gstin, state };
  if (mode === "tax_invoice" && gstin && state) return { mode, gstin, state };
  return null;
}

/** Razorpay key id format (also checked in lib/server/razorpay.ts). */
export const RAZORPAY_KEY_ID_RE = /^rzp_(test|live)_[A-Za-z0-9]{8,32}$/;

/**
 * Basket, checkout and devotee sign-in can run (Plan D): a money module is on AND every secret
 * they need is present. Used by proxy.ts (a real 404 before anything renders) and by the server
 * gate (lib/server/commerce.ts). Without MSG91 keys only a development server may run (its codes
 * go to the terminal); production fails closed.
 */
export function commerceReady(env: Env): boolean {
  if (!readFeatures(env).checkout) return false;
  if (!read(env, "DATABASE_URL")) return false;
  const key = read(env, "AUTH_ENCRYPTION_KEY");
  if (!key || Buffer.from(key, "base64").length !== 32) return false;
  if (!RAZORPAY_KEY_ID_RE.test(read(env, "RAZORPAY_KEY_ID") ?? "") || !read(env, "RAZORPAY_KEY_SECRET") || !read(env, "RAZORPAY_WEBHOOK_SECRET")) return false;
  const sms = Boolean(read(env, "MSG91_AUTH_KEY") && read(env, "MSG91_OTP_TEMPLATE_ID"));
  return sms || env.NODE_ENV !== "production";
}

function authKeyValid(env: Env): boolean {
  const key = read(env, "AUTH_ENCRYPTION_KEY");
  return Boolean(key) && Buffer.from(key as string, "base64").length === 32;
}

/** VAPID keys for web push (owner decision 2026-12-20: web-push package). Server-only env names. */
export function readVapid(env: Env): { publicKey: string; privateKey: string; subject: string } | null {
  const publicKey = read(env, "VAPID_PUBLIC_KEY") ?? "";
  const privateKey = read(env, "VAPID_PRIVATE_KEY") ?? "";
  const subject = read(env, "VAPID_SUBJECT") ?? "";
  if (!/^[A-Za-z0-9_-]{87}$/.test(publicKey) || !/^[A-Za-z0-9_-]{43}$/.test(privateKey) || !/^(mailto:[^\s@]+@[^\s@]+|https:\/\/\S+)$/.test(subject)) return null;
  return { publicKey, privateKey, subject };
}

/** Which reminder channels can actually send: push needs VAPID keys, email needs Resend. */
export function reminderChannels(env: Env): { push: boolean; email: boolean } {
  const resend = /^re_[A-Za-z0-9_]{8,}$/.test(read(env, "RESEND_API_KEY") ?? "") && read(env, "RESEND_FROM") !== null;
  return { push: readVapid(env) !== null, email: resend };
}

/**
 * Aarti reminders exist only with devotee accounts (commerceReady), their own flag and at least
 * one channel that can send. Fail closed everywhere: proxy, page, actions and the cron job.
 */
export function remindersReady(env: Env): boolean {
  if (!readFeatures(env).aartiReminders || !commerceReady(env)) return false;
  const c = reminderChannels(env);
  return c.push || c.email;
}

/**
 * Public origin. Fails closed: a production build without SITE_URL would publish localhost
 * canonicals, sitemap and OG URLs, so it throws instead. Dev falls back to localhost.
 */
export function readSiteUrl(env: Env): string {
  const value = env.SITE_URL?.trim().replace(/\/+$/, "");
  if (value) return value;
  if (env.NODE_ENV === "production") {
    throw new Error("SITE_URL is not set. Set it to the public origin (e.g. https://example.org) before building.");
  }
  return "http://localhost:3000";
}

const env = process.env;
const status = readStatus(env);

export const brand = {
  name: { hi: "श्री बड़े हनुमान जी मंदिर", en: "Shri Bade Hanuman Ji Mandir" },
  /** Home-screen / compact name. */
  shortName: { hi: "बड़े हनुमान जी", en: "Bade Hanuman Ji" },
  /** Second line of the lockup and the hero sub-title. */
  tagline: { hi: "(लेटे हनुमान मंदिर), प्रयागराज", en: "(Lete Hanuman Mandir), Prayagraj" },
  shortTagline: { hi: "प्रयागराज", en: "Prayagraj" },
  /** Default <title> (≤ 60 chars) and description (≤ 155 chars) per language. */
  seo: {
    title: { hi: "श्री बड़े हनुमान जी मंदिर — दर्शन समय, पूजा, दान व प्रसाद", en: "Shri Bade Hanuman Ji Mandir — Darshan, Puja, Daan & Prasad" },
    description: {
      hi: "श्री बड़े हनुमान जी मंदिर का पोर्टल: आज का दर्शन व आरती समय, मंदिर का इतिहास, उत्सव, पूजा बुकिंग, दान व प्रसाद — एक ही जगह।",
      en: "The Shri Bade Hanuman Ji Mandir portal: today's darshan and aarti times, temple history, festivals, puja booking, donations and prasad in one place.",
    },
  },
  /** Shown on every page hero (PAR-01) and in the footer (PAR-02). */
  invocation: { hi: "॥ श्री हनुमते नमः ॥", en: "॥ Shri Hanumate Namah ॥" },
  closing: { hi: "॥ जय श्री राम · जय बजरंगबली ॥", en: "॥ Jai Shri Ram · Jai Bajrangbali ॥" },
  /** null → the circular flag (dhwaja) mark is drawn in CSS; set a path once the final logo exists. */
  logo: null as string | null,
  copyrightYear: 2026,
  /** Last meaningful change to the public pages (sitemap lastmod). */
  contentUpdated: "2026-12-20",
  url: readSiteUrl(env),
  status,
  disclaimer:
    status === "official"
      ? {
          hi: "यह मंदिर ट्रस्ट द्वारा अधिकृत आधिकारिक वेबसाइट है।",
          en: "This is the official website, authorised by the temple trust.",
        }
      : {
          hi: "यह एक स्वतंत्र भक्त मार्गदर्शिका है। मंदिर से संबंधित आधिकारिक सूचना हेतु मंदिर प्रशासन से संपर्क करें।",
          en: "This is an independent devotee guide. For official temple information, please contact the temple administration.",
        },

  contact: {
    address: readFact(env, "RAMDOOT_ADDRESS", "मंदिर का पता", "Temple address"),
    location: readFact(env, "RAMDOOT_LOCATION_LABEL", "स्थान", "Location"),
    email: readFact(env, "RAMDOOT_EMAIL", "ईमेल", "Email"),
    phone: readFact(env, "RAMDOOT_PHONE", "फ़ोन", "Phone"),
    /** WhatsApp channel invite link (https://whatsapp.com/channel/…). null → buttons render disabled. */
    whatsappChannel: read(env, "RAMDOOT_WHATSAPP_CHANNEL_URL"),
    /** Google Maps link (opened in a new tab; the map embed itself is click-to-load). */
    mapsUrl: read(env, "RAMDOOT_MAPS_URL"),
  },

  /** Registered trust that receives money (PRD §8 G1.2). */
  trust: {
    legalName: readFact(env, "RAMDOOT_TRUST_NAME", "ट्रस्ट / संस्था का पंजीकृत नाम", "Registered trust name"),
    registrationNo: readFact(env, "RAMDOOT_TRUST_REG_NO", "पंजीकरण सं.", "Registration no."),
    pan: readFact(env, "RAMDOOT_TRUST_PAN", "ट्रस्ट का PAN", "Trust PAN"),
    /**
     * 80G text and the donor PAN field appear only when the flag is on AND the trust's PAN and
     * 80G URN are set (fail closed: never claim 80G otherwise; PRD DAAN-11).
     */
    has80G: readFlag(env, "RAMDOOT_TRUST_HAS_80G") && read(env, "RAMDOOT_TRUST_PAN") !== null && read(env, "RAMDOOT_TRUST_80G_URN") !== null,
    /** Unique Registration Number under section 80G and its date, as printed on 80G receipts. */
    urn80G: read(env, "RAMDOOT_TRUST_80G_URN"),
    urn80GDate: read(env, "RAMDOOT_TRUST_80G_URN_DATE"),
    fssai: read(env, "RAMDOOT_FSSAI_NO"),
    /** Prasad sale document (bill of supply or tax invoice); null = not decided, prasad off. */
    gst: readGst(env),
  },

  /** Grievance Officer (DPDP Act 2023; Consumer Protection (E-Commerce) Rules 2020). */
  grievance: {
    name: readFact(env, "GRIEVANCE_OFFICER_NAME", "शिकायत अधिकारी का नाम", "Grievance Officer name"),
    email: readFact(env, "GRIEVANCE_OFFICER_EMAIL", "शिकायत अधिकारी का ईमेल", "Grievance Officer email"),
    /** Response times we commit to (owner to confirm, docs/owner-todo.md): acknowledge, then resolve. */
    ackHours: 48,
    resolveDays: 30,
  },

  /** Facts the legal pages need (Plan B7). `reviewed` hides the "draft, pending legal review" line. */
  legal: {
    hosting: readFact(env, "RAMDOOT_HOSTING_PROVIDER", "होस्टिंग प्रदाता और सर्वर का देश", "Hosting provider and server country"),
    logRetention: readFact(env, "RAMDOOT_LOG_RETENTION", "सर्वर लॉग रखने की अवधि", "Server log retention period"),
    mailRetention: readFact(env, "RAMDOOT_MAIL_RETENTION", "ईमेल पत्राचार रखने की अवधि", "Email correspondence retention period"),
    /** Phase C: where the staff database runs (provider + country). */
    database: readFact(env, "RAMDOOT_DATABASE_PROVIDER", "डेटाबेस प्रदाता और सर्वर का देश", "Database provider and server country"),
    reviewed: readFlag(env, "LEGAL_REVIEWED"),
  },

  features: readFeatures(env),

  timeZone: "Asia/Kolkata",
} as const;

/** /dev/* pages: on in `next dev`; in a production build only with ENABLE_DEV_PAGES=true (fail closed). */
export function devPagesEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || readFlag(env, "ENABLE_DEV_PAGES");
}
