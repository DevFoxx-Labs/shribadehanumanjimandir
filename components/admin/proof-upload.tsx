"use client";

import { Upload04Icon } from "@hugeicons/core-free-icons";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { completeProofUploadAction, startProofUploadAction } from "@/app/admin/seva/actions";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/utils";

/**
 * Proof upload (Plan E3): the file goes straight from this browser to the private bucket with a
 * 15-minute presigned PUT, then the server checks it (size, type, first bytes) and sends it to
 * the devotees. Batch (all of the day's normal bookings) or one premium booking.
 */
export function ProofUpload({ sevaId, date, bookingId, accept, label }: { sevaId: string; date: string; bookingId?: string; accept: string; label: string }) {
  const router = useRouter();
  const id = useId();
  const [state, setState] = useState<{ busy: boolean; pct: number; msg: string | null; ok: boolean }>({ busy: false, pct: 0, msg: null, ok: false });

  async function upload(file: File) {
    setState({ busy: true, pct: 0, msg: null, ok: false });
    const start = await startProofUploadAction({ sevaId, date, bookingId, contentType: file.type, sizeBytes: file.size });
    if (!start.ok) return setState({ busy: false, pct: 0, msg: start.message, ok: false });
    const put = await new Promise<boolean>((resolve) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", start.url);
      xhr.setRequestHeader("Content-Type", start.contentType);
      xhr.upload.onprogress = (e) => e.lengthComputable && setState((s) => ({ ...s, pct: Math.round((e.loaded / e.total) * 100) }));
      xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
      xhr.onerror = () => resolve(false);
      xhr.send(file);
    });
    if (!put) return setState({ busy: false, pct: 0, msg: "अपलोड नहीं हुआ (नेटवर्क या भंडार) · Upload failed (network or storage)", ok: false });
    const done = await completeProofUploadAction(start.proofId);
    setState({ busy: false, pct: 100, msg: done?.message ?? "", ok: !!done?.ok });
    if (done?.ok) router.refresh();
  }

  return (
    <div className="grid gap-2 print:hidden">
      <label htmlFor={id} className={cn("inline-flex min-h-12 w-fit cursor-pointer items-center gap-2 rounded-full border border-rd-line bg-white px-5 font-semibold text-sindoor-dark hover:bg-cream-2", state.busy && "pointer-events-none opacity-60")}>
        <Icon icon={Upload04Icon} size={18} />
        {state.busy ? `${state.pct}%` : label}
      </label>
      <input
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        disabled={state.busy}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void upload(f);
        }}
      />
      {state.msg ? (
        <p role={state.ok ? "status" : "alert"} className={cn("rounded-xl px-3.5 py-2.5 text-[15px]", state.ok ? "bg-[#e9f4ec] text-tulsi" : "bg-peach text-sindoor-dark")}>
          {state.msg}
        </p>
      ) : null}
    </div>
  );
}

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex min-h-12 w-fit items-center gap-2 rounded-full border border-rd-line bg-white px-5 font-semibold text-sindoor-dark print:hidden">
      छापें · Print
    </button>
  );
}
