/**
 * Prasad sale document PDF (Plan G4, PRD BASKET-03): a bill of supply or a tax invoice, as the
 * CA decided. Same two steps as the donation receipt: a pure layout (golden-file tested) and the
 * HarfBuzz painter. Made on request from the stored, append-only invoice row.
 * Prasad is a sale, not a donation: no donation or tax-exemption text is ever printed here.
 */
import { formatPaise } from "../../lib/money.ts";
import { amountInWords } from "../daan/rules.ts";
import { istDate, MARGIN, PAGE, paintPdf, wrap, type Layout, type Rule, type Run } from "../daan/receipt-pdf.ts";
import type { Shaper } from "../daan/shaper.ts";
import type { SupplierSnapshot } from "./catalog.ts";
import type { InvoiceLine } from "./orders.ts";

export type InvoiceData = {
  invoiceNo: string;
  kind: "bill_of_supply" | "tax_invoice";
  createdAt: Date;
  supplier: SupplierSnapshot;
  buyer: { name: string; address: string } | null;
  placeOfSupply: string | null;
  lines: InvoiceLine[];
  totalPaise: number;
  taxPaise: number;
};

const rs = (p: number) => formatPaise(p, "en");

export function layoutInvoice(inv: InvoiceData, measure: Shaper["width"]): Layout {
  const runs: Run[] = [];
  const rules: Rule[] = [];
  const width = PAGE.w - 2 * MARGIN;
  const tax = inv.kind === "tax_invoice";
  let y = MARGIN + 18;
  const put = (text: string, size: number, opts: Partial<Pick<Run, "bold" | "color" | "x">> & { maxWidth?: number; gap?: number } = {}) => {
    const x = opts.x ?? MARGIN;
    for (const line of wrap(text, size, opts.maxWidth ?? width - (x - MARGIN), measure)) {
      runs.push({ text: line, x, y, size, bold: opts.bold ?? false, color: opts.color ?? "ink" });
      y += size * 1.45;
    }
    y += opts.gap ?? 0;
  };
  const cell = (text: string, x: number, size: number, opts: Partial<Pick<Run, "bold" | "color">> & { right?: number } = {}) => {
    const at = opts.right !== undefined ? opts.right - measure(text, size) : x;
    runs.push({ text, x: at, y, size, bold: opts.bold ?? false, color: opts.color ?? "ink" });
  };
  const rule = () => {
    rules.push({ x1: MARGIN, x2: PAGE.w - MARGIN, y });
    y += 16;
  };

  const s = inv.supplier;
  put(s.legalName, 18, { bold: true, color: "maroon" });
  put(`${s.templeHi} · ${s.templeEn}`, 11.5);
  put(s.address, 10, { color: "muted" });
  const ids = [s.gstin ? `GSTIN: ${s.gstin}` : null, s.state ? `राज्य · State: ${s.state}` : null, s.fssai ? `FSSAI: ${s.fssai}` : null].filter(Boolean).join("    ·    ");
  if (ids) put(ids, 10, { color: "muted" });
  y += 4;
  rule();

  put(tax ? "कर बीजक · Tax Invoice" : "बिल ऑफ़ सप्लाई · Bill of Supply", 16, { bold: true, color: "maroon", gap: 6 });
  const meta: [string, string][] = [
    ["क्रमांक · No.", inv.invoiceNo],
    ["दिनांक · Date", `${istDate(inv.createdAt, "hi-IN")} · ${istDate(inv.createdAt, "en-IN")}`],
  ];
  if (inv.buyer) meta.push(["ख़रीदार · Buyer", `${inv.buyer.name}${inv.buyer.address ? `, ${inv.buyer.address}` : ""}`]);
  if (tax && inv.placeOfSupply) meta.push(["आपूर्ति का स्थान · Place of supply", inv.placeOfSupply]);
  for (const [label, value] of meta) {
    const top = y;
    runs.push({ text: label, x: MARGIN, y, size: 10, bold: false, color: "muted" });
    put(value, 11, { x: MARGIN + 165, maxWidth: width - 165, bold: label.startsWith("क्रमांक") });
    y = Math.max(y, top + 10 * 1.45) + 3;
  }
  y += 6;
  rule();

  const right = PAGE.w - MARGIN;
  const col = { item: MARGIN, hsn: MARGIN + 270, qty: MARGIN + 350, amount: right };
  cell("वस्तु · Item", col.item, 10, { color: "muted" });
  if (tax) cell("HSN/SAC", col.hsn, 10, { color: "muted" });
  cell("मात्रा · Qty", col.qty, 10, { color: "muted" });
  cell("राशि · Amount", 0, 10, { color: "muted", right: col.amount });
  y += 16;
  for (const l of inv.lines) {
    const top = y;
    cell(String(l.qty), col.qty, 11);
    cell(rs(l.amountPaise), 0, 11, { right: col.amount });
    if (tax && l.hsn) cell(l.hsn, col.hsn, 11);
    put(`${l.titleHi} · ${l.titleEn}`, 11, { maxWidth: (tax ? col.hsn : col.qty) - col.item - 10 });
    if (tax) {
      const gst = l.igstPaise > 0 ? `IGST ${rs(l.igstPaise)}` : `CGST ${rs(l.cgstPaise)} · SGST ${rs(l.sgstPaise)}`;
      put(`Taxable ${rs(l.taxablePaise)} · GST ${l.ratePercent ?? 0}% · ${gst}`, 9.5, { color: "muted" });
    }
    y = Math.max(y, top + 11 * 1.45) + 4;
  }
  y += 2;
  rule();

  if (tax) {
    const taxable = inv.lines.reduce((a, l) => a + l.taxablePaise, 0);
    const cgst = inv.lines.reduce((a, l) => a + l.cgstPaise, 0);
    const sgst = inv.lines.reduce((a, l) => a + l.sgstPaise, 0);
    const igst = inv.lines.reduce((a, l) => a + l.igstPaise, 0);
    const sums: [string, number][] = [["कर-योग्य मूल्य · Taxable value", taxable]];
    if (cgst || sgst) sums.push(["CGST", cgst], ["SGST", sgst]);
    if (igst) sums.push(["IGST", igst]);
    for (const [label, v] of sums) {
      cell(label, MARGIN + 220, 10.5, { color: "muted" });
      cell(rs(v), 0, 10.5, { right });
      y += 15;
    }
  }
  cell("कुल · Total", MARGIN + 220, 13, { bold: true, color: "maroon" });
  cell(rs(inv.totalPaise), 0, 13, { bold: true, color: "maroon", right });
  y += 20;
  put(`शब्दों में · In words: ${amountInWords(inv.totalPaise)}`, 10.5, { gap: 4 });
  if (tax) put("मूल्य में GST शामिल है। · Prices include GST.", 9.5, { color: "muted" });
  y += 10;
  rule();
  put("प्रसाद भोजन है: वापस नहीं होता। ख़राब या गलत वस्तु की सूचना फ़ोटो सहित 48 घंटे में दें। · Food is not returnable. Report a damaged or wrong item with a photo within 48 hours.", 9.5, { color: "muted" });
  put("यह कंप्यूटर से बना दस्तावेज़ है। · This is a computer-generated document.", 9.5, { color: "muted" });
  return { runs, rules };
}

export async function renderInvoicePdf(inv: InvoiceData, fonts: { regular: Shaper; bold: Shaper }): Promise<Uint8Array> {
  return paintPdf(layoutInvoice(inv, fonts.regular.width), fonts, { title: inv.invoiceNo, created: inv.createdAt, modified: inv.createdAt });
}
