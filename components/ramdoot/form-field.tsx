import { useId, type ComponentProps } from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-[12px] border-[1.5px] border-rd-line bg-white px-3.5 text-[16px] font-medium text-rd-ink placeholder:text-rd-muted transition-colors focus:border-sindoor focus:outline-none focus-visible:ring-4 focus-visible:ring-sindoor/15 aria-invalid:border-[#c0392b]";

type Common = { label: string; hint?: string; error?: string; required?: boolean; className?: string };

/** Form field (§3): 46 px control, 12 px radius, 1.5 px line border, 13.5 px 600 label above. 16 px text avoids iOS zoom. */
export function TextField({ label, hint, error, required, className, ...input }: Common & Omit<ComponentProps<"input">, "className">) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13.5px] font-semibold text-rd-ink-2">
        {label}
        {required ? <span aria-hidden> *</span> : null}
      </label>
      <input id={id} required={required} aria-invalid={error ? true : undefined} aria-describedby={describedBy} className={cn(control, "h-[46px]")} {...input} />
      {hint ? <p id={`${id}-hint`} className="mt-1 text-[12.5px] text-rd-muted">{hint}</p> : null}
      {error ? <p id={`${id}-err`} className="mt-1 text-[12.5px] font-medium text-[#a8321f]">{error}</p> : null}
    </div>
  );
}

export function TextAreaField({ label, hint, required, className, ...input }: Common & Omit<ComponentProps<"textarea">, "className">) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13.5px] font-semibold text-rd-ink-2">
        {label}
        {required ? <span aria-hidden> *</span> : null}
      </label>
      <textarea id={id} required={required} aria-describedby={hint ? `${id}-hint` : undefined} className={cn(control, "min-h-[84px] py-3")} {...input} />
      {hint ? <p id={`${id}-hint`} className="mt-1 text-[12.5px] text-rd-muted">{hint}</p> : null}
    </div>
  );
}
