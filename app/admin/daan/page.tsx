import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { listPurposesForStaff } from "@/server/daan/purposes";
import { archivePurposeAction, createPurposeAction, setPurposeActiveAction, updatePurposeAction } from "./actions";

export const metadata = { title: "दान के उद्देश्य · Donation purposes" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

function PurposeFields({ p }: { p?: { titleHi: string; titleEn: string; whereHi: string; whereEn: string; position: number } }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="हिंदी नाम · Hindi name" hint="जैसे भंडारा · e.g. Bhandara">
        <input name="titleHi" required maxLength={40} defaultValue={p?.titleHi} className={inputClass} lang="hi" />
      </Field>
      <Field label="English name">
        <input name="titleEn" required maxLength={40} defaultValue={p?.titleEn} className={inputClass} lang="en" />
      </Field>
      <Field label="आपका दान कहाँ जाता है (हिंदी)" hint="एक पंक्ति, सच्ची जानकारी · One true line">
        <input name="whereHi" required maxLength={160} defaultValue={p?.whereHi} className={inputClass} lang="hi" />
      </Field>
      <Field label="Where your donation goes (English)">
        <input name="whereEn" required maxLength={160} defaultValue={p?.whereEn} className={inputClass} lang="en" />
      </Field>
      <Field label="क्रम · Order">
        <input name="position" type="number" min={0} max={99} defaultValue={p?.position ?? 0} className={inputClass} />
      </Field>
    </div>
  );
}

/** Donation purposes (Plan F1): staff create them; new ones start switched off. */
async function Screen() {
  const s = await requireStaff();
  if (!s.may("daan.manage")) return <NotAllowed />;
  const rows = await listPurposesForStaff(s.ctx.db);
  return (
    <AdminScreen title="दान के उद्देश्य · Donation purposes">
      {!brand.features.donations ? (
        <p className="rounded-xl bg-peach px-4 py-3 text-[15px] text-sindoor-dark">
          ऑनलाइन दान अभी बंद है; यहाँ उद्देश्य तैयार कर सकते हैं · Online donations are switched off; you can prepare purposes here.
        </p>
      ) : null}
      <Panel title="उद्देश्य · Purposes">
        {rows.length ? (
          <ul className="grid gap-4">
            {rows.map((p) => (
              <li key={p.id} className="rounded-xl border border-rd-line p-3">
                <p className="mb-2 font-semibold text-rd-ink">
                  {p.titleHi} · {p.titleEn} · {p.active ? "चालू · On" : "बंद · Off"}
                </p>
                <ActionForm action={setPurposeActiveAction} submit={p.active ? "बंद करें · Switch off" : "चालू करें · Switch on"} variant={p.active ? "quiet" : "primary"}>
                  <input type="hidden" name="id" value={p.id} />
                  <input type="hidden" name="active" value={p.active ? "false" : "true"} />
                </ActionForm>
                <details className="mt-3">
                  <summary className="min-h-11 cursor-pointer py-2 font-semibold text-sindoor-dark">बदलें · Edit</summary>
                  <ActionForm action={updatePurposeAction} submit="सहेजें · Save">
                    <input type="hidden" name="id" value={p.id} />
                    <PurposeFields p={p} />
                  </ActionForm>
                  <ActionForm action={archivePurposeAction} submit="हटाएँ · Archive" variant="quiet" className="mt-3">
                    <input type="hidden" name="id" value={p.id} />
                  </ActionForm>
                </details>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>अभी कोई उद्देश्य नहीं · No purposes yet.</Empty>
        )}
      </Panel>
      <Panel title="नया उद्देश्य · New purpose">
        <ActionForm action={createPurposeAction} submit="उद्देश्य जोड़ें · Add purpose">
          <PurposeFields />
        </ActionForm>
      </Panel>
    </AdminScreen>
  );
}
