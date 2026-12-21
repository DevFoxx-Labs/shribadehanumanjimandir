/**
 * "My data" summary PDF (Plan H2, DPDP s.11): what we hold, what for, and who it went to, in
 * Hindi and English. Built from exportData() only; the PAN appears masked, as there. Pages are
 * added as the text runs on. The JSON download has every field; this is the readable version.
 */
import { MARGIN, PAGE, paintPdf, wrap, type Layout } from "../daan/receipt-pdf.ts";
import type { Shaper } from "../daan/shaper.ts";
import { formatPaise } from "../../lib/money.ts";
import type { exportData } from "./rights.ts";
import { sharedWith } from "./rights.ts";

type Data = Awaited<ReturnType<typeof exportData>>;
const BOTTOM = PAGE.h - MARGIN;
const ist = (d: Date | string | null | undefined) => (d ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" }).format(new Date(d)) : "—");

export function layoutSummary(x: Data, templeName: string, measure: Shaper["width"]): Layout {
  const layout: Layout = { runs: [], rules: [] };
  const width = PAGE.w - 2 * MARGIN;
  let page = 0;
  let y = MARGIN + 10;
  const room = (h: number) => {
    if (y + h > BOTTOM) {
      page++;
      y = MARGIN + 10;
    }
  };
  const text = (t: string, size = 10.5, opts: { bold?: boolean; color?: "ink" | "maroon" | "muted"; indent?: number; gap?: number } = {}) => {
    for (const line of wrap(t, size, width - (opts.indent ?? 0), measure)) {
      room(size * 1.5);
      layout.runs.push({ text: line, x: MARGIN + (opts.indent ?? 0), y, size, bold: opts.bold ?? false, color: opts.color ?? "ink", page });
      y += size * 1.5;
    }
    y += opts.gap ?? 0;
  };
  const section = (hi: string, en: string) => {
    room(40);
    y += 8;
    layout.rules.push({ x1: MARGIN, x2: PAGE.w - MARGIN, y: y - 6, page });
    text(`${hi} · ${en}`, 13, { bold: true, color: "maroon", gap: 2 });
  };
  const item = (t: string) => text(`• ${t}`, 10, { indent: 8 });

  text(templeName, 17, { bold: true, color: "maroon" });
  text("मेरा डेटा: सारांश · My data: summary", 13, { bold: true, gap: 2 });
  text(`बनाया गया · Generated: ${ist(x.generatedAt)}`, 9.5, { color: "muted", gap: 6 });

  section("खाता", "Account");
  item(`मोबाइल · Mobile: ${x.account.phone ?? "—"}`);
  item(`ईमेल · Email: ${x.account.email ?? "—"}`);
  item(`नाम · Name: ${x.account.name ?? "—"}`);
  item(`खाता बना · Created: ${ist(x.account.createdAt)}`);
  text("उद्देश्य: साइन-इन और आपकी सेवा/ऑर्डर के बारे में संपर्क। · Purpose: sign-in and contacting you about your service or order.", 9.5, { color: "muted", indent: 8 });

  section("पूजा बुकिंग", "Puja bookings");
  if (!x.pujaBookings.length) item("—");
  for (const b of x.pujaBookings.slice(0, 40)) item(`${b.code} · ${b.date} · ${b.status} · ${formatPaise(Number(b.amountPaise), "en")}${b.sankalp ? " · sankalp names held" : ""}`);

  section("दान", "Donations");
  if (!x.donations.length) item("—");
  for (const d of x.donations.slice(0, 40)) item(`${d.receiptNo} · ${d.purpose} · ${formatPaise(Number(d.amountPaise), "en")} · ${ist(d.createdAt)}${d.pan ? ` · PAN ${d.pan}` : ""}`);
  text("दान रसीदें आयकर कानून के अनुसार रखी जाती हैं। · Receipts are kept as the Income-tax law requires.", 9.5, { color: "muted", indent: 8 });

  section("प्रसाद", "Prasad");
  if (!x.prasadOrders.length) item("—");
  for (const o of x.prasadOrders.slice(0, 40)) item(`${o.code} · ${o.item} × ${o.qty} · ${o.mode} · ${o.status} · ${ist(o.createdAt)}`);
  for (const b of x.prasadBills.slice(0, 40)) item(`${b.invoiceNo} · ${formatPaise(Number(b.totalPaise), "en")}`);
  text("बिल GST कानून के अनुसार रखे जाते हैं। · Bills are kept as GST law requires.", 9.5, { color: "muted", indent: 8 });

  section("रिमाइंडर और सूचनाएँ", "Reminders and notifications");
  item(`आरती · Aartis: ${x.aartiReminders?.aartis.join(", ") || "—"}`);
  item(`पुश ब्राउज़र · Push browsers: ${x.pushDevices.length ? x.pushDevices.map((p) => p.service).join(", ") : "—"}`);

  section("पाठ संकल्प और राम नाम", "Path sankalps and Ram naam");
  if (!x.pathSankalps.length) item("—");
  for (const p of x.pathSankalps.slice(0, 40)) item(`${p.path} · ${p.count}/${p.goal}${p.completedAt ? ` · पूर्ण · done ${ist(p.completedAt)}` : ""}`);
  item(`राम नाम · Ram naam: ${x.ramNaam ? `${x.ramNaam.naam} (${x.ramNaam.pages} × 108)` : "—"}`);

  section("सेवा व आयोजन पंजीकरण", "Event sign-ups");
  if (!x.eventSignUps.length) item("—");
  for (const e of x.eventSignUps.slice(0, 40)) item(`${e.event} · ${ist(e.startsAt)} · ${e.name} · ${e.status}`);
  section("फ़ॉर्म 10BE", "Form 10BE certificates");
  if (!x.form10BE.length) item("—");
  for (const c of x.form10BE.slice(0, 40)) item(`FY ${c.fy} · PAN ${c.pan} · ${ist(c.attachedAt)}`);

  section("सहमतियाँ", "Consents");
  for (const c of x.consents.slice(-60)) item(`${ist(c.at)} · ${c.purpose} · ${c.status} · ${c.noticeVersion}`);

  section("किसे दिया जाता है", "Who it is shared with");
  for (const v of Object.values(sharedWith)) item(v);

  section("आपके अधिकार", "Your rights");
  text("सुधार, मिटाना, सहमति वापस लेना, नामांकन और शिकायत: अपने खाते के \"मेरा डेटा\" पेज से या शिकायत अधिकारी को लिखकर। संतुष्ट न हों तो भारत के डेटा संरक्षण बोर्ड से शिकायत कर सकते हैं।", 10);
  text("Correction, erasure, withdrawing consent, nomination and complaints: from \"My data\" in your account or by writing to the Grievance Officer. If not satisfied, you may complain to the Data Protection Board of India.", 10);
  text(`पूरी जानकारी JSON फ़ाइल में। · Every field is in the JSON file.`, 9.5, { color: "muted" });
  return layout;
}

export async function renderSummaryPdf(x: Data, templeName: string, fonts: { regular: Shaper; bold: Shaper }): Promise<Uint8Array> {
  const at = new Date(x.generatedAt);
  return paintPdf(layoutSummary(x, templeName, fonts.regular.width), fonts, { title: "My data summary", created: at, modified: at });
}
