import { ArrowRight02Icon, Calendar03Icon, Location01Icon, UserGroupIcon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icon";
import { MySignUps, SignUpForm, type MySignUp } from "@/components/events/sign-up";
import { KhataSignIn } from "@/components/khata/khata-sign-in";
import { Frame, privateMeta } from "@/components/pages/tokri";
import { NavLink } from "@/components/ramdoot/nav-link";
import { Invocation } from "@/components/ramdoot/page-blocks";
import { PageHero } from "@/components/ramdoot/page-hero";
import { SitePage } from "@/components/ramdoot/site-page";
import { JsonLd, pageGraph } from "@/components/seo/json-ld";
import { karyakramText as t } from "@/content/temple/karyakram";
import { pictures } from "@/content/temple/images";
import { fill } from "@/content/commerce/text";
import { getPublicEvents } from "@/lib/data/public";
import { getMessages, localePath, type Locale } from "@/lib/i18n";
import { currentDevotee, eventsContext } from "@/lib/server/commerce";
import { pageMeta } from "@/lib/seo";
import { myRegistrations, openEventBySlug, type PublicEvent } from "@/server/events/events";

const PATH = "/karyakram";

export const karyakramMetadata = (locale: Locale): Metadata => pageMeta({ locale, path: PATH, title: t.meta.title[locale], description: t.meta.description[locale] });
export const eventMetadata = (locale: Locale): Metadata => privateMeta(locale, t.signUp.title[locale]);
export const myKaryakramMetadata = (locale: Locale): Metadata => privateMeta(locale, t.account.title[locale]);

export function whenText(e: Pick<PublicEvent, "startsAt" | "endsAt">, locale: Locale): string {
  const f = (iso: string, withDate: boolean) =>
    new Intl.DateTimeFormat(locale === "hi" ? "hi-IN" : "en-IN", { ...(withDate ? { weekday: "short", day: "numeric", month: "long", year: "numeric" } : {}), hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }).format(new Date(iso));
  if (!e.endsAt) return f(e.startsAt, true);
  const sameDay = new Date(e.startsAt).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) === new Date(e.endsAt).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return `${f(e.startsAt, true)} – ${f(e.endsAt, !sameDay)}`;
}

function Facts({ e, locale }: { e: PublicEvent; locale: Locale }) {
  return (
    <dl className="grid gap-1.5 text-[15px] text-rd-ink-2">
      <div className="flex gap-2">
        <Icon icon={Calendar03Icon} size={18} className="mt-0.5 shrink-0 text-saffron" />
        <dt className="sr-only">{t.when[locale]}</dt>
        <dd>{whenText(e, locale)}</dd>
      </div>
      {e.place ? (
        <div className="flex gap-2">
          <Icon icon={Location01Icon} size={18} className="mt-0.5 shrink-0 text-saffron" />
          <dt className="sr-only">{t.where[locale]}</dt>
          <dd>{e.place[locale]}</dd>
        </div>
      ) : null}
      <div className="flex gap-2">
        <Icon icon={UserGroupIcon} size={18} className="mt-0.5 shrink-0 text-saffron" />
        <dt className="sr-only">{t.places[locale]}</dt>
        <dd>
          {t.kind[e.kind][locale]} · {t.free[locale]} · {t.places[locale]}: {e.capacity}
        </dd>
      </div>
    </dl>
  );
}

/**
 * सेवा व आयोजन पंजीकरण (Plan I batch 2, PRD UTSAV-13): open sign-ups, static and cached (staff
 * changes regenerate it). No seat counts here: they are read live on each sign-up page.
 * 404 unless FEATURE_EVENTS + sign-in are ready (proxy.ts).
 */
