import { redirect } from "next/navigation";
import { Suspense } from "react";
import { verifyAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Field, inputClass, Panel } from "@/components/admin/ui";
import { adminContext, readStaffToken } from "@/lib/server/staff";
import { readSession } from "@/server/auth/sessions";

export const metadata = { title: "कोड · Code" };

/** Step 2 of 2: the authenticator code. */
export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

async function Screen() {
  const { db } = await adminContext();
  const session = await readSession(db, await readStaffToken(), new Date());
  if (!session) redirect("/admin/login");
  if (session.mfaPassed) redirect("/admin");
  if (!session.user.totpConfirmed) redirect("/admin/setup");
  return (
    <AdminScreen title="सत्यापन कोड · Verification code" back={false}>
      <Panel>
        <ActionForm action={verifyAction} submit="साइन इन · Sign in">
          <Field label="Authenticator ऐप का 6 अंकों का कोड · 6-digit code from your app">
            <input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,7}" maxLength={7} required autoFocus className={inputClass} />
          </Field>
        </ActionForm>
      </Panel>
    </AdminScreen>
  );
}
