import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/icon";
import { DeleteAccount, ExportLinks, ProfileForm } from "@/components/khata/my-data";
import { KhataSignIn, KhataSignOut } from "@/components/khata/khata-sign-in";
import { ReminderSettings } from "@/components/khata/reminder-settings";
import { SankalpBoard } from "@/components/khata/sankalp-board";
import { pathTexts } from "@/content/path";
import { listSankalps } from "@/server/path/sankalp";
import { Frame, privateMeta } from "@/components/pages/tokri";
import { khataText as t } from "@/content/commerce/khata-text";
import { fill } from "@/content/commerce/text";
import { aartiLabels, templeTimings } from "@/content/temple/timings";
import { formatClock } from "@/lib/format";
import { localePath, type Locale } from "@/lib/i18n";
import { commerceContext, currentDevotee, remindersContext } from "@/lib/server/commerce";
import { vapidPublicKey } from "@/lib/server/push";
import { brand, reminderChannels } from "@/lib/site";
import { hasConsent } from "@/server/devotee/consent";
import { maskPhone } from "@/server/devotee/phone";
import { againLinks, khataOverview, type AgainLink } from "@/server/devotee/again";
import { openItems } from "@/server/devotee/rights";
import { getReminderAartis, pushDeviceCount } from "@/server/reminders/reminders";

/**
 * "My khata" (Plan H1–H4, PRD ACC-10…13): overview + "again", reminders, data rights.
 * Personal: never indexed or cached; 404 unless commerce is ready (proxy.ts, then the context).
 */
export const khataMetadata = (locale: Locale): Metadata => privateMeta(locale, t.title[locale]);
export const yaadMetadata = (locale: Locale): Metadata => privateMeta(locale, t.reminders.title[locale]);
export const pathMetadata = (locale: Locale): Metadata => privateMeta(locale, t.sankalp.title[locale]);
export const dataMetadata = (locale: Locale): Metadata => privateMeta(locale, t.data.title[locale]);

function SignInCard({ locale }: { locale: Locale }) {
  return (
    <section className="rd-card grid gap-3 p-5">
      <h2 className="font-head text-[20px] font-bold text-maroon">{t.signInTitle[locale]}</h2>
      <p className="text-[15px] text-rd-ink-2">{t.signInLead[locale]}</p>
      <KhataSignIn locale={locale} termsHref={localePath(locale, "/legal/terms")} privacyHref={localePath(locale, "/legal/privacy")} />
    </section>
  );
}

function Tile({ locale, href, label, all, open }: { locale: Locale; href: string; label: string; all: number; open?: number }) {
  return (
    <Link href={localePath(locale, href)} className="rd-card flex items-center gap-3 p-4 hover:bg-cream-2">
      <span className="flex-1">
        <span className="block font-semibold text-rd-ink">{label}</span>
        <span className="block text-[14.5px] text-rd-ink-2">
          {all === 0 ? t.summary.none[locale] : `${all}${open ? ` · ${open} ${t.summary.open[locale]}` : ""}`}
        </span>
      </span>
      <span className="inline-flex items-center gap-1 text-[14.5px] font-semibold text-sindoor-dark">
        {t.summary.view[locale]}
        <Icon icon={ArrowRight01Icon} size={16} />
      </span>
    </Link>
  );
}

