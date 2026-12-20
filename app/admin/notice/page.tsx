import { Suspense } from "react";
import { publishNoticeAction, withdrawNoticeAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Empty, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { formatIstTime, formatLongDate } from "@/lib/format";
import { requireStaff } from "@/lib/server/staff";
import { listLiveNotices } from "@/server/services/operations";

export const metadata = { title: "सूचना · Notice" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

async function Screen() {
  const s = await requireStaff();
  if (!s.may("notice.publish")) return <NotAllowed />;
  const live = await listLiveNotices(s.ctx.db, new Date());
  return (
    <AdminScreen title="सूचना · Notice">
      <Panel title="नई सूचना · New notice">
        <ActionForm action={publishNoticeAction} submit="प्रकाशित करें · Publish">
          <Field label="स्तर · Level">
            <select name="level" defaultValue="info" className={inputClass}>
              <option value="info">सूचना · Info</option>
              <option value="important">महत्वपूर्ण · Important</option>
              <option value="urgent">तत्काल · Urgent</option>
            </select>
          </Field>
          <Field label="हिंदी पाठ · Hindi text" hint="अधिकतम 280 अक्षर · up to 280 characters">
            <textarea name="textHi" required maxLength={280} rows={3} lang="hi" className={`${inputClass} py-2.5`} />
          </Field>
          <Field label="अंग्रेज़ी पाठ · English text">
            <textarea name="textEn" required maxLength={280} rows={3} lang="en" className={`${inputClass} py-2.5`} />
          </Field>
          <Field label="कितनी देर दिखे · Show for">
            <select name="hours" defaultValue="24" className={inputClass}>
              <option value="3">3 घंटे · 3 hours</option>
              <option value="12">12 घंटे · 12 hours</option>
              <option value="24">1 दिन · 1 day</option>
              <option value="72">3 दिन · 3 days</option>
              <option value="168">7 दिन · 7 days</option>
              <option value="720">30 दिन · 30 days</option>
            </select>
          </Field>
        </ActionForm>
      </Panel>
      <Panel title="अभी दिख रही सूचनाएँ · Live notices">
        {live.length ? (
          <ul className="grid gap-3">
            {live.map((n) => (
              <li key={n.id} className="rounded-xl border border-rd-line p-3">
                <p className="text-[15px] text-rd-ink">{n.textHi}</p>
                <p lang="en" className="text-[14px] text-rd-ink-2">{n.textEn}</p>
                <p className="mt-1 text-[13px] text-rd-muted">
                  {formatLongDate(n.endsAt, "hi", false)} {formatIstTime(n.endsAt)} तक · until
                </p>
                <ActionForm action={withdrawNoticeAction} submit="हटाएँ · Withdraw" variant="quiet" className="mt-2">
                  <input type="hidden" name="id" value={n.id} />
                </ActionForm>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>कोई सूचना नहीं · No live notices.</Empty>
        )}
      </Panel>
    </AdminScreen>
  );
}
