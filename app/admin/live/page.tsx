import { notFound } from "next/navigation";
import { Suspense } from "react";
import { liveAction } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { AdminLoading, AdminScreen, Field, inputClass, NotAllowed, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/lib/server/staff";
import { brand } from "@/lib/site";
import { getLive } from "@/server/live/settings";

export const metadata = { title: "लाइव दर्शन · Live darshan" };

export default function Page() {
  return (
    <Suspense fallback={<AdminLoading />}>
      <Screen />
    </Suspense>
  );
}

/**
 * Plan H5: staff paste a YouTube video ID, channel ID or link; only the ID is stored and the
 * public page builds the youtube-nocookie address itself. Empty = no stream shown.
 */
async function Screen() {
  if (!brand.features.liveDarshan) notFound();
  const s = await requireStaff();
  if (!s.may("live.manage")) return <NotAllowed />;
  const live = await getLive(s.ctx.db);
  return (
    <AdminScreen title="लाइव दर्शन · Live darshan">
      <Panel>
        <p className="text-[15px] text-rd-ink-2">
          अभी · Now: <strong className="text-maroon">{live.source ? `${live.source.kind === "video" ? "वीडियो · Video" : "चैनल · Channel"} ${live.source.id}` : "कोई स्ट्रीम नहीं · No stream"}</strong>
        </p>
        <p className="mt-1 text-[13.5px] text-rd-muted">
          केवल मंदिर की लिखित अनुमति वाला प्रसारण · Only a stream the temple has given written permission for.
        </p>
      </Panel>
      <Panel title="स्ट्रीम बदलें · Change the stream">
        <ActionForm action={liveAction} submit="सहेजें · Save">
          <Field label="YouTube ID या लिंक · YouTube ID or link" hint="11 अक्षर का वीडियो ID, UC… चैनल ID, या youtube.com लिंक; खाली = बंद · Empty = off">
            <input name="youtube" defaultValue={live.source?.id ?? ""} maxLength={200} autoComplete="off" spellCheck={false} className={inputClass} />
          </Field>
          <Field label="हिंदी सूचना · Hindi note" hint="वैकल्पिक, अधिकतम 200 · optional, up to 200">
            <input name="noteHi" defaultValue={live.raw.noteHi} maxLength={200} lang="hi" className={inputClass} />
          </Field>
          <Field label="अंग्रेज़ी सूचना · English note">
            <input name="noteEn" defaultValue={live.raw.noteEn} maxLength={200} lang="en" className={inputClass} />
          </Field>
        </ActionForm>
      </Panel>
    </AdminScreen>
  );
}
