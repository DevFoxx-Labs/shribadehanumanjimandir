import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { orderByCode } from "@/server/prasad/orders";
import { parsePickupToken, pickupTokenValid } from "@/server/prasad/rules";
import { collectAction } from "../actions";

export const metadata = { title: "प्रसाद काउंटर · Prasad counter" };

export default function Page({ searchParams }: PageProps<"/admin/prasad/pickup">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen searchParams={searchParams} />
    </Suspense>
  );
}

/**
 * Prasad pickup counter (Plan G2, PRASAD-11): staff scan the devotee's QR (it opens this page)
 * or type the order code. The QR is signed; a forged one shows nothing. Handing over is one
 * service call, which also re-checks the signature.
 */
async function Screen({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const s = await requireStaff();
  if (!s.may("prasad.pickup")) return <NotAllowed />;
  const q = await searchParams;
  const raw = typeof q.c === "string" ? q.c : "";
  const t = raw ? parsePickupToken(raw) : null;
  const row = t ? await orderByCode(s.ctx.db, s.actor, t.code) : null;
  const valid = !!(t && row && row.mode === "pickup" && pickupTokenValid(s.ctx.key, row.id, t));
  return (
    <AdminScreen title="प्रसाद काउंटर · Prasad counter">
      {raw ? (
        <Panel title={valid ? "ऑर्डर · Order" : "QR मान्य नहीं · Invalid QR"} className={valid ? "" : "border-2 border-[#c0392b]"}>
          {valid && row ? (
            <div className="grid gap-3">
              <p className="text-[17px] text-rd-ink">
                <b>{row.titleHi}</b> × {row.qty}
              </p>
              <p className="text-[15px] text-rd-ink-2">
                {row.code} · {row.status}
                {row.status === "collected" ? " · पहले ही दिया जा चुका · already collected" : ""}
              </p>
              {row.status === "collected" || row.status === "cancelled" || row.status === "refunded" ? null : (
                <ActionForm action={collectAction} submit="प्रसाद दिया · Hand over">
                  <input type="hidden" name="token" value={raw} />
                </ActionForm>
              )}
            </div>
          ) : (
            <Empty>यह QR इस मंदिर के किसी प्रसाद ऑर्डर का नहीं है · This QR doesn&apos;t match a prasad order.</Empty>
          )}
        </Panel>
      ) : null}
      <Panel title="कोड से · By order code">
        <ActionForm action={collectAction} submit="प्रसाद दिया · Hand over">
          <Field label="ऑर्डर कोड · Order code" hint="जैसे PR-7K2M9QXA">
            <input name="code" required pattern="[Pp][Rr]-[A-Za-z0-9]{8}" maxLength={11} autoCapitalize="characters" className={inputClass} lang="en" />
          </Field>
        </ActionForm>
      </Panel>
    </AdminScreen>
  );
}
