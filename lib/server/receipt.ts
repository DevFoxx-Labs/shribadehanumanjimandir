import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { renderReceiptPdf, type ReceiptData } from "@/server/daan/receipt-pdf";
import { createShaper, type Shaper } from "@/server/daan/shaper";
import { renderInvoicePdf, type InvoiceData } from "@/server/prasad/invoice-pdf";
import { renderSummaryPdf } from "@/server/devotee/summary-pdf";
import type { exportData } from "@/server/devotee/rights";

/**
 * Receipt PDFs (Plan F3). The Mukta TTFs (SIL OFL, assets/fonts/mukta/OFL.txt) are read once
 * per server process; shaping runs in HarfBuzz (WASM), so no font is embedded in the PDF.
 */
let fonts: Promise<{ regular: Shaper; bold: Shaper }> | null = null;

function loadFonts() {
  fonts ??= (async () => {
    const dir = path.join(process.cwd(), "assets", "fonts", "mukta");
    const [regular, bold] = await Promise.all([readFile(path.join(dir, "Mukta-Regular.ttf")), readFile(path.join(dir, "Mukta-Bold.ttf"))]);
    return { regular: createShaper(regular), bold: createShaper(bold) };
  })().catch((e) => {
    fonts = null;
    throw e;
  });
  return fonts;
}

export async function receiptPdf(data: ReceiptData): Promise<Uint8Array> {
  return renderReceiptPdf(data, await loadFonts());
}

/** A receipt as a PDF response: private, never cached or indexed, opened inline. */
export async function receiptResponse(data: ReceiptData): Promise<Response> {
  return pdfResponse(await receiptPdf(data), data.receiptNo);
}

/** A prasad bill of supply / tax invoice as a PDF response (Plan G4). */
export async function invoiceResponse(data: InvoiceData): Promise<Response> {
  return pdfResponse(await renderInvoicePdf(data, await loadFonts()), data.invoiceNo);
}

/** The devotee's own data summary (Plan H2), as a download. */
export async function summaryResponse(data: Awaited<ReturnType<typeof exportData>>, templeName: string): Promise<Response> {
  return pdfResponse(await renderSummaryPdf(data, templeName, await loadFonts()), "my-data-summary");
}

function pdfResponse(pdf: Uint8Array, name: string): Response {
  return new Response(pdf as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${name.replace(/[^A-Za-z0-9-]/g, "_")}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
      "Referrer-Policy": "no-referrer",
    },
  });
}
