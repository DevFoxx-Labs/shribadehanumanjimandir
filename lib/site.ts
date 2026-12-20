/**
 * Ramdoot brand — the single place to rename the portal (PRD header, BRAND_GUIDE §1).
 * "रामदूत / Ramdoot" is a PLACEHOLDER name. Business, contact and trust facts come from
 * server-only env vars; until the owner supplies them a visible "[… — पुष्टि बाकी]"
 * placeholder renders, so nothing is invented. Never prefix these with NEXT_PUBLIC_.
 *
 * The landing-kit pages still read config/site.ts; M2 merges the two.
 */
import type { Localized } from "@/lib/i18n";

function env(key: string): string | null {
  const value = process.env[key]?.trim();
  return value ? value : null;
}

/** Feature flags fail closed: on only when the variable is exactly "true". */
function flag(key: string): boolean {
  return process.env[key]?.trim() === "true";
}

function fact(key: string, hi: string, en: string): Localized<string> & { isPlaceholder: boolean } {
  const value = env(key);
  return value
    ? { hi: value, en: value, isPlaceholder: false }
    : { hi: `[${hi} — पुष्टि बाकी]`, en: `[${en} — to be confirmed]`, isPlaceholder: true };
}

/**
 * Official (authorised by the temple trust) or independent devotee guide — PRD §1.1.
 * Defaults to independent: the safe choice until written authorisation exists.
 */
const status: "official" | "independent" = env("RAMDOOT_STATUS") === "official" ? "official" : "independent";

export const brand = {
  name: { hi: "रामदूत", en: "Ramdoot" },
  /** Header tagline (BRAND_GUIDE §2 wordmark). */
  tagline: { hi: "श्री हनुमान व राम दरबार भक्ति पोर्टल", en: "Shri Hanuman ji & Ram Darbar devotional portal" },
  shortTagline: { hi: "भक्ति पोर्टल", en: "Devotional portal" },
  /** Shown on every page hero (PAR-01) and in the footer (PAR-02). */
  invocation: { hi: "॥ श्री हनुमते नमः ॥", en: "॥ Shri Hanumate Namah ॥" },
  closing: { hi: "॥ जय श्री राम · जय बजरंगबली ॥", en: "॥ Jai Shri Ram · Jai Bajrangbali ॥" },
  /** null → the circular flag (dhwaja) mark is drawn in CSS; set a path once the final logo exists. */
  logo: null as string | null,
  copyrightYear: 2026,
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
    address: fact("RAMDOOT_ADDRESS", "मंदिर का पता", "Temple address"),
    location: fact("RAMDOOT_LOCATION_LABEL", "स्थान", "Location"),
    email: fact("RAMDOOT_EMAIL", "ईमेल", "Email"),
    phone: fact("RAMDOOT_PHONE", "फ़ोन", "Phone"),
    /** WhatsApp channel invite link (https://whatsapp.com/channel/…). null → buttons render disabled. */
    whatsappChannel: env("RAMDOOT_WHATSAPP_CHANNEL_URL"),
    /** Google Maps link (opened in a new tab; the map embed itself is click-to-load). */
    mapsUrl: env("RAMDOOT_MAPS_URL"),
  },

  /** Registered trust that receives money (PRD §1.2). Required before DAAN/SEVA can be switched on. */
  trust: {
    legalName: fact("RAMDOOT_TRUST_NAME", "ट्रस्ट / संस्था का पंजीकृत नाम", "Registered trust name"),
    registrationNo: fact("RAMDOOT_TRUST_REG_NO", "पंजीकरण सं.", "Registration no."),
    /** Only show 80G text when this is set (never claim it otherwise). */
    has80G: flag("RAMDOOT_TRUST_HAS_80G"),
    fssai: env("RAMDOOT_FSSAI_NO"),
  },

  /** Money and booking modules stay off until PRD §1 conditions are met (fail closed). */
  features: {
    donations: flag("FEATURE_DONATIONS"),
    sevaBooking: flag("FEATURE_SEVA_BOOKING"),
    prasadShop: flag("FEATURE_PRASAD_SHOP"),
    liveDarshan: flag("FEATURE_LIVE_DARSHAN"),
  },

  timeZone: "Asia/Kolkata",
} as const;

/** /dev/* pages: on in `next dev`; in a production build only with ENABLE_DEV_PAGES=true (fail closed). */
export function devPagesEnabled(): boolean {
  return process.env.NODE_ENV !== "production" || flag("ENABLE_DEV_PAGES");
}
