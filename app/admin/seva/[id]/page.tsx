import { notFound } from "next/navigation";
import { Suspense } from "react";
import { addPackageAction, archivePackageAction, publishSevaAction, updateSevaAction } from "@/app/admin/seva/actions";
import { ActionForm } from "@/components/admin/action-form";
import { SevaFields } from "@/components/admin/seva-form";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { formatPaise } from "@/lib/money";
import { requireStaff } from "@/lib/server/staff";
import { getSevaForStaff } from "@/server/seva/catalog";

export const metadata = { title: "सेवा · Seva" };

export default function Page({ params }: PageProps<"/admin/seva/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen params={params} />
    </Suspense>
  );
}

/** One seva: publish switch, packages (add / archive) and its details (Plan E1). */
async function Screen({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireStaff();
  if (!s.may("seva.manage")) return <NotAllowed />;
  const { id } = await params;
  const found = await getSevaForStaff(s.ctx.db, id);
  if (!found) notFound();
  const { seva, packages } = found;
  return (
    <AdminScreen title={`${seva.titleHi} · ${seva.titleEn}`}>
      <Panel title="प्रकाशन · Publishing">
        <p className="mb-3 text-[15px] text-rd-ink-2">{seva.published ? "भक्त इसे ऑनलाइन बुक कर सकते हैं · Devotees can book it online." : "अभी भक्तों को नहीं दिखती · Not shown to devotees yet."}</p>
        <ActionForm action={publishSevaAction} submit={seva.published ? "अप्रकाशित करें · Unpublish" : "प्रकाशित करें · Publish"} variant={seva.published ? "quiet" : "primary"}>
          <input type="hidden" name="id" value={seva.id} />
          <input type="hidden" name="published" value={seva.published ? "false" : "true"} />
        </ActionForm>
      </Panel>
      <Panel title="पैकेज · Packages">
        {packages.length ? (
          <ul className="mb-4 grid gap-3">
            {packages.map((p) => (
              <li key={p.id} className="rounded-xl border border-rd-line p-3">
                <p className="font-semibold text-rd-ink">
                  {p.titleHi} · {p.titleEn} · {formatPaise(p.pricePaise, "hi")}
                  {p.popular ? " · लोकप्रिय" : ""}
                  {p.proofPerBooking ? " · अलग प्रमाण · own proof" : ""}
                </p>
                <p className="text-[14px] text-rd-ink-2">{p.inclusionsHi}</p>
                <ActionForm action={archivePackageAction} submit="पैकेज हटाएँ · Archive" variant="quiet" className="mt-2">
                  <input type="hidden" name="id" value={p.id} />
                </ActionForm>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>अभी कोई पैकेज नहीं · No packages yet.</Empty>
        )}
        <p className="mb-3 text-[13.5px] text-rd-muted">मूल्य बदलना हो तो नया पैकेज जोड़कर पुराना हटाएँ (पुरानी बुकिंग अपने मूल्य पर रहती है) · To change a price, add a new package and archive the old one.</p>
        <ActionForm action={addPackageAction} submit="पैकेज जोड़ें · Add package">
          <input type="hidden" name="sevaId" value={seva.id} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="हिंदी नाम · Hindi name">
              <input name="titleHi" required maxLength={60} className={inputClass} lang="hi" />
            </Field>
            <Field label="English name">
              <input name="titleEn" required maxLength={60} className={inputClass} lang="en" />
            </Field>
            <Field label="क्या शामिल (हिंदी) · Inclusions (Hindi)">
              <input name="inclusionsHi" required maxLength={300} className={inputClass} lang="hi" />
            </Field>
            <Field label="Inclusions (English)">
              <input name="inclusionsEn" required maxLength={300} className={inputClass} lang="en" />
            </Field>
            <Field label="मूल्य (₹) · Price (₹)" hint="जैसे 1100 या 501.50">
              <input name="price" required inputMode="decimal" pattern="[0-9,]+(\.[0-9]{1,2})?" className={inputClass} />
            </Field>
            <Field label="क्रम · Order">
              <input name="position" type="number" min={0} max={99} defaultValue={packages.length} className={inputClass} />
            </Field>
          </div>
          <label className="inline-flex min-h-11 items-center gap-2.5 text-[15px] text-rd-ink">
            <input type="checkbox" name="popular" className="size-5 accent-sindoor" /> लोकप्रिय टैग · &quot;Popular&quot; tag
          </label>
          <label className="inline-flex min-h-11 items-center gap-2.5 text-[15px] text-rd-ink">
            <input type="checkbox" name="proofPerBooking" className="size-5 accent-sindoor" /> हर बुकिंग का अलग प्रमाण (विशेष) · Own proof per booking (premium)
          </label>
        </ActionForm>
      </Panel>
      <Panel title="विवरण · Details">
        <ActionForm action={updateSevaAction} submit="सहेजें · Save">
          <input type="hidden" name="id" value={seva.id} />
          <SevaFields seva={seva} />
        </ActionForm>
      </Panel>
    </AdminScreen>
  );
}
