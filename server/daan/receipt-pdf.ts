/**
 * Donation receipt PDF (Plan F3, PRD DAAN-12). Two steps:
 *  1. `layoutReceipt` (pure): what goes where, as a list of text runs. The golden-file test
 *     checks this list, so a layout change is always a reviewed change.
 *  2. `renderReceiptPdf`: paints the runs with HarfBuzz-shaped outlines into an A4 PDF.
 * The PDF is made on request from the stored receipt row (append-only), never stored itself.
 * The donor's PAN is printed masked; the full PAN exists only in the 10BD export for accounts.
 * 80G text appears only on a receipt that was issued as 80G (trust switch + URN + donor's ask).
 */
import { PDFDocument, rgb } from "pdf-lib";
import { formatPaise } from "../../lib/money.ts";
import type { TrustSnapshot } from "./purposes.ts";
import { amountInWords, maskPan } from "./rules.ts";
import type { Shaper } from "./shaper.ts";

export type ReceiptData = {
  receiptNo: string;
  createdAt: Date;
  purposeHi: string;
  purposeEn: string;
  amountPaise: number;
  donorName: string | null;
  anonymous: boolean;
  dedication: string | null;
  is80G: boolean;
  panLast4: string | null;
  address: unknown;
  trust: TrustSnapshot;
  method: string | null;
  gatewayPaymentId: string;
  cancelledAt: Date | null;
  cancelReason: string | null;
};

/** `page` (0-based, default 0) lets a longer document (the Phase H data summary) use more pages. */
export type Run = { text: string; x: number; y: number; size: number; bold: boolean; color: "ink" | "maroon" | "muted" | "red"; page?: number };
export type Rule = { x1: number; x2: number; y: number; page?: number };
export type Layout = { runs: Run[]; rules: Rule[] };

export const PAGE = { w: 595.28, h: 841.89 };
export const MARGIN = 50;
const LABEL_W = 165;

export function istDate(d: Date, locale: "hi-IN" | "en-IN"): string {
  return new Intl.DateTimeFormat(locale, { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" }).format(d);
}

function addressText(a: unknown): string {
  if (!a || typeof a !== "object") return "";
  const x = a as Record<string, unknown>;
  return [x.name, x.line1, x.line2, x.city, x.state, x.pincode].filter((v) => typeof v === "string" && v.trim()).join(", ");
}

/** Greedy word wrap with real shaped widths. */
export function wrap(text: string, size: number, maxWidth: number, measure: Shaper["width"]): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && measure(next, size) > maxWidth) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines;
}

