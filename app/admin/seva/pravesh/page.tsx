import { Suspense } from "react";
import { checkInAction } from "@/app/admin/seva/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { bookingByCode } from "@/server/seva/bookings";
import { entryTokenValid, parseEntryToken } from "@/server/seva/tokens";

export const metadata = { title: "काउंटर प्रवेश · Counter check-in" };

export default function Page({ searchParams }: PageProps<"/admin/seva/pravesh">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen searchParams={searchParams} />
    </Suspense>
  );
}

/**
 * Counter check-in for in-person sevas (Plan E6, SEVA-16): staff scan the devotee's QR (it opens
 * this page) or type the booking code. The QR is signed; a forged one shows nothing. This is
 * the seva counter only, never a darshan queue pass.
 */
async function Screen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await requireStaff();
  if (!s.may("booking.checkin")) return <NotAllowed />;
  const q = await searchParams;
  const raw = typeof q.c === "string" ? q.c : "";
  const t = raw ? parseEntryToken(raw) : null;
  const row = t ? await bookingByCode(s.ctx.db, s.actor, t.code) : null;
  const valid = !!(t && row && entryTokenValid(s.ctx.key, row.b.id, t));
  const k = valid ? ((row?.b.sankalp ?? null) as { name?: string } | null) : null;
  return (
    <AdminScreen title="काउंटर प्रवेश · Counter check-in">
      {raw ? (
        <Panel title={valid ? "बुकिंग · Booking" : "QR मान्य नहीं · Invalid QR"} className={valid ? "" : "border-2 border-[#c0392b]"}>
          {valid && row ? (
            <div className="grid gap-3">
              <p className="text-[17px] text-rd-ink">
                <b>{k?.name ?? "—"}</b> · {row.sevaHi} · {row.packageHi}
              </p>
              <p className="text-[15px] text-rd-ink-2">
                {row.b.code} · {row.b.date} · {row.b.status}
                {row.b.checkedInAt ? " · पहले से दर्ज · already checked in" : ""}
              </p>
              <ActionForm action={checkInAction} submit="उपस्थिति दर्ज करें · Check in">
                <input type="hidden" name="code" value={row.b.code} />
              </ActionForm>
            </div>
          ) : (
            <Empty>यह QR इस मंदिर की किसी बुकिंग का नहीं है · This QR doesn&apos;t match a booking.</Empty>
          )}
        </Panel>
      ) : null}
      <Panel title="कोड से · By booking code">
        <ActionForm action={checkInAction} submit="उपस्थिति दर्ज करें · Check in">
          <Field label="बुकिंग कोड · Booking code" hint="जैसे BH-7K2M9QXA">
            <input name="code" required pattern="[Bb][Hh]-[A-Za-z0-9]{8}" maxLength={11} autoCapitalize="characters" className={inputClass} lang="en" />
          </Field>
        </ActionForm>
      </Panel>
    </AdminScreen>
  );
}
