import { Clock01Icon, Fire03Icon, Notification03Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { LivePlayer } from "@/components/live/live-player";
import { SitePage } from "@/components/ramdoot/site-page";
import { TempleNow } from "@/components/ramdoot/temple-now";
import { livePageText as t } from "@/content/commerce/khata-text";
import { planDarshan } from "@/content/temple/home";
import { aartiLabels, templeTimings } from "@/content/temple/timings";
import { getLiveStream, getTimingConfig } from "@/lib/data/public";
import { formatClock, formatRange } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n";
import { pageMeta } from "@/lib/seo";
import { remindersReady } from "@/lib/site";

const PATH = "/live";

export function liveMetadata(locale: Locale): Metadata {
  return pageMeta({ locale, path: PATH, title: t.title[locale], description: t.description[locale] });
}

/**
 * लाइव दर्शन (Plan H5, PRD DARSHAN-12). Static: the stream ID and the timings come from cached
 * getters, and the clock status resolves in the browser (TempleNow). The player is a facade:
 * YouTube loads only after a tap. 404 unless FEATURE_LIVE_DARSHAN (proxy.ts).
 */
export async function LivePage({ locale }: { locale: Locale }) {
  const [live, config] = await Promise.all([getLiveStream(), getTimingConfig()]);
  return (
    <SitePage locale={locale} path={PATH} active="live">
      <section className="bg-linear-to-br from-maroon-dark via-maroon to-maroon-dark px-4 py-8 text-center text-on-dark sm:py-10">
        <h1 className="font-head text-[30px] font-bold text-gold-light sm:text-[38px]">{t.title[locale]}</h1>
        <p className="mx-auto mt-2 max-w-[560px] text-[16px] leading-[1.6]">{t.description[locale]}</p>
      </section>
      <div className="mx-auto grid w-full max-w-[960px] gap-6 px-4 py-8">
        <LivePlayer locale={locale} embed={live.embed} />
        {live.note ? <p className="rd-card p-4 text-[15.5px] text-rd-ink">{live.note[locale]}</p> : null}
        <section aria-labelledby="schedule-h" className="rd-card grid gap-4 p-5 sm:p-7">
          <h2 id="schedule-h" className="flex items-center gap-3 font-head text-[22px] font-bold text-maroon">
            <Icon icon={Clock01Icon} size={24} className="text-saffron" />
            {t.schedule[locale]}
          </h2>
          <TempleNow locale={locale} labels={planDarshan.status} detailed config={config} />
          <div className="grid gap-4 border-t border-rd-line pt-4 sm:grid-cols-2">
            <div>
              {templeTimings.base.darshan.map((s) => (
                <p key={s.id} className="font-head text-[20px] font-bold text-sindoor-dark">
                  {formatRange(s.start, s.end)}
                </p>
              ))}
            </div>
            <dl className="grid gap-1.5">
              {templeTimings.base.aarti.map((a) => (
                <div key={a.id} className="flex items-baseline justify-between gap-3">
                  <dt className="flex items-center gap-2 text-rd-ink-2">
                    <Icon icon={Fire03Icon} size={18} className="text-saffron" />
                    {aartiLabels[a.id]?.[locale] ?? a.id}
                  </dt>
                  <dd className="font-head text-[19px] font-bold text-sindoor-dark">{formatClock(a.time)}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            {remindersReady(process.env) ? (
              <a href={localePath(locale, "/khata/yaad")} className="inline-flex min-h-11 items-center gap-2 font-semibold text-sindoor-dark underline">
                <Icon icon={Notification03Icon} size={20} />
                {t.reminders[locale]}
              </a>
            ) : null}
            <Link href={localePath(locale, "/darshan")} className="inline-flex min-h-11 items-center font-semibold text-sindoor-dark underline">
              {t.fullDetails[locale]}
            </Link>
          </div>
        </section>
      </div>
    </SitePage>
  );
}