export function layoutReceipt(r: ReceiptData, measure: Shaper["width"]): Layout {
  const runs: Run[] = [];
  const rules: Rule[] = [];
  const width = PAGE.w - 2 * MARGIN;
  let y = MARGIN + 18;
  const put = (text: string, size: number, opts: Partial<Pick<Run, "bold" | "color" | "x">> & { maxWidth?: number; gap?: number } = {}) => {
    const x = opts.x ?? MARGIN;
    for (const line of wrap(text, size, opts.maxWidth ?? width - (x - MARGIN), measure)) {
      runs.push({ text: line, x, y, size, bold: opts.bold ?? false, color: opts.color ?? "ink" });
      y += size * 1.45;
    }
    y += opts.gap ?? 0;
  };
  const row = (label: string, value: string, bold = false) => {
    const top = y;
    runs.push({ text: label, x: MARGIN, y, size: 10.5, bold: false, color: "muted" });
    put(value, 11.5, { x: MARGIN + LABEL_W, bold, maxWidth: width - LABEL_W });
    y = Math.max(y, top + 10.5 * 1.45) + 4;
  };

  const t = r.trust;
  put(t.legalName, 18, { bold: true, color: "maroon" });
  put(`${t.templeHi} · ${t.templeEn}`, 11.5);
  put(t.address, 10, { color: "muted" });
  put(`पंजीकरण सं. · Reg. No.: ${t.registrationNo}    ·    PAN: ${t.pan}`, 10, { color: "muted", gap: 6 });
  rules.push({ x1: MARGIN, x2: PAGE.w - MARGIN, y });
  y += 22;

  put("दान रसीद · Donation Receipt", 16, { bold: true, color: "maroon", gap: 4 });
  if (r.cancelledAt) {
    put(`रद्द · CANCELLED — ${istDate(r.cancelledAt, "en-IN")}${r.cancelReason ? ` · ${r.cancelReason}` : ""}`, 12, { bold: true, color: "red", gap: 4 });
  }
  y += 6;

  row("रसीद सं. · Receipt No.", r.receiptNo, true);
  row("दिनांक · Date", `${istDate(r.createdAt, "hi-IN")} · ${istDate(r.createdAt, "en-IN")}`);
  row("दाता · Donor", r.anonymous ? "गुप्त दान · Anonymous" : (r.donorName ?? ""));
  if (r.dedication) row("के नाम से · In the name of", r.dedication);
  row("उद्देश्य · Purpose", `${r.purposeHi} · ${r.purposeEn}`);
  row("राशि · Amount", formatPaise(r.amountPaise, "en"), true);
  row("शब्दों में · In words", amountInWords(r.amountPaise));
  row("भुगतान · Payment", `Online${r.method ? ` (${r.method})` : ""} · ${r.gatewayPaymentId}`);

  if (r.is80G && t.urn80G) {
    row("दाता का PAN · Donor PAN", maskPan(r.panLast4) ?? "");
    row("पता · Address", addressText(r.address));
    y += 6;
    rules.push({ x1: MARGIN, x2: PAGE.w - MARGIN, y });
    y += 18;
    put(`यह दान आयकर अधिनियम, 1961 की धारा 80G के अंतर्गत है। ट्रस्ट का URN: ${t.urn80G}${t.urn80GDate ? `, दिनांक ${t.urn80GDate}` : ""}।`, 10.5);
    put(`This donation is made under section 80G of the Income-tax Act, 1961. Trust URN: ${t.urn80G}${t.urn80GDate ? ` dated ${t.urn80GDate}` : ""}.`, 10.5, { gap: 4 });
  }

  y += 14;
  rules.push({ x1: MARGIN, x2: PAGE.w - MARGIN, y });
  y += 18;
  put("विदेशी स्रोत से योगदान स्वीकार नहीं किया जाता। · Contributions from foreign sources are not accepted.", 9.5, { color: "muted" });
  put("यह कंप्यूटर से बनी रसीद है। · This is a computer-generated receipt.", 9.5, { color: "muted" });
  return { runs, rules };
}

const colors = { ink: rgb(0.17, 0.12, 0.1), maroon: rgb(0.45, 0.09, 0.09), muted: rgb(0.42, 0.36, 0.32), red: rgb(0.75, 0.1, 0.1) };

/** A deterministic PDF (fixed dates and producer) for one receipt. */
export async function renderReceiptPdf(r: ReceiptData, fonts: { regular: Shaper; bold: Shaper }): Promise<Uint8Array> {
  return paintPdf(layoutReceipt(r, fonts.regular.width), fonts, { title: r.receiptNo, created: r.createdAt, modified: r.cancelledAt ?? r.createdAt });
}

/** Paints a layout on one A4 page: shaped glyph outlines, fixed metadata, so the bytes repeat. */
export async function paintPdf(layout: Layout, fonts: { regular: Shaper; bold: Shaper }, meta: { title: string; created: Date; modified: Date }): Promise<Uint8Array> {
  const doc = await PDFDocument.create({ updateMetadata: false });
  doc.setTitle(meta.title);
  doc.setProducer("Temple portal");
  doc.setCreator("Temple portal");
  doc.setCreationDate(meta.created);
  doc.setModificationDate(meta.modified);
  const count = 1 + Math.max(0, ...layout.runs.map((r) => r.page ?? 0), ...layout.rules.map((r) => r.page ?? 0));
  const pages = Array.from({ length: count }, () => doc.addPage([PAGE.w, PAGE.h]));
  for (const run of layout.runs) {
    const d = (run.bold ? fonts.bold : fonts.regular).path(run.text, run.size);
    if (d) pages[run.page ?? 0].drawSvgPath(d, { x: run.x, y: PAGE.h - run.y, color: colors[run.color] });
  }
  for (const rule of layout.rules) {
    pages[rule.page ?? 0].drawLine({ start: { x: rule.x1, y: PAGE.h - rule.y }, end: { x: rule.x2, y: PAGE.h - rule.y }, thickness: 0.6, color: colors.muted });
  }
  return doc.save({ useObjectStreams: false });
}
