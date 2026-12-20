import { Suspense } from "react";
import { createStaffAction, disableStaffAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { staffRoles } from "@/server/authz";
import { listStaff } from "@/server/services/staff";

export const metadata = { title: "स्टाफ़ खाते · Staff accounts" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

/** Admin only. A new account sets up 2FA at its first sign-in; share the password in person. */
async function Screen() {
  const s = await requireStaff();
  if (!s.may("staff.manage")) return <NotAllowed />;
  const staff = await listStaff(s.ctx.db, s.actor);
  return (
    <AdminScreen title="स्टाफ़ खाते · Staff accounts">
      <Panel title="नया खाता · New account">
        <ActionForm action={createStaffAction} submit="खाता बनाएँ · Create account">
          <Field label="नाम · Name">
            <input name="name" required maxLength={80} className={inputClass} />
          </Field>
          <Field label="ईमेल · Email">
            <input name="email" type="email" required maxLength={254} autoComplete="off" className={inputClass} />
          </Field>
          <Field label="भूमिका · Role">
            <select name="role" required defaultValue="temple_staff" className={inputClass}>
              {staffRoles.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </Field>
          <Field label="अस्थायी पासवर्ड · Temporary password" hint="कम से कम 12 अक्षर; व्यक्तिगत रूप से बताएँ · at least 12 characters; share in person">
            <input name="password" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className={inputClass} />
          </Field>
        </ActionForm>
      </Panel>
      <Panel title="खाते · Accounts">
        <ul className="grid gap-3">
          {staff.map((u) => (
            <li key={u.id} className="rounded-xl border border-rd-line p-3">
              <p className="font-semibold text-rd-ink">
                {u.name} <span className="font-normal text-rd-muted">· {u.role}</span>
              </p>
              <p className="text-[14px] text-rd-ink-2">{u.email}</p>
              <p className="text-[13px] text-rd-muted">
                {u.disabledAt ? "बंद · Disabled" : u.totpConfirmedAt ? "2FA सक्रिय · 2FA on" : "2FA बाकी · 2FA pending"}
              </p>
              {!u.disabledAt && u.id !== s.actor.id ? (
                <ActionForm action={disableStaffAction} submit="खाता बंद करें · Disable" variant="quiet" className="mt-2">
                  <input type="hidden" name="id" value={u.id} />
                </ActionForm>
              ) : null}
            </li>
          ))}
        </ul>
      </Panel>
    </AdminScreen>
  );
}
