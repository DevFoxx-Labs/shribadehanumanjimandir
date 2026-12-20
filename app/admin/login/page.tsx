import { Suspense } from "react";
import { signInAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Field, inputClass, Panel } from "@/components/admin/ui";
import { adminContext } from "@/lib/server/staff";

export const metadata = { title: "साइन इन · Sign in" };

/** Staff sign-in, step 1 of 2 (password; then the 2FA code). */
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

async function Screen() {
  await adminContext();
  return (
    <AdminScreen title="स्टाफ़ साइन इन · Staff sign in" back={false}>
      <Panel>
        <ActionForm action={signInAction} submit="आगे · Continue">
          <Field label="ईमेल · Email">
            <input name="email" type="email" autoComplete="username" required maxLength={254} className={inputClass} />
          </Field>
          <Field label="पासवर्ड · Password">
            <input name="password" type="password" autoComplete="current-password" required maxLength={128} className={inputClass} />
          </Field>
        </ActionForm>
      </Panel>
    </AdminScreen>
  );
}
