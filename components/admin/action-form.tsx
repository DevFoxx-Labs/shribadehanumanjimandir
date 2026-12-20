"use client";

import { useActionState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type ActionState = { ok: boolean; message: string; at: number } | null;

/**
 * A server-action form with its result shown below it (role=status / role=alert). The fields
 * are re-mounted after a success, so the form clears. No native confirm()/alert().
 */
export function ActionForm({
  action,
  submit,
  children,
  variant = "primary",
  className,
}: {
  action: (state: ActionState, data: FormData) => Promise<ActionState>;
  submit: string;
  children?: ReactNode;
  variant?: "primary" | "quiet";
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={cn("grid gap-4", className)}>
      <div key={state?.ok ? state.at : "form"} className="contents">
        {children}
      </div>
      <button
        type="submit"
        disabled={pending}
        className={cn(
          "min-h-12 rounded-full px-5 text-[16px] font-semibold transition-colors disabled:opacity-60",
          variant === "primary" ? "bg-sindoor text-white hover:bg-sindoor-dark" : "border border-rd-line bg-white text-sindoor-dark hover:bg-cream-2",
        )}
      >
        {pending ? "भेजा जा रहा है… · Sending…" : submit}
      </button>
      {state ? (
        <p role={state.ok ? "status" : "alert"} className={cn("rounded-xl px-3.5 py-2.5 text-[15px]", state.ok ? "bg-[#e9f4ec] text-tulsi" : "bg-peach text-sindoor-dark")}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
