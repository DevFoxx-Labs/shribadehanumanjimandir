import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SetupFlow } from "@/components/admin/setup-flow";
import { AdminLoading, AdminScreen, Panel } from "@/components/admin/ui";
import { adminContext, readStaffToken } from "@/lib/server/staff";
import { readSession } from "@/server/auth/sessions";

export const metadata = { title: "2FA सेट-अप · 2FA set-up" };

/** First sign-in: mandatory 2FA set-up before anything else (PRD ADM-12). */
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
  if (session.user.totpConfirmed) redirect("/admin/verify");
  return (
    <AdminScreen title="दो-चरणीय सत्यापन · Two-step sign-in" back={false}>
      <Panel>
        <SetupFlow />
      </Panel>
    </AdminScreen>
  );
}
