import { Suspense } from "react";
import { changePasswordAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Field, inputClass, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";

export const metadata = { title: "पासवर्ड · Password" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

async function Screen() {
  await requireStaff();
  return (
    <AdminScreen title="पासवर्ड बदलें · Change password">
      <Panel>
        <ActionForm action={changePasswordAction} submit="बदलें · Change">
          <Field label="वर्तमान पासवर्ड · Current password">
            <input name="current" type="password" required autoComplete="current-password" maxLength={128} className={inputClass} />
          </Field>
          <Field label="नया पासवर्ड · New password" hint="कम से कम 12 अक्षर · at least 12 characters">
            <input name="next" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className={inputClass} />
          </Field>
          <Field label="नया पासवर्ड दोबारा · Repeat new password">
            <input name="repeat" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className={inputClass} />
          </Field>
        </ActionForm>
      </Panel>
    </AdminScreen>
  );
}
