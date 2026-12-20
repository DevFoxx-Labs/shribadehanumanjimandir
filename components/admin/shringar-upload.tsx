"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Field, inputClass } from "@/components/admin/ui";

/** Phone-first photo upload: opens the camera, shows progress and the result (no native alert). */
export function ShringarUpload({ today }: { today: string }) {
  const router = useRouter();
  const [state, setState] = useState<{ busy: boolean; ok?: boolean; message?: string }>({ busy: false });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setState({ busy: true });
    try {
      const res = await fetch("/admin/shringar/upload", { method: "POST", body: new FormData(form), credentials: "same-origin" });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.ok) {
        form.reset();
        setState({ busy: false, ok: true, message: "चित्र प्रकाशित · Photo published" });
        router.refresh();
      } else {
        setState({ busy: false, ok: false, message: `नहीं हो पाया · Failed: ${body.error ?? res.status}` });
      }
    } catch {
      setState({ busy: false, ok: false, message: "नेटवर्क त्रुटि · Network error" });
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <Field label="फ़ोटो · Photo" hint="JPEG, PNG, WebP या HEIC, अधिकतम 12 MB · up to 12 MB">
        <input type="file" name="photo" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" capture="environment" required className={`${inputClass} py-2.5`} />
      </Field>
      <Field label="तिथि · Date">
        <input type="date" name="forDate" required defaultValue={today} max={today} className={inputClass} />
      </Field>
      <button type="submit" disabled={state.busy} className="min-h-12 rounded-full bg-sindoor px-5 text-[16px] font-semibold text-white disabled:opacity-60">
        {state.busy ? "अपलोड हो रहा है… · Uploading…" : "प्रकाशित करें · Publish"}
      </button>
      {state.message ? (
        <p role={state.ok ? "status" : "alert"} className={state.ok ? "rounded-xl bg-[#e9f4ec] px-3.5 py-2.5 text-tulsi" : "rounded-xl bg-peach px-3.5 py-2.5 text-sindoor-dark"}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
