import { WhatsappIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Only an https WhatsApp channel/chat URL is ever rendered as a link (scheme + host allow-list). */
function safeWhatsappUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && ["whatsapp.com", "www.whatsapp.com", "wa.me", "chat.whatsapp.com"].includes(u.hostname) ? u.toString() : null;
  } catch {
    return null;
  }
}

/** WhatsAppBand (§3): green gradient band, icon, title (head 30, white), sub, white pill button. */
export function WhatsAppBand({ title, sub, cta, url, notSet }: { title: string; sub: string; cta: string; url: string | null; notSet: string }) {
  const href = safeWhatsappUrl(url);
  return (
    <div className="flex flex-col items-start gap-5 rounded-3xl bg-linear-135 from-whatsapp-band to-whatsapp-deep px-6 py-7 text-white sm:flex-row sm:items-center sm:gap-[30px] sm:px-10 sm:py-[34px]">
      <Icon icon={WhatsappIcon} size={54} strokeWidth={1.6} />
      <div>
        <h3 className="font-head text-[22px] font-bold leading-snug sm:text-[30px]">{title}</h3>
        <p className="mt-1.5 text-[15px] text-[#cdebd9] sm:text-[16px]">{sub}</p>
      </div>
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "white", size: "lg" }), "sm:ml-auto")}>
          {cta}
        </a>
      ) : (
        <span aria-disabled="true" title={notSet} className={cn(buttonVariants({ variant: "white", size: "lg" }), "sm:ml-auto")}>
          {cta}
        </span>
      )}
    </div>
  );
}

/** Floating WhatsApp button on all pages (GLB-04). `inline` renders it in place (component gallery). */
export function WhatsAppFab({ label, url, inline = false, notSet }: { label: string; url: string | null; inline?: boolean; notSet: string }) {
  const href = safeWhatsappUrl(url);
  const cls = cn(
    "flex size-[58px] items-center justify-center rounded-full bg-whatsapp text-white shadow-[0_10px_24px_-8px_rgb(0_0_0/0.4)]",
    inline ? "relative" : "fixed bottom-24 right-4 z-30 lg:bottom-8 lg:right-8",
  );
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={cls}>
      <Icon icon={WhatsappIcon} size={28} />
    </a>
  ) : (
    <span role="img" aria-label={`${label} — ${notSet}`} title={notSet} className={cn(cls, "opacity-80")}>
      <Icon icon={WhatsappIcon} size={28} />
    </span>
  );
}
