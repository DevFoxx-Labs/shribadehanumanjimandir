import { Suspense } from "react";
import { createSevaAction } from "@/app/admin/seva/actions";
import { ActionForm } from "@/components/admin/action-form";
import { SevaFields } from "@/components/admin/seva-form";
import { AdminLoading, AdminScreen, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";

export const metadata = { title: "नई सेवा · New seva" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

async function Screen() {
  const s = await requireStaff();
  if (!s.may("seva.manage")) return <NotAllowed />;
  return (
    <AdminScreen title="नई सेवा · New seva">
      <Panel>
        <p className="mb-4 text-[14.5px] text-rd-ink-2">सेवा अप्रकाशित बनती है। पैकेज जोड़कर प्रकाशित करें · A seva starts unpublished; add packages, then publish.</p>
        <ActionForm action={createSevaAction} submit="सेवा बनाएँ · Create seva">
          <SevaFields />
        </ActionForm>
      </Panel>
    </AdminScreen>
  );
}