export async function KaryakramPage({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const list = await getPublicEvents();
  const crumbs = [{ name: t.meta.title[locale], path: PATH }];
  return (
    <SitePage locale={locale} path={PATH} active="utsav">
      <JsonLd data={pageGraph(locale, m.nav.home, crumbs)} />
      <PageHero locale={locale} m={m} title={t.meta.title[locale]} lead={t.lead[locale]} image={{ src: pictures.gate.src, alt: pictures.gate.alt[locale] }} crumbs={crumbs} />
      <section aria-label={t.meta.title[locale]} className="mx-auto max-w-[1180px] px-4 pt-10 xl:px-0">
        {list.length === 0 ? <p className="rd-card p-6 text-center text-[16px] text-rd-ink-2">{t.none[locale]}</p> : null}
        <ul className="grid gap-4 md:grid-cols-2">
          {list.map((e) => (
            <li key={e.slug} className="rd-card grid content-start gap-3 p-5 sm:p-6">
              <h2 className="font-head text-[22px] font-bold text-maroon">{e.title[locale]}</h2>
              <Facts e={e} locale={locale} />
              <p className="line-clamp-3 text-[15px] leading-[1.6] text-rd-ink-2">{e.description[locale]}</p>
              <a href={localePath(locale, `${PATH}/${e.slug}`)} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-sindoor-dark underline">
                {t.view[locale]}
                <Icon icon={ArrowRight02Icon} size={17} />
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[14px] text-rd-muted">{t.signUp.note[locale]}</p>
      </section>
      <Invocation text={m.jaiShriHanuman} />
    </SitePage>
  );
}

function SignInCard({ locale }: { locale: Locale }) {
  return (
    <div className="grid gap-3">
      <p className="text-[15px] text-rd-ink-2">{t.signUp.signInLead[locale]}</p>
      <KhataSignIn locale={locale} termsHref={localePath(locale, "/legal/terms")} privacyHref={localePath(locale, "/legal/privacy")} />
    </div>
  );
}

async function EventBody({ locale, params }: { locale: Locale; params: Promise<{ slug: string }> }) {
  const ctx = await eventsContext();
  const { slug } = await params;
  const now = new Date();
  const live = await openEventBySlug(ctx.db, slug, now);
  if (!live) notFound();
  const e = live.event;
  const devotee = await currentDevotee(ctx);
  const mine = devotee ? (await myRegistrations(ctx.db, devotee.id, now)).find((r) => r.event.slug === e.slug && (r.status === "confirmed" || r.status === "waitlisted")) : undefined;
  return (
    <div className="grid gap-5">
      <article className="rd-card grid gap-3 p-5 sm:p-6">
        <h2 className="font-head text-[24px] font-bold text-maroon">{e.title[locale]}</h2>
        <Facts e={e} locale={locale} />
        <p className="text-[14.5px] text-rd-ink-2">
          {t.closes[locale]}: {whenText({ startsAt: e.closesAt, endsAt: null }, locale)}
        </p>
        <p className="whitespace-pre-line text-[15.5px] leading-[1.7] text-rd-ink-2">{e.description[locale]}</p>
        {e.utsavSlug ? (
          <a href={localePath(locale, `/utsav/${e.utsavSlug}`)} className="inline-flex min-h-11 items-center font-semibold text-sindoor-dark underline">
            {t.utsavLink[locale]}
          </a>
        ) : null}
      </article>
      <section aria-labelledby="signup-title" className="rd-card grid gap-3 p-5 sm:p-6">
        <h2 id="signup-title" className="font-head text-[20px] font-bold text-maroon">
          {t.signUp.title[locale]}
        </h2>
        {mine ? (
          <div className="grid gap-2">
            <p role="status" className="rounded-xl bg-[#e9f4ec] px-3.5 py-2.5 text-[15px] text-tulsi">
              {mine.status === "confirmed"
                ? t.signUp.confirmed[locale]
                : `${fill(t.account.status.waitlisted[locale], { n: mine.position ?? "?" })}. ${t.signUp.waitlisted[locale]}`}
            </p>
            <a href={localePath(locale, "/khata/karyakram")} className="inline-flex min-h-11 items-center font-semibold text-sindoor-dark underline">
              {t.signUp.mine[locale]}
            </a>
          </div>
        ) : !live.signUpOpen ? (
          <p className="text-[15px] text-sindoor-dark">{t.signUp.closed[locale]}</p>
        ) : live.seatsLeft <= 0 && live.waitlistLeft <= 0 ? (
          <p className="text-[15px] text-sindoor-dark">{t.signUp.noWaitlist[locale]}</p>
        ) : devotee ? (
          <SignUpForm locale={locale} slug={e.slug} defaultName={devotee.name ?? ""} seatsLeft={live.seatsLeft} waitlistLeft={live.waitlistLeft} />
        ) : (
          <SignInCard locale={locale} />
        )}
        <p className="text-[13.5px] text-rd-muted">{t.signUp.note[locale]}</p>
      </section>
    </div>
  );
}

/** /karyakram/[slug]: one event with live seats and the sign-up (personal: noindex, no-store). */
export function KaryakramEventPage({ locale, params }: { locale: Locale; params: Promise<{ slug: string }> }) {
  return (
    <Frame locale={locale} path={PATH} title={t.meta.title[locale]} lead={t.lead[locale]}>
      <EventBody locale={locale} params={params} />
    </Frame>
  );
}

async function MineBody({ locale }: { locale: Locale }) {
  const ctx = await eventsContext();
  const devotee = await currentDevotee(ctx);
  if (!devotee) return <SignInCard locale={locale} />;
  const rows = await myRegistrations(ctx.db, devotee.id, new Date());
  const items: MySignUp[] = rows.map((r) => ({
    id: r.id,
    status: r.status,
    position: r.position,
    title: locale === "hi" ? r.event.title.hi : r.event.title.en,
    when: whenText(r.event, locale),
    place: r.event.place ? r.event.place[locale] : null,
    cancelReason: r.event.cancelReason,
    canCancel: r.canCancel,
  }));
  return <MySignUps locale={locale} items={items} />;
}

/** /khata/karyakram: the devotee's sign-ups and waitlist places. */
export function KhataKaryakramPage({ locale }: { locale: Locale }) {
  return (
    <Frame locale={locale} path="/khata/karyakram" title={t.account.title[locale]} lead={t.account.description[locale]}>
      <MineBody locale={locale} />
    </Frame>
  );
}

/** Link from /utsav (hidden while events are off: NavLink drops switched-off routes). */
export function KaryakramLink({ locale, className }: { locale: Locale; className?: string }) {
  const m = getMessages(locale);
  return (
    <NavLink route="karyakram" locale={locale} comingSoon={m.comingSoon} className={className}>
      {t.meta.title[locale]}
      <Icon icon={ArrowRight02Icon} size={18} />
    </NavLink>
  );
}
