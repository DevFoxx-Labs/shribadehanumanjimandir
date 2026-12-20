import { Alert02Icon, InformationCircleIcon, UserGroupIcon } from "@hugeicons/core-free-icons";
import { Icon } from "@/components/icon";
import { liveText as t } from "@/content/temple/live";
import { getCrowd, getNotices, getShringar } from "@/lib/data/public";
import { formatIstTime, formatLongDate } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Staff-published live information (Plan C5). Each piece reads a cached, tagged getter, so
 * the page stays static and refreshes when staff publish. Nothing renders when there is
 * nothing to say (no empty boxes, no layout shift on pages without notices).
 */
export async function NoticeBar({ locale }: { locale: Locale }) {
  const notices = await getNotices();
  if (!notices.length) return null;
  return (
    <section aria-label={t.notices[locale]} className="border-b border-gold/40 bg-peach">
      <ul className="mx-auto grid max-w-[1180px] gap-1.5 px-4 py-2.5 xl:px-0">
        {notices.map((n) => (
          <li key={n.id} className="flex items-start gap-2 text-[15px] leading-[1.5] text-rd-ink">
            <Icon icon={n.level === "info" ? InformationCircleIcon : Alert02Icon} size={18} className={cn("mt-0.5 shrink-0", n.level === "urgent" ? "text-sindoor-dark" : "text-maroon")} />
            <p>
              <strong className={cn("font-semibold", n.level === "urgent" ? "text-sindoor-dark" : "text-maroon")}>{t.levels[n.level][locale]}:</strong> {n.text[locale]}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export async function CrowdBadge({ locale, className }: { locale: Locale; className?: string }) {
  const crowd = await getCrowd();
  if (!crowd) return null;
  const tone = crowd.level === "low" ? "bg-[#e9f4ec] text-tulsi" : crowd.level === "moderate" ? "bg-cream-2 text-rd-ink-2" : "bg-peach text-sindoor-dark";
  return (
    <p className={cn("inline-flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-full px-3.5 py-1.5 text-[14px] font-semibold", tone, className)}>
      <Icon icon={UserGroupIcon} size={16} />
      {t.crowd.title[locale]}: {t.crowd[crowd.level][locale]}
      <span className="font-normal opacity-80">
        · {t.crowd.updated[locale]} {formatIstTime(new Date(crowd.at))}
      </span>
    </p>
  );
}

export async function ShringarPanel({ locale, className }: { locale: Locale; className?: string }) {
  const photo = await getShringar();
  if (!photo) return null;
  const src = (w: number) => `/media/${photo.key}-${w}.webp`;
  return (
    <figure className={cn("rd-card overflow-hidden", className)}>
      {/* Our own media route (same origin); sized from the stored dimensions so nothing shifts. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- the srcset is our pre-sized WebP files; next/image would re-process them */}
      <img
        src={src(600)}
        srcSet={`${src(600)} 600w, ${src(1200)} 1200w`}
        sizes="(min-width: 1024px) 560px, 100vw"
        width={photo.width}
        height={photo.height}
        loading="lazy"
        decoding="async"
        alt={t.shringar.alt[locale]}
        className="h-auto w-full object-cover"
      />
      <figcaption className="px-4 py-3 text-[14.5px] text-rd-ink-2">
        <strong className="font-head text-maroon">{t.shringar.of[locale]}</strong> · {formatLongDate(new Date(`${photo.forDate}T12:00:00+05:30`), locale, false)}
      </figcaption>
    </figure>
  );
}