async function HubBody({ locale, searchParams }: { locale: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await commerceContext();
  const devotee = await currentDevotee(ctx);
  if (!devotee) {
    const erased = (await searchParams).hataya === "1";
    return (
      <div className="grid gap-5">
        {erased ? (
          <p role="status" className="rounded-xl bg-[#e9f4ec] px-3.5 py-2.5 text-[15px] text-tulsi">
            {t.data.deleted[locale]}
          </p>
        ) : null}
        <SignInCard locale={locale} />
      </div>
    );
  }
  const f = brand.features;
  const [overview, again] = await Promise.all([khataOverview(ctx.db, devotee.id), againLinks(ctx.db, devotee.id)]);
  const on = (l: AgainLink) => (l.kind === "seva" ? f.sevaBooking : l.kind === "daan" ? f.donations : f.prasadShop);
  const shown = again.filter(on);
  const verb = { seva: t.again.book, daan: t.again.donate, prasad: t.again.order };
  return (
    <div className="grid gap-6">
      <div className="grid gap-3">
        {f.sevaBooking ? <Tile locale={locale} href="/khata/seva" label={t.summary.bookings[locale]} all={overview.bookings.all} open={overview.bookings.open} /> : null}
        {f.donations ? <Tile locale={locale} href="/khata/daan" label={t.summary.donations[locale]} all={overview.donations.all} /> : null}
        {f.prasadShop ? <Tile locale={locale} href="/khata/prasad" label={t.summary.orders[locale]} all={overview.orders.all} open={overview.orders.open} /> : null}
      </div>
      {shown.length > 0 ? (
        <section className="rd-card grid gap-3 p-5" aria-labelledby="again-h">
          <h2 id="again-h" className="font-head text-[20px] font-bold text-maroon">
            {t.again.title[locale]}
          </h2>
          <p className="text-[14.5px] text-rd-muted">{t.again.note[locale]}</p>
          <ul className="grid gap-2">
            {shown.map((l) => (
              <li key={l.href} className="flex flex-wrap items-center justify-between gap-2 border-b border-rd-line pb-2 last:border-b-0">
                <span className="text-[15.5px] text-rd-ink">{locale === "hi" ? l.titleHi : l.titleEn}</span>
                <Link href={localePath(locale, l.href)} className="inline-flex min-h-11 items-center font-semibold text-sindoor-dark underline">
                  {verb[l.kind][locale]}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="rd-card p-5">
        <KhataSignOut locale={locale} masked={maskPhone(devotee.phone)} />
      </section>
    </div>
  );
}

export function KhataHubPage({ locale, searchParams }: { locale: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Frame locale={locale} path="/khata" title={t.title[locale]} lead={t.description[locale]}>
      <HubBody locale={locale} searchParams={searchParams} />
    </Frame>
  );
}

async function YaadBody({ locale }: { locale: Locale }) {
  const ctx = await remindersContext();
  const devotee = await currentDevotee(ctx);
  if (!devotee) return <SignInCard locale={locale} />;
  const channels = reminderChannels(process.env);
  const [chosen, emailOn, devices] = await Promise.all([getReminderAartis(ctx.db, devotee.id), hasConsent(ctx.db, devotee.id, "aarti_email"), pushDeviceCount(ctx.db, devotee.id)]);
  const aartis = templeTimings.base.aarti.map((a) => ({ id: a.id, time: formatClock(a.time), label: aartiLabels[a.id]?.[locale] ?? a.id }));
  return (
    <section className="rd-card p-5">
      <ReminderSettings
        locale={locale}
        aartis={aartis}
        chosen={chosen}
        channels={channels}
        emailOn={emailOn}
        hasEmail={Boolean(devotee.email)}
        pushKey={channels.push ? vapidPublicKey() : null}
        devices={devices}
      />
    </section>
  );
}

export function KhataYaadPage({ locale }: { locale: Locale }) {
  return (
    <Frame locale={locale} path="/khata/yaad" title={t.reminders.title[locale]} lead={t.reminders.description[locale]}>
      <YaadBody locale={locale} />
    </Frame>
  );
}

async function DataBody({ locale }: { locale: Locale }) {
  const ctx = await commerceContext();
  const devotee = await currentDevotee(ctx);
  if (!devotee) return <SignInCard locale={locale} />;
  const open = await openItems(ctx.db, devotee.id, new Date());
  const blocked = open.bookings + open.orders + open.checkouts > 0;
  return (
    <div className="grid gap-5">
      <section className="rd-card grid gap-3 p-5" aria-labelledby="profile-h">
        <h2 id="profile-h" className="font-head text-[20px] font-bold text-maroon">
          {t.data.profile[locale]}
        </h2>
        <ProfileForm locale={locale} name={devotee.name ?? ""} email={devotee.email ?? ""} phone={maskPhone(devotee.phone)} />
      </section>
      <section className="rd-card grid gap-3 p-5" aria-labelledby="export-h">
        <h2 id="export-h" className="font-head text-[20px] font-bold text-maroon">
          {t.data.exportTitle[locale]}
        </h2>
        <p className="text-[15px] leading-[1.6] text-rd-ink-2">{t.data.exportLead[locale]}</p>
        <ExportLinks locale={locale} base="/khata/data/export" />
      </section>
      <section className="rd-card grid gap-3 p-5" aria-labelledby="delete-h">
        <h2 id="delete-h" className="font-head text-[20px] font-bold text-maroon">
          {t.data.deleteTitle[locale]}
        </h2>
        <p className="text-[15px] leading-[1.6] text-rd-ink-2">{t.data.deleteLead[locale]}</p>
        {blocked ? (
          <p role="status" className="rounded-xl bg-peach px-3.5 py-2.5 text-[15px] text-sindoor-dark">
            {fill(t.errors.open[locale], { b: open.bookings, o: open.orders, c: open.checkouts })} {t.data.deleteOpen[locale]}
          </p>
        ) : (
          <DeleteAccount locale={locale} />
        )}
      </section>
      <p className="text-[14.5px] text-rd-ink-2">
        {t.data.otherRights[locale]}{" "}
        <Link href={localePath(locale, "/legal/grievance")} className="font-semibold text-sindoor-dark underline">
          {t.data.grievance[locale]}
        </Link>
      </p>
    </div>
  );
}

export function KhataDataPage({ locale }: { locale: Locale }) {
  return (
    <Frame locale={locale} path="/khata/data" title={t.data.title[locale]} lead={t.data.description[locale]}>
      <DataBody locale={locale} />
    </Frame>
  );
}

async function PathBody({ locale, searchParams }: { locale: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const ctx = await commerceContext();
  const devotee = await currentDevotee(ctx);
  if (!devotee) return <SignInCard locale={locale} />;
  const [{ open, done }, q] = await Promise.all([listSankalps(ctx.db, devotee.id), searchParams]);
  const plain = (r: { id: string; pathSlug: string; goal: number; count: number; completedAt: Date | null }) => ({ ...r, completedAt: r.completedAt?.toISOString() ?? null });
  return (
    <SankalpBoard
      locale={locale}
      paths={pathTexts.map((p) => ({ slug: p.slug, title: p.title[locale] }))}
      open={open.map(plain)}
      done={done.map(plain)}
      preselect={typeof q.path === "string" ? q.path : null}
    />
  );
}

/** Plan I (PRD PATH-04, P2): path sankalps synced to the account. */
export function KhataPathPage({ locale, searchParams }: { locale: Locale; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Frame locale={locale} path="/khata/path" title={t.sankalp.title[locale]} lead={t.sankalp.description[locale]}>
      <PathBody locale={locale} searchParams={searchParams} />
    </Frame>
  );
}
