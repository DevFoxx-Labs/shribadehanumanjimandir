"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Field, inputClass } from "@/components/admin/ui";

/**
 * Attach one donor's Form 10BE (the PDF from the income-tax portal). Staff type the last four
 * characters of the PAN printed on the certificate; the server refuses a mismatch, so a file
 * can't land in the wrong donor's account. Result shown inline (no native alert).
 */
export function TenbeUpload({ fy, devoteeId, pan, replace }: { fy: string; devoteeId: string; pan: string | null; replace: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<{ busy: boolean; ok?: boolean; message?: string }>({ busy: false });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setState({ busy: true });
    try {
      const res = await fetch("/admin/hisaab/10be/upload", { method: "POST", body: new FormData(form), credentials: "same-origin" });
      const body = (await res.json().catch(() => ({}))) as { error?: string; replaced?: boolean };
      if (res.ok) {
        form.reset();
        setState({ busy: false, ok: true, message: body.replaced ? "नया 10BE जोड़ा; दानदाता को सूचना जा रही है · New 10BE attached; the donor is being told" : "10BE जोड़ा; दानदाता को सूचना जा रही है · 10BE attached; the donor is being told" });
        router.refresh();
      } else {
        setState({ busy: false, ok: false, message: `नहीं हो पाया · Failed: ${body.error ?? res.status}` });
      }
    } catch {
      setState({ busy: false, ok: false, message: "नेटवर्क त्रुटि · Network error" });
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-2 grid gap-3">
      <input type="hidden" name="fy" value={fy} />
      <input type="hidden" name="devoteeId" value={devoteeId} />
      <Field label="10BE PDF (पोर्टल से) · from the portal" hint="केवल PDF, अधिकतम 1 MB · PDF only, up to 1 MB">
        <input type="file" name="pdf" accept="application/pdf" required className={`${inputClass} py-2.5`} />
      </Field>
      <Field label="प्रमाणपत्र पर PAN के अंतिम 4 अक्षर · Last 4 of the PAN on the certificate" hint={`इस दानदाता का · This donor's: ${pan ?? "—"}`}>
        <input name="panLast4" required minLength={4} maxLength={4} pattern="[0-9]{3}[A-Za-z]" autoComplete="off" className={`${inputClass} uppercase`} />
      </Field>
      <button type="submit" disabled={state.busy} className="min-h-12 rounded-full bg-sindoor px-5 text-[16px] font-semibold text-white disabled:opacity-60">
        {state.busy ? "अपलोड हो रहा है… · Uploading…" : replace ? "नया 10BE लगाएँ · Replace 10BE" : "10BE जोड़ें · Attach 10BE"}
      </button>
      {state.message ? (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "rounded-xl bg-[#e9f4ec] px-3.5 py-2.5 text-tulsi" : "rounded-xl bg-peach px-3.5 py-2.5 text-sindoor-dark"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
