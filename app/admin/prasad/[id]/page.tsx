import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { ProductFields } from "@/components/admin/prasad-fields";
import { AdminLoading, AdminScreen, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { getProductForStaff } from "@/server/prasad/catalog";
import { archiveProductAction, setProductPublishedAction, setStockAction, updateProductAction } from "../actions";

export const metadata = { title: "प्रसाद · Product" };

export default function Page({ params }: PageProps<"/admin/prasad/[id]">) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen params={params} />
    </Suspense>
  );
}

/** One product (Plan G1): edit, stock on the shelf, publish, archive. */
async function Screen({ params }: { params: Promise<{ id: string }> }) {
  const s = await requireStaff();
  if (!s.may("prasad.manage")) return <NotAllowed />;
  const { id } = await params;
  const row = await getProductForStaff(s.ctx.db, id);
  if (!row) notFound();
  const { p } = row;
  const left = row.capacity - row.held - row.booked;
  return (
    <AdminScreen title={`${p.titleHi} · ${p.titleEn}`}>
      <Panel title={p.published ? "प्रकाशित · Published" : "अप्रकाशित · Draft"}>
        <ActionForm action={setProductPublishedAction} submit={p.published ? "अप्रकाशित करें · Unpublish" : "प्रकाशित करें · Publish"} variant={p.published ? "quiet" : "primary"}>
          <input type="hidden" name="id" value={p.id} />
          <input type="hidden" name="published" value={p.published ? "false" : "true"} />
        </ActionForm>
      </Panel>
      <Panel title="स्टॉक · Stock">
        <p className="mb-3 text-[15px] text-rd-ink-2">
          अभी उपलब्ध · Available now: <b>{left}</b> · भुगतान बाकी (रोके गए) · Held in open checkouts: {row.held} · बिक चुके · Sold: {row.booked}
        </p>
        <ActionForm action={setStockAction} submit="स्टॉक सहेजें · Save stock">
          <input type="hidden" name="id" value={p.id} />
          <Field label="शेल्फ़ पर अभी कितने · How many are on the shelf now" hint="रोके और बिके अलग गिने जाते हैं · Held and sold are counted separately">
            <input name="available" type="number" required min={0} max={100000} defaultValue={left} className={inputClass} />
          </Field>
        </ActionForm>
      </Panel>
      <Panel title="विवरण · Details">
        <ActionForm action={updateProductAction} submit="सहेजें · Save">
          <input type="hidden" name="id" value={p.id} />
          <ProductFields p={p} taxInvoice={brand.trust.gst?.mode === "tax_invoice"} />
        </ActionForm>
      </Panel>
      <Panel title="हटाएँ · Archive">
        <p className="mb-3 text-[14.5px] text-rd-ink-2">हटाने पर यह भक्तों को नहीं दिखेगा; पुराने ऑर्डर बने रहते हैं · Archiving hides it from devotees; past orders stay.</p>
        <ActionForm action={archiveProductAction} submit="हटाएँ · Archive" variant="quiet">
          <input type="hidden" name="id" value={p.id} />
        </ActionForm>
      </Panel>
    </AdminScreen>
  );
}
