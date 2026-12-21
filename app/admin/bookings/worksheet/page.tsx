import { Suspense } from "react";
import { lockWorksheetAction, markPerformedAction } from "@/app/admin/seva/actions";
import { ActionForm } from "@/components/admin/action-form";
import { PrintButton, ProofUpload } from "@/components/admin/proof-upload";
import { AdminLoading, AdminScreen, Empty, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { storageConfigured } from "@/lib/server/storage";
import { worksheet } from "@/server/seva/bookings";
import { InputError } from "@/server/services/operations";
import { istDay } from "@/server/seva/rules";

export const metadata = { title: "पुजारी सूची · Worksheet" };

const statusHi: Record<string, string> = { confirmed: "पुष्ट", scheduled: "सूची में", performed: "संपन्न", proof_sent: "प्रमाण भेजा" };
const accept = { video: "video/mp4,video/quicktime", photo: "image/jpeg,image/png,image/webp" } as const;

export default function Page({ searchParams }: PageProps<"/admin/bookings/worksheet">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen searchParams={searchParams} />
    </Suspense>
  );
}

type Sankalp = { name?: string; family?: string[]; gotra?: string | null; wish?: string | null } | null;

/**
 * The pujari's worksheet (Plan E3): tablet-friendly and printable. Names to recite, lock the
 * list, mark done, upload the proof (batch, or per booking for premium packages).
 */
async function Screen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await requireStaff();
  if (!s.may("booking.view")) return <NotAllowed />;
  const q = await searchParams;
  let ws;
  try {
    ws = await worksheet(s.ctx.db, s.actor, q.seva, q.date);
  } catch (e) {
    if (e instanceof InputError) return <AdminScreen title="पुजारी सूची · Worksheet"><Panel><Empty>सेवा या तिथि सही नहीं · Invalid seva or date.</Empty></Panel></AdminScreen>;
    throw e;
  }
  const perform = s.may("booking.perform");
  const dayCome = ws.day <= istDay(new Date());
  const performed = ws.rows.filter((r) => r.status === "performed");
  const waitingBatch = performed.filter((r) => !r.proofPerBooking);
  const upload = storageConfigured();
  const hidden = (
    <>
      <input type="hidden" name="sevaId" value={ws.seva.id} />
      <input type="hidden" name="date" value={ws.day} />
    </>
  );
  return (
    <AdminScreen title={`${ws.seva.titleHi} · ${ws.day}`}>
      <div className="flex flex-wrap gap-3 print:hidden">
        <PrintButton />
        {perform ? (
          <ActionForm action={lockWorksheetAction} submit="सूची लॉक करें · Lock list" variant="quiet">
            {hidden}
          </ActionForm>
        ) : null}
        {perform && dayCome ? (
          <ActionForm action={markPerformedAction} submit="सभी संपन्न · Mark all done">
            {hidden}
          </ActionForm>
        ) : null}
      </div>
      <Panel title={`संकल्प सूची · Sankalp list (${ws.rows.length})`}>
        {ws.rows.length ? (
          <ol className="grid gap-3">
            {ws.rows.map((r, i) => {
              const k = (r.sankalp ?? null) as Sankalp;
              return (
                <li key={r.id} className="break-inside-avoid rounded-xl border border-rd-line p-3">
                  <p className="font-head text-[20px] font-bold text-maroon">
                    {i + 1}. {k?.name ?? "—"}
                  </p>
                  {k?.family?.length ? <p className="text-[16px] text-rd-ink">परिवार: {k.family.join(", ")}</p> : null}
                  {k?.gotra ? <p className="text-[16px] text-rd-ink">गोत्र: {k.gotra}</p> : null}
                  {k?.wish ? <p className="text-[16px] text-rd-ink-2">मनोकामना: {k.wish}</p> : null}
                  <p className="mt-1 text-[13.5px] text-rd-muted">
                    {r.code} · {r.packageHi} · {statusHi[r.status] ?? r.status}
                    {r.checkedInAt ? " · उपस्थित · present" : ""}
                    {r.proofPerBooking ? " · अलग प्रमाण · own proof" : ""}
                  </p>
                  {perform && r.proofPerBooking && r.status === "performed" && upload ? (
                    <div className="mt-2">
                      <ProofUpload sevaId={ws.seva.id} date={ws.day} bookingId={r.id} accept={accept[ws.seva.proofType]} label="इसका प्रमाण डालें · Upload its proof" />
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        ) : (
          <Empty>इस दिन कोई बुकिंग नहीं · No bookings for this day.</Empty>
        )}
      </Panel>
      {perform ? (
        <Panel title="प्रमाण · Proof" className="print:hidden">
          {!upload ? (
            <Empty>फ़ाइल भंडार (R2) सेट नहीं है · Storage (R2) is not configured.</Empty>
          ) : waitingBatch.length ? (
            <ProofUpload sevaId={ws.seva.id} date={ws.day} accept={accept[ws.seva.proofType]} label={`${ws.seva.proofType === "video" ? "वीडियो" : "फ़ोटो"} डालें (${waitingBatch.length} भक्त) · Upload proof`} />
          ) : (
            <Empty>{ws.batchProof ? "प्रमाण भेजा जा चुका · Proof sent." : "पहले 'संपन्न' करें · Mark done first."}</Empty>
          )}
        </Panel>
      ) : null}
    </AdminScreen>
  );
}
