import { PlayIcon } from "@hugeicons/core-free-icons";
import { Art } from "@/components/ramdoot/art";
import { Icon } from "@/components/icon";
import type { ArtId } from "@/content/ramdoot/art";
import type { ArtTone } from "@/content/ramdoot/demo";
import type { Locale } from "@/lib/i18n";

/** AudioCard (§3): 150 px art thumb, title, meta, play button + progress. Play is wired in M6. */
export function AudioCard({ title, meta, progress, tone, piece, locale, playLabel, comingSoon }: { title: string; meta: string; progress: number; tone: ArtTone; piece?: ArtId; locale: Locale; playLabel: string; comingSoon: string }) {
  return (
    <article className="rd-card p-4">
      <Art tone={tone} piece={piece} locale={locale} className="mb-3 h-[150px]" rounded="rounded-[12px]" sizes="(min-width: 1024px) 220px, 50vw" />
      <h3 className="font-head text-[17px] font-bold leading-snug text-maroon">{title}</h3>
      <small className="block text-[13px] text-rd-muted">{meta}</small>
      <div className="mt-2.5 flex items-center gap-2.5">
        <button type="button" disabled title={comingSoon} aria-label={`${playLabel}: ${title}`} className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-sindoor text-white disabled:opacity-90">
          <Icon icon={PlayIcon} size={16} strokeWidth={2.2} />
        </button>
        <span className="h-1 flex-1 rounded bg-rd-line" aria-hidden>
          <span className="block h-1 rounded bg-sindoor" style={{ width: `${progress * 100}%` }} />
        </span>
      </div>
    </article>
  );
}

/** FestivalCard (§3): sindoor→maroon header with a big tithi/month and a small sub, then body + link. */
export function FestivalCard({ big, sub, title, body, link, comingSoon }: { big: string; sub: string; title: string; body: string; link: string; comingSoon: string }) {
  return (
    <article className="rd-card overflow-hidden">
      <div className="flex items-end justify-between gap-2 bg-linear-135 from-sindoor to-maroon px-[18px] py-4 text-on-dark-head">
        <b className="font-head text-[28px] font-bold leading-none sm:text-[34px]">{big}</b>
        <small className="text-[13px] font-medium">{sub}</small>
      </div>
      <div className="px-[18px] py-4">
        <h3 className="font-head text-[17px] font-bold text-maroon sm:text-[19px]">{title}</h3>
        <p className="mt-1.5 text-[14px] leading-[1.55] text-rd-ink-2">{body}</p>
        <span aria-disabled="true" title={comingSoon} className="mt-2.5 inline-block text-[14px] font-semibold text-sindoor">{link}</span>
      </div>
    </article>
  );
}

/** ArticleCard (§3): 190 px image, category (sindoor), title (head 20), excerpt, author + read time. */
export function ArticleCard({ tone, piece, locale, category, title, excerpt, author, readTime }: { tone: ArtTone; piece?: ArtId; locale: Locale; category: string; title: string; excerpt: string; author: string; readTime: string }) {
  return (
    <article className="rd-card overflow-hidden">
      <Art tone={tone} piece={piece} locale={locale} className="h-[190px]" rounded="rounded-none" sizes="(min-width: 768px) 400px, 100vw" />
      <div className="p-[18px]">
        <small className="text-[12.5px] font-semibold text-sindoor">{category}</small>
        <h3 className="my-1.5 font-head text-[18px] font-bold leading-[1.4] text-maroon sm:text-[20px]">{title}</h3>
        <p className="text-[14.5px] leading-[1.6] text-rd-ink-2">{excerpt}</p>
        <div className="mt-3 flex justify-between gap-3 text-[13px] font-medium text-rd-muted">
          <span>{author}</span>
          <span>{readTime}</span>
        </div>
      </div>
    </article>
  );
}
