/**
 * Donation transparency page (Plan I batch 3; owner decision: income by fund only). Page copy
 * only: every figure is computed from issued receipts (server/daan/transparency.ts).
 */
import type { Localized } from "@/lib/i18n";

const L = (hi: string, en: string): Localized<string> => ({ hi, en });

export const paardarshitaText = {
  meta: {
    title: L("दान का हिसाब", "Donation Figures"),
    description: L(
      "इस पोर्टल से मिले ऑनलाइन दान का कोषवार और मासिक योग, जारी रसीदों से। किसी दानदाता का नाम या अकेला दान नहीं दिखाया जाता।",
      "Online donations received through this portal, by fund and by month, from issued receipts. No donor names or single gifts are shown.",
    ),
  },
  lead: L(
    "आपका दान किस कोष में और कब आया: जारी रसीदों से अपने-आप बना हिसाब। किसी का नाम नहीं, कोई अकेला दान नहीं।",
    "Where and when your gifts arrived: figures built automatically from issued receipts. No names, no single gifts.",
  ),
  year: L("वित्त वर्ष {fy}", "Financial year {fy}"),
  toDate: L("(अब तक)", "(to date)"),
  total: L("कुल ऑनलाइन दान", "Total online donations"),
  receipts: L("{n} रसीदें", "{n} receipts"),
  byFund: L("कोषवार", "By fund"),
  other: L("अन्य कोष ({n})", "Other funds ({n})"),
  leftOut: L(
    "{n} छोटे कोष (5 से कम दान) इन आँकड़ों में शामिल नहीं हैं, ताकि किसी का दान पहचाना न जा सके।",
    "{n} smaller funds (fewer than 5 gifts) are left out of these figures so that no one's gift can be told apart.",
  ),
  byMonth: L("माहवार", "By month"),
  notEnough: L("इस वर्ष के आँकड़े दिखाने के लिए अभी पर्याप्त दान नहीं हैं।", "There are not yet enough gifts this year to show figures."),
  unavailable: L("आँकड़े अभी उपलब्ध नहीं हैं। कृपया बाद में देखें।", "The figures are not available right now. Please look again later."),
  updated: L("अद्यतन: {at}", "Updated: {at}"),
  notesTitle: L("ये आँकड़े क्या हैं", "What these figures are"),
  notes: [
    L("केवल इस पोर्टल से मिला ऑनलाइन दान, जारी रसीदों से। रद्द या वापस हुई रसीदें शामिल नहीं हैं।", "Only online donations made through this portal, taken from issued receipts. Cancelled or refunded receipts are not counted."),
    L("मंदिर में नकद या काउंटर पर मिला दान, और ख़र्च, यहाँ नहीं दिखाए गए हैं।", "Cash or counter donations at the temple, and spending, are not shown here."),
    L("ये लेखा-परीक्षित (audited) खाते नहीं हैं; ट्रस्ट के आधिकारिक खाते अलग से बनते हैं।", "These are not audited accounts; the trust's official accounts are prepared separately."),
    L("5 से कम दान वाले कोष और महीने अलग से नहीं दिखाए जाते: वे जोड़कर दिखाए जाते हैं या छोड़ दिए जाते हैं।", "Funds and months with fewer than 5 gifts are never shown on their own: they are combined, or left out."),
  ],
  give: L("दान करें", "Donate"),
};
