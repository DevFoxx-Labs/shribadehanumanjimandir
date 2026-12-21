import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { TenbeUpload } from "@/components/admin/tenbe-upload";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { formatPaise } from "@/lib/money";
import { requireStaff } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { knownFinancialYears } from "@/server/daan/donations";
import { fyOf } from "@/server/daan/rules";
import { latestFiling, tenbeDonors } from "@/server/daan/tenbe";
import { istDay } from "@/server/seva/rules";
import { recordTenbdAction } from "../../daan/actions";

export const metadata = { title: "फ़ॉर्म 10BD / 10BE · Form 10BD / 10BE" };

export default function Page({ searchParams }: PageProps<"/admin/hisaab/10be">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen searchParams={searchParams} />
    </Suspense>
  );
}

const fmtDate = (d: Date) => new Intl.DateTimeFormat("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(d);
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

/**
 * Form 10BD / 10BE (Plan I batch 3). Form 10BE is made on the income-tax portal after the 10BD
 * is filed; here staff record the filing and attach each donor's portal PDF to their account.
 */
async function Screen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!brand.features.donations) notFound();
  const s = await requireStaff();
  if (!s.may("tenbe.manage")) return <NotAllowed />;
  const q = await searchParams;
  const now = new Date();
  const years = await knownFinancialYears(s.ctx.db);
  const current = fyOf(now);
  // 10BE is for a finished year: default to the newest year before the current one.
  const fallback = years.find((y) => y < current) ?? years[0] ?? current;
  const fy = years.includes(one(q.fy)) ? one(q.fy) : fallback;
  const [filing, donors] = years.includes(fy) ? await Promise.all([latestFiling(s.ctx.db, fy), tenbeDonors(s.ctx.db, s.actor, fy)]) : [null, []];
  const done = donors.filter((d) => d.certificateAt).length;

  return (
    <AdminScreen title="फ़ॉर्म 10BD / 10BE · Form 10BD / 10BE">
      <p className="text-[14.5px] text-rd-ink-2">
        Form 10BE आयकर पोर्टल पर 10BD दाखिल होने के बाद बनता है; यहाँ उसे दानदाता के खाते में जोड़ें। · Form 10BE is generated on the income-tax portal after Form 10BD is filed; attach each donor&apos;s PDF here so they can download it.{" "}
        <Link href="/admin/hisaab" className="font-semibold text-sindoor-dark underline">
          दान लेखा · Donation accounts
        </Link>
      </p>
      <form className="flex flex-wrap items-end gap-3" method="get">
        <Field label="वित्त वर्ष · Financial year">
          <select name="fy" defaultValue={fy} className={inputClass}>
            {(years.length ? years : [current]).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </Field>
        <button type="submit" className="min-h-12 rounded-full bg-sindoor px-5 font-semibold text-white">
          दिखाएँ · Show
        </button>
      </form>

      <Panel title={`फ़ॉर्म 10BD ${fy} · Form 10BD filing`}>
        {filing ? (
          <p className="text-[15px] text-rd-ink">
            ARN <strong>{filing.arn}</strong> · {filing.filedOn}
            {filing.revision > 0 ? ` · संशोधन · revision ${filing.revision}` : ""}
          </p>
        ) : (
          <Empty>अभी दर्ज नहीं · Not recorded yet. 10BE जोड़ने से पहले 10BD दर्ज करें · Record it before attaching 10BE certificates.</Empty>
        )}
        <details className="mt-3" open={!filing}>
          <summary className="min-h-11 cursor-pointer py-2 font-semibold text-sindoor-dark">{filing ? "संशोधित 10BD दर्ज करें · Record a revised 10BD" : "10BD दर्ज करें · Record Form 10BD"}</summary>
          <ActionForm action={recordTenbdAction} submit="दर्ज करें · Record">
            <input type="hidden" name="fy" value={fy} />
            <Field label="ARN (पोर्टल की पावती से) · from the portal acknowledgement">
              <input name="arn" required minLength={5} maxLength={40} pattern="[A-Za-z0-9/\-]{5,40}" autoComplete="off" className={inputClass} />
            </Field>
            <Field label="दाखिल तिथि · Filed on">
              <input type="date" name="filedOn" required max={istDay(now)} className={inputClass} />
            </Field>
          </ActionForm>
        </details>
      </Panel>

      <Panel title={`80G दानदाता ${fy} · 80G donors (${done}/${donors.length} with 10BE)`}>
        {donors.length ? (
          <ul className="grid gap-3">
            {donors.map((d) => (
              <li key={`${d.devoteeId}:${d.pan}`} className={`rounded-xl border p-3 ${d.certificateAt ? "border-rd-line" : "border-gold"}`}>
                <p className="font-semibold text-rd-ink">
                  {d.name} · PAN {d.pan} · {d.receipts} रसीदें · receipts · {formatPaise(d.totalPaise, "en")}
                </p>
                <p className="text-[14px] text-rd-ink-2">{d.certificateAt ? `10BE जुड़ा · attached ${fmtDate(d.certificateAt)}` : "10BE बाकी · 10BE pending"}</p>
                {filing ? (
                  <details className="mt-1">
                    <summary className="min-h-11 cursor-pointer py-2 font-semibold text-sindoor-dark">{d.certificateAt ? "नया 10BE लगाएँ (संशोधित) · Replace (revised)" : "10BE जोड़ें · Attach 10BE"}</summary>
                    <TenbeUpload fy={fy} devoteeId={d.devoteeId} pan={d.pan} replace={Boolean(d.certificateAt)} />
                  </details>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>इस वर्ष कोई 80G रसीद नहीं · No 80G receipts this year.</Empty>
        )}
      </Panel>
    </AdminScreen>
  );
}
