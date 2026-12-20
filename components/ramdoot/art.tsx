import Image from "next/image";
import { art, type ArtId } from "@/content/ramdoot/art";
import type { ArtTone } from "@/content/ramdoot/demo";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/*
 * Art slot (DESIGN.md §5).
 * - With `piece`: the owner's artwork via next/image (AVIF/WebP srcset, lazy unless
 *   `priority`), cropped with the piece's focus point so the face stays in frame, and a
 *   "कलाकृति" label because it is AI art.
 * - Without: a respectful abstract placeholder (warm gradient + halo, never a drawn deity)
 *   for slots that still need real photos / Ram Darbar art. Never ship placeholders.
 */

const tones: Record<ArtTone, string> = {
  sindoor: "bg-[radial-gradient(circle_at_50%_38%,#f6b13c_0,#d9531e_32%,#6e1e14_72%,#3a1a0e_100%)]",
  maroon: "bg-[radial-gradient(circle_at_50%_40%,#c8962e_0,#6e1e14_45%,#2e1609_100%)]",
  dusk: "bg-[linear-gradient(180deg,#f28c28_0,#d9531e_45%,#4a120b_100%)]",
  night: "bg-[radial-gradient(circle_at_50%_55%,#f6b13c_0,#b23d10_14%,#2e1609_48%,#1d0d05_100%)]",
  river: "bg-[linear-gradient(180deg,#f6b13c_0,#d9531e_48%,#2e5e8c_52%,#1b3a57_100%)]",
};

const artLabel: Record<Locale, string> = { hi: "कलाकृति", en: "Artwork" };

export function Art({
  tone = "sindoor",
  piece,
  locale = "hi",
  caption,
  className,
  rounded = "rounded-[16px]",
  sizes = "(min-width: 1024px) 33vw, 100vw",
  priority = false,
  showLabel = true,
}: {
  tone?: ArtTone;
  piece?: ArtId;
  locale?: Locale;
  /** Visible caption pill; pass null for none. */
  caption?: string | null;
  className?: string;
  rounded?: string;
  sizes?: string;
  /** LCP image only (hero): eager + fetchpriority high, never lazy. */
  priority?: boolean;
  /** "कलाकृति" tag on AI artwork (hide only where the slot already says so). */
  showLabel?: boolean;
}) {
  if (piece) {
    const p = art[piece];
    const label = caption ? `${artLabel[locale]} · ${caption}` : showLabel ? artLabel[locale] : null;
    return (
      <div className={cn("relative isolate overflow-hidden bg-brown", rounded, className)}>
        <Image
          src={p.src}
          alt={p.alt[locale]}
          fill
          sizes={sizes}
          priority={priority}
          placeholder={priority ? "empty" : "blur"}
          className="object-cover"
          style={{ objectPosition: p.focus }}
        />
        {label ? (
          <span className="absolute bottom-2.5 left-3 z-10 rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-medium text-[rgb(255_240_220/0.85)]">{label}</span>
        ) : null}
      </div>
    );
  }
  return (
    <div className={cn("relative isolate overflow-hidden", rounded, tones[tone], className)} role="img" aria-label={caption ?? undefined} aria-hidden={caption ? undefined : true}>
      <span aria-hidden className="absolute left-1/2 top-[42%] -z-10 aspect-square w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-gold-light/45 shadow-[0_0_60px_10px_rgb(246_177_60/0.25)]" />
      {caption ? (
        <span className="absolute bottom-2.5 left-3 z-10 rounded-full bg-black/30 px-2 py-0.5 text-[11px] font-medium text-[rgb(255_240_220/0.8)]">{caption}</span>
      ) : null}
    </div>
  );
}
