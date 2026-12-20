import { Art } from "@/components/ramdoot/art";
import type { ArtId } from "@/content/ramdoot/art";
import type { ArtTone } from "@/content/ramdoot/demo";
import type { Locale } from "@/lib/i18n";

/** Gallery (§3): bento — 1 big (2 rows) + 4 small, 16 px radius, captions on a dark translucent pill. Lightbox in M3. */
export function Gallery({ items, locale }: { items: { id: string; tone: ArtTone; piece?: ArtId; caption: string }[]; locale: Locale }) {
  return (
    <ul className="grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_1fr] md:grid-rows-[200px_200px]">
      {items.slice(0, 5).map((it, i) => (
        <li key={it.id} className={i === 0 ? "col-span-2 h-[240px] md:col-span-1 md:row-span-2 md:h-auto" : "h-[140px] md:h-auto"}>
          <Art tone={it.tone} piece={it.piece} locale={locale} caption={it.caption} className="h-full" sizes={i === 0 ? "(min-width: 768px) 600px, 100vw" : "(min-width: 768px) 300px, 50vw"} />
        </li>
      ))}
    </ul>
  );
}
