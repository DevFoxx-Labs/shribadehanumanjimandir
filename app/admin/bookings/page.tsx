import Link from "next/link";
import { Suspense } from "react";
import { staffCancelAction } from "@/app/admin/seva/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { formatPaise } from "@/lib/money";
import { requireStaff } from "@/lib/server/staff";
import { stuckJobs } from "@/server/commerce/jobs";
import { listBookingsForStaff, slaBreaches } from "@/server/seva/bookings";
import { listSevasForStaff } from "@/server/seva/catalog";
import { addDays, istDay, proofDueAt, validDay } from "@/server/seva/rules";

export const metadata = { title: "बुकिंग · Bookings" };

const statusHi: Record<string, string> = {
  confirmed: "पुष्ट",
  scheduled: "सूची में",
  performed: "संपन्न",
  proof_sent: "प्रमाण भेजा",
  closed: "पूर्ण",
  cancelled: "रद्द",
  refunded: "धनवापसी",
};

export default function Page({ searchParams }: PageProps<"/admin/bookings">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen searchParams={searchParams} />
    </Suspense>
  );
}

/** Bookings by day and seva (Plan E3), proof SLA breaches in red, stuck jobs (gap #28). */
async function Screen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await requireStaff();
  if (!s.may("booking.view")) return <NotAllowed />;
  const q = await searchParams;
  const one = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : "");
  const now = new Date();
  const today = istDay(now);
  const from = validDay(one("from")) ? one("from") : today;
  const to = validDay(one("to")) && one("to") >= from && one("to") <= addDays(from, 62) ? one("to") : addDays(from, 7);
  const [rows, breaches, sevas, stuck] = await Promise.all([
    listBookingsForStaff(s.ctx.db, s.actor, { from, to, sevaId: one("seva") || null, status: one("status") || null }),
    slaBreaches(s.ctx.db, now),
    listSevasForStaff(s.ctx.db),
    stuckJobs(s.ctx.db),
  ]);
  const groups = new Map<string, typeof rows>();
  for (const r of rows) groups.set(`${r.date}|${r.sevaId}`, [...(groups.get(`${r.date}|${r.sevaId}`) ?? []), r]);
  const breached = new Set(breaches.map((b) => b.id));

  return (
    <AdminScreen title="बुकिंग · Bookings">
      {breaches.length ? (
        <Panel title={`प्रमाण में देरी · Proof overdue (${breaches.length})`} className="border-2 border-[#c0392b] bg-[#fdecea]">
          <ul className="grid gap-1.5 text-[15px] text-[#8a1f12]">
            {breaches.slice(0, 30).map((b) => (
              <li key={b.id}>
                <Link href={`/admin/bookings/worksheet?seva=${b.sevaId}&date=${b.date}`} className="font-semibold underline">
                  {b.date} · {b.sevaHi} · {b.code}
                </Link>{" "}
                — {statusHi[b.status]} · सीमा थी · due {proofDueAt(b.startsAt, b.slaHours).toISOString().slice(0, 16).replace("T", " ")} UTC
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
      {stuck.length ? (
        <Panel title={`अटके काम · Stuck jobs (${stuck.length})`} className="border-2 border-gold">
          <ul className="grid gap-1.5 text-[14px] text-rd-ink-2">
            {stuck.map((j) => (
              <li key={j.id}>
                #{j.id} {j.kind} · {j.attempts}/{j.maxAttempts} · {j.lastError ?? "—"}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-rd-muted">कुंजियाँ (Razorpay, Resend, AiSensy, R2) जाँचें; हल होने पर ये अपने-आप फिर चलेंगे · Check the provider keys; they retry by themselves.</p>
        </Panel>
      ) : null}
      <Panel title="खोजें · Filter">
        <form className="grid gap-3 sm:grid-cols-2" method="get">
          <Field label="से · From">
            <input type="date" name="from" defaultValue={from} className={inputClass} />
          </Field>
          <Field label="तक · To">
            <input type="date" name="to" defaultValue={to} className={inputClass} />
          </Field>
          <Field label="सेवा · Seva">
            <select name="seva" defaultValue={one("seva")} className={inputClass}>
              <option value="">सभी · All</option>
              {sevas.map(({ seva }) => (
                <option key={seva.id} value={seva.id}>
                  {seva.titleHi}
                </option>
              ))}
            </select>
          </Field>
          <Field label="स्थिति · Status">
            <select name="status" defaultValue={one("status")} className={inputClass}>
              <option value="">सभी · All</option>
              {Object.entries(statusHi).map(([k, v]) => (
                <option key={k} value={k}>
                  {v} · {k}
                </option>
              ))}
            </select>
          </Field>
          <button type="submit" className="min-h-12 rounded-full bg-sindoor px-5 font-semibold text-white sm:col-span-2">
            दिखाएँ · Show
          </button>
        </form>
      </Panel>
      {groups.size ? (
        [...groups.entries()].map(([k, list]) => (
          <Panel key={k} title={`${list[0].date} · ${list[0].sevaHi} (${list.length})`}>
            <Link href={`/admin/bookings/worksheet?seva=${list[0].sevaId}&date=${list[0].date}`} className="mb-3 inline-flex min-h-11 items-center font-semibold text-sindoor-dark underline">
              पुजारी सूची खोलें · Open worksheet
            </Link>
            <ul className="grid gap-2">
              {list.map((b) => (
                <li key={b.id} className={breached.has(b.id) ? "rounded-xl border-2 border-[#c0392b] bg-[#fdecea] p-3" : "rounded-xl border border-rd-line p-3"}>
                  <p className="text-[15px] text-rd-ink">
                    <b className="tracking-wide">{b.code}</b> · {b.packageHi} · {formatPaise(b.amountPaise, "hi")} · {statusHi[b.status]}
                    {breached.has(b.id) ? " · प्रमाण में देरी · OVERDUE" : ""}
                  </p>
                  {s.may("booking.cancel") && (b.status === "confirmed" || b.status === "scheduled") ? (
                    <details className="mt-2">
                      <summary className="min-h-11 cursor-pointer py-2 font-semibold text-sindoor-dark">कार्यालय से रद्द करें · Cancel (office)</summary>
                      <ActionForm action={staffCancelAction} submit="रद्द करें और वापसी भेजें · Cancel and refund" variant="quiet" className="mt-2">
                        <input type="hidden" name="id" value={b.id} />
                        <Field label="वापसी % · Refund %">
                          <input name="refundPercent" type="number" min={0} max={100} required className={inputClass} />
                        </Field>
                        <Field label="कारण (भक्त को दिखेगा नहीं, ऑडिट में) · Reason (audit)">
                          <input name="reason" required minLength={3} maxLength={200} className={inputClass} />
                        </Field>
                      </ActionForm>
                    </details>
                  ) : null}
                </li>
              ))}
            </ul>
          </Panel>
        ))
      ) : (
        <Panel>
          <Empty>इन तिथियों में कोई बुकिंग नहीं · No bookings in these dates.</Empty>
        </Panel>
      )}
    </AdminScreen>
  );
}
