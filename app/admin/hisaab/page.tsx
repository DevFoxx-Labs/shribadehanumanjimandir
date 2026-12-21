import Link from "next/link";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { formatPaise } from "@/lib/money";
import { requireStaff } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { fundTotals, knownFinancialYears, ledger } from "@/server/daan/donations";
import { listPurposesForStaff } from "@/server/daan/purposes";
import { reconSummary } from "@/server/daan/recon";
import { fyOf } from "@/server/daan/rules";
import { cancelReceiptAction } from "../daan/actions";

export const metadata = { title: "दान लेखा · Donation accounts" };

export default function Page({ searchParams }: PageProps<"/admin/hisaab">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen searchParams={searchParams} />
    </Suspense>
  );
}

const fmtDate = (d: Date) => new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(d);
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

/** Accounts (Plan F5, PRD DAAN-15): fund totals, ledger, reversing entries, recon, exports. */
async function Screen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await requireStaff();
  if (!s.may("ledger.view")) return <NotAllowed />;
  const q = await searchParams;
  const now = new Date();
  const years = await knownFinancialYears(s.ctx.db);
  const current = fyOf(now);
  const fy = /^\d{4}-\d{2}$/.test(one(q.fy)) ? one(q.fy) : current;
  const purposes = await listPurposesForStaff(s.ctx.db);
  const purposeId = purposes.some((p) => p.id === one(q.purpose)) ? one(q.purpose) : null;
  const page = Math.max(0, Math.min(1000, Number(one(q.page)) || 0));
  const [totals, rows, recon] = await Promise.all([fundTotals(s.ctx.db, s.actor, fy), ledger(s.ctx.db, s.actor, { fy, purposeId, limit: 50, offset: page * 50 }), reconSummary(s.ctx.db, s.actor, now)]);
  const sum = totals.reduce((a, t) => a + t.totalPaise, 0);
  const canCancel = s.may("receipt.cancel");
  const canExport = s.may("ledger.export");
  const fyOptions = Array.from(new Set([current, ...years]));

  return (
    <AdminScreen title="दान लेखा · Donation accounts">
      <form className="flex flex-wrap items-end gap-3" method="get">
        <Field label="वित्त वर्ष · Financial year">
          <select name="fy" defaultValue={fy} className={inputClass}>
            {fyOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </Field>
        <Field label="उद्देश्य · Purpose">
          <select name="purpose" defaultValue={purposeId ?? ""} className={inputClass}>
            <option value="">सभी · All</option>
            {purposes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.titleHi} · {p.titleEn}
              </option>
            ))}
          </select>
        </Field>
        <button type="submit" className="min-h-12 rounded-full bg-sindoor px-5 font-semibold text-white">
          दिखाएँ · Show
        </button>
      </form>

      <Panel title={`कोषवार योग · Fund totals ${fy}`}>
        {totals.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-[15px]">
              <thead className="text-[13px] text-rd-muted">
                <tr>
                  <th className="py-1.5 pr-3">उद्देश्य · Purpose</th>
                  <th className="py-1.5 pr-3">रसीदें · Receipts</th>
                  <th className="py-1.5 pr-3">80G</th>
                  <th className="py-1.5 pr-3">रद्द · Cancelled</th>
                  <th className="py-1.5 text-right">योग · Total</th>
                </tr>
              </thead>
              <tbody>
                {totals.map((t) => (
                  <tr key={t.purposeId} className="border-t border-rd-line">
                    <td className="py-2 pr-3">
                      {t.purposeHi} · {t.purposeEn}
                    </td>
                    <td className="py-2 pr-3">{t.count}</td>
                    <td className="py-2 pr-3">{t.eightyG}</td>
                    <td className="py-2 pr-3">{t.cancelled}</td>
                    <td className="py-2 text-right font-semibold">{formatPaise(t.totalPaise, "en")}</td>
                  </tr>
                ))}
                <tr className="border-t-2 border-rd-ink font-bold">
                  <td className="py-2" colSpan={4}>
                    कुल · Total
                  </td>
                  <td className="py-2 text-right">{formatPaise(sum, "en")}</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>इस वर्ष कोई दान नहीं · No donations this year.</Empty>
        )}
        {canExport ? (
          <p className="mt-4 flex flex-wrap gap-3">
            <a href={`/admin/hisaab/export?kind=ledger&fy=${fy}`} className="inline-flex min-h-12 items-center rounded-full border border-sindoor-dark px-5 font-semibold text-sindoor-dark">
              लेखा CSV · Ledger CSV
            </a>
            <a href={`/admin/hisaab/export?kind=10bd&fy=${fy}`} className="inline-flex min-h-12 items-center rounded-full border border-sindoor-dark px-5 font-semibold text-sindoor-dark">
              10BD डेटा CSV · Form 10BD data
            </a>
          </p>
        ) : null}
        {brand.features.donations && s.may("tenbe.manage") ? (
          <p className="mt-3">
            <Link href={`/admin/hisaab/10be?fy=${fy}`} className="inline-flex min-h-12 items-center font-semibold text-sindoor-dark underline">
              फ़ॉर्म 10BD / 10BE · Form 10BD filing and 10BE certificates →
            </Link>
          </p>
        ) : null}
        {canExport ? <p className="mt-2 text-[13.5px] text-rd-muted">10BD फ़ाइल में पूरा PAN होता है: सुरक्षित रखें · The 10BD file contains full PANs: keep it safe. Every export is in the audit log.</p> : null}
      </Panel>

      <Panel title="मिलान · Settlement reconciliation">
        <p className="text-[14.5px] text-rd-ink-2">
          पिछले 120 दिन · Last 120 days: {recon.totals.lines} settlement lines · gross {formatPaise(recon.totals.grossPaise, "en")} · fees + tax {formatPaise(recon.totals.feesPaise, "en")} · last report {recon.totals.lastDay ?? "—"}
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {[
            { title: "भुगतान, पर settlement नहीं (4+ दिन) · Paid, not settled (4+ days)", items: recon.unsettled.map((u) => `${u.gatewayPaymentId} · ${formatPaise(u.amountPaise, "en")} · ${fmtDate(u.createdAt)}`) },
            { title: "हमारे रिकॉर्ड में नहीं · Settled, unknown to us", items: recon.unknown.map((u) => `${u.entityId} · ${formatPaise(u.amountPaise, "en")} · ${u.reportDay}`) },
            { title: "राशि भिन्न · Amount differs", items: recon.mismatched.map((u) => `${u.entityId} · ours ${formatPaise(u.ours, "en")} · settled ${formatPaise(u.settled, "en")}`) },
          ].map((box) => (
            <div key={box.title} className={`rounded-xl border p-3 ${box.items.length ? "border-sindoor bg-peach" : "border-rd-line"}`}>
              <p className="font-semibold text-rd-ink">
                {box.title}: {box.items.length}
              </p>
              <ul className="mt-1 grid gap-1 text-[13.5px] break-all text-rd-ink-2">
                {box.items.slice(0, 20).map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="रसीदें · Receipts">
        {rows.length ? (
          <ul className="grid gap-3">
            {rows.map((r) => (
              <li key={r.id} className={`rounded-xl border p-3 ${r.cancelledAt ? "border-sindoor bg-peach/50" : "border-rd-line"}`}>
                <p className="font-semibold text-rd-ink">
                  {r.receiptNo} · {formatPaise(r.amountPaise, "en")} · {r.purposeHi}
                  {r.is80G ? " · 80G" : ""}
                  {r.cancelledAt ? ` · रद्द · Cancelled (${r.cancelKind}: ${r.cancelReason})` : ""}
                </p>
                <p className="text-[14px] text-rd-ink-2">
                  {fmtDate(r.createdAt)} · {r.anonymous ? "गुप्त दान · Anonymous" : r.donorName}
                  {r.pan ? ` · PAN ${r.pan}` : ""} · {r.method ?? "—"} · {r.gatewayPaymentId}
                </p>
                {canCancel && !r.cancelledAt ? (
                  <details className="mt-2">
                    <summary className="min-h-11 cursor-pointer py-2 font-semibold text-sindoor-dark">रसीद रद्द करें (विपरीत प्रविष्टि) · Cancel receipt</summary>
                    <ActionForm action={cancelReceiptAction} submit="रद्द करें · Cancel receipt" variant="quiet">
                      <input type="hidden" name="id" value={r.id} />
                      <Field label="कारण · Reason" hint="5–200 अक्षर; पैसा वापस नहीं होता, केवल रसीद रद्द · Money is not moved; only the receipt is reversed">
                        <input name="reason" required minLength={5} maxLength={200} className={inputClass} />
                      </Field>
                    </ActionForm>
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>कोई रसीद नहीं · No receipts.</Empty>
        )}
        <p className="mt-4 flex gap-3">
          {page > 0 ? (
            <Link href={`/admin/hisaab?fy=${fy}${purposeId ? `&purpose=${purposeId}` : ""}&page=${page - 1}`} className="inline-flex min-h-12 items-center font-semibold text-sindoor-dark underline">
              ← पिछले · Newer
            </Link>
          ) : null}
          {rows.length === 50 ? (
            <Link href={`/admin/hisaab?fy=${fy}${purposeId ? `&purpose=${purposeId}` : ""}&page=${page + 1}`} className="inline-flex min-h-12 items-center font-semibold text-sindoor-dark underline">
              अगले · Older →
            </Link>
          ) : null}
        </p>
      </Panel>
    </AdminScreen>
  );
}
