import { Clock01Icon, FireIcon, HelpCircleIcon, InformationCircleIcon, Sun03Icon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon";
import { AudioBar } from "@/components/ramdoot/audio-bar";
import { Art } from "@/components/ramdoot/art";
import { MantraStrip, Section, StatsBand, Ticker } from "@/components/ramdoot/bands";
import { BottomTabBar } from "@/components/ramdoot/bottom-tab-bar";
import { BrandLockup } from "@/components/ramdoot/brand-mark";
import { ArticleCard, AudioCard, FestivalCard } from "@/components/ramdoot/cards";
import { BookingDemo, ReaderDemo, SevaDayPickerDemo } from "@/components/ramdoot/demos";
import { Image01Icon, UserCheck01Icon, Video01Icon } from "@hugeicons/core-free-icons";
import { DonationForm } from "@/components/ramdoot/donation-form";
import { Faq } from "@/components/ramdoot/faq";
import { Footer } from "@/components/ramdoot/footer";
import { Gallery } from "@/components/ramdoot/gallery";
import { Header } from "@/components/ramdoot/header";
import { LivePlayer } from "@/components/ramdoot/live-player";
import { OrnateHeading } from "@/components/ramdoot/ornate-heading";
import { CtaBand, PanelCard, SectionNav, TickList } from "@/components/ramdoot/page-blocks";
import { counterPresets, PathCounter } from "@/components/ramdoot/path-counter";
import { RamDarbarBand } from "@/components/ramdoot/ram-darbar-band";
import { SectionHeading } from "@/components/ramdoot/section-heading";
import { SevaCard } from "@/components/ramdoot/seva-card";
import { TempleNow } from "@/components/ramdoot/temple-now";
import { TextSizeControl } from "@/components/ramdoot/text-size-control";
import { TimingCard } from "@/components/ramdoot/timing-card";
import { TodayCard } from "@/components/ramdoot/today-card";
import { TopStrip } from "@/components/ramdoot/top-strip";
import { HowToReach, MapCard } from "@/components/ramdoot/visit";
import { VerseCard } from "@/components/ramdoot/verse-card";
import { WhatsAppBand, WhatsAppFab } from "@/components/ramdoot/whatsapp";
import { Button, buttonVariants } from "@/components/ui/button";
import { planDarshan } from "@/content/temple/home";
import {
  demoArticles,
  demoAudio,
  demoDarbar,
  demoDonation,
  demoFaqs,
  demoFestivals,
  demoGallery,
  demoLive,
  demoMantra,
  demoNotices,
  demoReach,
  demoRules,
  demoSchedule,
  demoSeva,
  demoStats,
  demoStatusSchedule,
  demoVerses,
} from "@/content/ramdoot/demo";
import { formatINR } from "@/lib/format";
import { getMessages, type Locale, type Localized } from "@/lib/i18n";
import { footerColumns } from "@/lib/routes";
import { brand } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Gallery-only labels (developer page). */
const g = {
  h1: { hi: "डिज़ाइन सिस्टम — घटक सूची", en: "Design system — component gallery" },
  intro: {
    hi: "DESIGN.md §3 के सभी घटक, हिन्दी व अंग्रेज़ी में। सभी चित्र, समय, मूल्य व गिनती डेमो हैं — असली जानकारी CMS (M5) से आएगी।",
    en: "Every DESIGN.md §3 component, in Hindi and English. All images, timings, prices and counts are demo values — real data comes from the CMS (M5).",
  },
  devOnly: { hi: "केवल डेवलपर पेज · खोज इंजन से छिपा", en: "Developer page only · hidden from search engines" },
  hero: { hi: "जय श्री राम · जय बजरंगबली", en: "Jai Shri Ram · Jai Bajrangbali" },
  heroSub: { hi: "श्री हनुमान जी व राम दरबार के दर्शन, आरती, पाठ और सेवा — एक ही स्थान पर।", en: "Darshan, aarti, path and seva of Shri Hanuman ji and the Ram Darbar — in one place." },
  heroCap: { hi: "कलाकृति · मंदिर की अनुमति से असली दर्शन फ़ोटो मिलने पर यहाँ लगेगी", en: "Artwork · a real darshan photo goes here once the temple permits it" },
  darbarCap: { hi: "प्रतिनिधि चित्र · यहाँ श्री राम दरबार की कलाकृति", en: "Representative image · Shri Ram Darbar artwork goes here" },
  tim: { hi: "दैनिक कार्यक्रम", en: "Daily schedule" },
  timT: { hi: "दर्शन व आरती समय", en: "Darshan & aarti timings" },
  seva: { hi: "भक्ति सेवाएँ", en: "Devotional seva" },
  sevaT: { hi: "सेवा, पूजा व प्रसाद", en: "Seva, puja & prasad" },
  sevaL: { hi: "घर बैठे संकल्प, चोला अर्पण, सुंदरकांड पाठ या प्रसाद — आपकी सेवा पूरे विधि-विधान से की जाएगी।", en: "Sankalp from home, chola offering, Sundarkand path or prasad — your seva is done with full rites." },
  audio: { hi: "पाठ व भजन", en: "Path & bhajan" },
  audioT: { hi: "सुनें, पढ़ें और साथ गाएँ", en: "Listen, read and sing along" },
  fest: { hi: "उत्सव कैलेंडर", en: "Festival calendar" },
  festT: { hi: "आगामी पर्व व विशेष दिन", en: "Upcoming festivals & special days" },
  visit: { hi: "यात्रा मार्गदर्शिका", en: "Travel guide" },
  visitT: { hi: "दर्शन की योजना बनाएँ", en: "Plan your darshan" },
  gal: { hi: "दर्शन झलकियाँ", en: "Darshan glimpses" },
  galT: { hi: "फ़ोटो गैलरी", en: "Photo gallery" },
  blog: { hi: "ताज़ा आलेख", en: "Latest articles" },
  blogT: { hi: "भक्ति, कथा व यात्रा लेख", en: "Devotion, katha & travel articles" },
  faq: { hi: "सामान्य प्रश्न", en: "Common questions" },
  faqT: { hi: "भक्तों के प्रश्न", en: "Devotees' questions" },
  waT: { hi: "रोज़ के दर्शन व आरती अपडेट WhatsApp पर", en: "Daily darshan & aarti updates on WhatsApp" },
  waS: { hi: "सुबह का श्रृंगार दर्शन, आरती समय और उत्सव सूचना — सीधे आपके फ़ोन पर।", en: "Morning shringar darshan, aarti times and festival notices — straight to your phone." },
  qa: [
    { id: "live", icon: "live", label: { hi: "लाइव दर्शन", en: "Live darshan" } },
    { id: "booking", icon: "booking", label: { hi: "पूजा बुक करें", en: "Book a puja" } },
    { id: "chalisa", icon: "chalisa", label: { hi: "हनुमान चालीसा", en: "Hanuman Chalisa" } },
    { id: "prasad", icon: "prasad", label: { hi: "प्रसाद मँगाएँ", en: "Order prasad" } },
  ] as const,
  steps: {
    hi: { package: "सेवा पैकेज चुनें", date: "तिथि चुनें", sankalp: "संकल्प विवरण", addons: "अतिरिक्त सेवा", name: "भक्त का नाम", gotra: "गोत्र", family: "परिवार के अन्य नाम", whatsapp: "WhatsApp नंबर", wish: "मनोकामना / संकल्प (वैकल्पिक)", gotraPh: "जैसे — भारद्वाज (वैकल्पिक)", familyPh: "अधिकतम 5 नाम", wishPh: "जैसे — परिवार की सुख-शांति व स्वास्थ्य हेतु", dateRow: "तिथि", devotee: "भक्त", prasadRow: "प्रसाद डिलीवरी" },
    en: { package: "Choose a seva package", date: "Choose a date", sankalp: "Sankalp details", addons: "Add-on seva", name: "Devotee's name", gotra: "Gotra", family: "Other family names", whatsapp: "WhatsApp number", wish: "Wish / sankalp (optional)", gotraPh: "e.g. Bharadwaj (optional)", familyPh: "Up to 5 names", wishPh: "e.g. for the family's peace and health", dateRow: "Date", devotee: "Devotee", prasadRow: "Prasad delivery" },
  },
  booking: { hi: "सेवा बुकिंग (PackageSelector · DatePicker · Form fields · BookingSummary)", en: "Seva booking (PackageSelector · DatePicker · Form fields · BookingSummary)" },
  reader: { hi: "पाठ पढ़ें (ReaderToolbar · VerseCard)", en: "Reading (ReaderToolbar · VerseCard)" },
  side: { hi: "पाठ सहायक (AudioBar · PathCounter)", en: "Path helpers (AudioBar · PathCounter)" },
  mobile: { hi: "मोबाइल (390 px): होम, लाइव दर्शन, पाठ, दान", en: "Mobile (390 px): home, live darshan, path, donate" },
  audioTitle: { hi: "हनुमान चालीसा — पाठ (स्वर: कलाकार का नाम)", en: "Hanuman Chalisa — path (voice: artist name)" },
  audioPos: { hi: "चौपाई 2 पढ़ी जा रही है", en: "Chaupai 2 being read" },
  buttons: { hi: "बटन", en: "Buttons" },
  primary: { hi: "पूरा दर्शन समय", en: "Full darshan timings" },
  outline: { hi: "पूरी गैलरी →", en: "Full gallery →" },
  sizes: { hi: "आकार: 34 / 42 / 52 px", en: "Sizes: 34 / 42 / 52 px" },
};

const L = <T,>(v: Localized<T>, l: Locale) => v[l];

/** A labelled specimen block: component name (dev label, English) above the live component. */
function Specimen({ name, id, children, className }: { name: string; id: string; children: ReactNode; className?: string }) {
  return (
    <section id={id} aria-labelledby={`${id}-label`} className={cn("scroll-mt-4", className)}>
      <p id={`${id}-label`} lang="en" className="mx-auto mb-3 max-w-[1200px] px-4 font-mono text-[12px] font-semibold uppercase tracking-wider text-rd-muted xl:px-0">
        {name}
      </p>
      {children}
    </section>
  );
}

const Contain = ({ children }: { children: ReactNode }) => <div className="mx-auto max-w-[1200px] px-4 xl:px-0">{children}</div>;

function Phone({ children, label }: { children: ReactNode; label: string }) {
  return (
    <figure className="w-full max-w-[390px] shrink-0">
      <div className="flex h-[780px] flex-col overflow-hidden rounded-[32px] border-[10px] border-[#1d0d05] bg-cream">{children}</div>
      <figcaption className="mt-2 text-center text-[13px] font-semibold text-maroon">{label}</figcaption>
    </figure>
  );
}

export function ComponentGallery({ locale, path }: { locale: Locale; path: string }) {
  const m = getMessages(locale);
  const slotLabels = Object.fromEntries(demoSchedule.darshan.map((s) => [s.id, { label: s.label[locale] }]));
  const aartiLabels = Object.fromEntries(demoSchedule.aarti.map((a) => [a.id, { label: a.label[locale], note: a.note[locale] }]));
  const qa = g.qa.map((q) => ({ id: q.id, icon: q.icon, label: q.label[locale] }));
  const trust = { name: brand.trust.legalName[locale], regNo: brand.trust.registrationNo[locale], has80G: brand.trust.has80G };
  const columns = footerColumns(locale, m);
  const donationsOn = brand.features.donations;
  const bookingOn = brand.features.sevaBooking;

  return (
    <>
      <Specimen name="TopStrip" id="top-strip">
        <TopStrip locale={locale} jai={m.stripJai} message={m.stripMessage} />
      </Specimen>
      <Specimen name="Header" id="header" className="mt-6">
        <Header locale={locale} path={path} active="home" />
      </Specimen>

      <main id="main" className="flex-1 pb-6">
        <Contain>
          <div className="pt-8">
            <p lang="en" className="mb-2 inline-flex rounded-full bg-cream-2 px-3 py-1 text-[12.5px] font-semibold text-sindoor-dark">{L(g.devOnly, locale)}</p>
            <h1 className="font-head text-[28px] font-bold leading-[1.25] text-maroon sm:text-[44px] sm:leading-[1.2]">{L(g.h1, locale)}</h1>
            <p className="mt-2 max-w-[760px] text-[16px] text-rd-ink-2 sm:text-[17px]">{L(g.intro, locale)}</p>
            <p lang="hi" className="mt-3 font-sacred text-[20px] text-sindoor-dark">{brand.invocation.hi}</p>
          </div>
        </Contain>

        <Specimen name="Button" id="button" className="mt-10">
          <Contain>
            <div className="rd-card flex flex-wrap items-center gap-3 p-5">
              <Button>{L(g.primary, locale)}</Button>
              <Button variant="outline">{L(g.outline, locale)}</Button>
              <Button variant="gold">{m.donate}</Button>
              <Button size="sm">sm</Button>
              <Button size="lg">lg</Button>
              <Button disabled>{m.comingSoon}</Button>
              <span className="rounded-full bg-whatsapp-deep p-1.5"><Button variant="white" size="sm">{m.whatsapp.join}</Button></span>
              <span className="text-[13px] text-rd-muted">{L(g.sizes, locale)}</span>
            </div>
          </Contain>
        </Specimen>

        <Specimen name="TextSizeControl (light · dark)" id="text-size" className="mt-10">
          <Contain>
            <div className="rd-card flex flex-wrap items-center gap-4 p-5">
              <TextSizeControl label={m.reader.textSize} smaller={m.reader.smaller} larger={m.reader.larger} />
              <span className="rounded-full bg-maroon p-2">
                <TextSizeControl label={m.reader.textSize} smaller={m.reader.smaller} larger={m.reader.larger} tone="dark" />
              </span>
            </div>
          </Contain>
        </Specimen>

        <Specimen name="Hero + TodayCard" id="today-card" className="mt-10">
          <Contain>
            <div className="grid gap-[22px] lg:grid-cols-[1.6fr_1fr]">
              <div className="relative h-[230px] overflow-hidden rounded-[18px] sm:h-[420px] lg:h-[560px] lg:rounded-[22px]">
                <Art piece="heroStormyPeaks" locale={locale} priority showLabel={false} sizes="(min-width: 1024px) 720px, 100vw" className="absolute inset-0" rounded="rounded-none" />
                <div className="absolute inset-x-0 bottom-0 z-10 bg-linear-to-b from-transparent to-[rgb(30_10_4/0.85)] px-4 pb-3 pt-16 sm:px-[30px] sm:pb-[26px] sm:pt-[110px]">
                  <p className="font-head text-[22px] font-bold leading-[1.25] text-on-dark-head sm:text-[40px]">{L(g.hero, locale)}</p>
                  <p className="mt-1.5 hidden text-[17px] text-[#f3dcc0] sm:block">{L(g.heroSub, locale)}</p>
                  <p className="mt-1 text-[11px] text-[rgb(255_240_220/0.75)]">{L(g.heroCap, locale)}</p>
                </div>
              </div>
              <TodayCard schedule={demoStatusSchedule} slotLabels={slotLabels} aartiLabels={aartiLabels} actions={qa} m={m} />
            </div>
          </Contain>
        </Specimen>

        <Specimen name="Ticker" id="ticker" className="mt-10">
          <Ticker label={m.ticker.label} notices={demoNotices.map((n) => n[locale])} />
        </Specimen>
        <Specimen name="StatsBand" id="stats" className="mt-10">
          <StatsBand stats={demoStats.map((s) => ({ value: s.value[locale], label: s.label[locale] }))} />
        </Specimen>
        <Specimen name="MantraStrip" id="mantra" className="mt-10">
          <MantraStrip mantra={demoMantra.text.hi} note={demoMantra.note[locale]} />
        </Specimen>

        <Specimen name="Eyebrow + H2 · TimingCard" id="timing-card" className="mt-10">
          <Section className="py-0! sm:py-0!">
            <SectionHeading eyebrow={L(g.tim, locale)} title={L(g.timT, locale)} />
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              <TimingCard
                kind="darshan"
                title={m.timings.darshanTitle}
                icon={Sun03Icon}
                schedule={demoStatusSchedule}
                nowLabel={m.timings.now}
                rows={demoSchedule.darshan.map((s) => ({ id: s.id, label: s.label[locale], start: s.start, end: s.end }))}
              />
              <TimingCard
                kind="aarti"
                title={m.timings.aartiTitle}
                icon={FireIcon}
                schedule={demoStatusSchedule}
                nowLabel={m.timings.now}
                rows={demoSchedule.aarti.map((a) => ({ id: a.id, label: a.label[locale], start: a.time }))}
              />
            </div>
            <p className="mt-4 flex flex-wrap items-center justify-center gap-2.5 text-center text-[14px] font-medium text-rd-ink-2">
              <Icon icon={InformationCircleIcon} size={16} />
              {m.timings.festivalNote} · <span aria-disabled="true" className="font-semibold text-sindoor">{m.timings.reminder}</span>
            </p>
          </Section>
        </Specimen>

        <Specimen name="SevaCard" id="seva-card" className="mt-14">
          <Section className="py-0! sm:py-0!">
            <SectionHeading eyebrow={L(g.seva, locale)} title={L(g.sevaT, locale)} lead={L(g.sevaL, locale)} />
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {demoSeva.map((s) => (
                <SevaCard
                  key={s.id}
                  icon={s.icon}
                  title={s.title[locale]}
                  body={s.body[locale]}
                  price={s.price ? `${formatINR(s.price)} ${m.seva.from}` : m.seva.anyAmount}
                  cta={s.cta[locale]}
                  popular={"popular" in s && s.popular ? m.seva.popular : undefined}
                  comingSoon={m.comingSoon}
                />
              ))}
            </div>
            <p className="mt-6 text-[14px] text-rd-muted">{locale === "hi" ? "ऑनलाइन बुकिंग चालू होने पर: पूरा कार्ड एक लिंक, प्रमाण/उपस्थिति बैज" : "With online booking on: the whole card is one link, with proof / in-person badges"}</p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SevaCard icon="fire" title={demoSeva[0].title[locale]} body={demoSeva[0].body[locale]} price={`${formatINR(1100)} ${m.seva.from}`} cta={locale === "hi" ? "बुक करें" : "Book"} comingSoon={m.comingSoon} href="#seva-card" badges={[{ icon: Video01Icon, label: locale === "hi" ? "वीडियो प्रमाण" : "Video proof" }, { icon: UserCheck01Icon, label: locale === "hi" ? "उपस्थित होकर भी" : "In person too" }]} />
              <SevaCard icon="book" title={demoSeva[1].title[locale]} body={demoSeva[1].body[locale]} price={`${formatINR(501)} ${m.seva.from}`} cta={locale === "hi" ? "बुक करें" : "Book"} comingSoon={m.comingSoon} href="#seva-card" badges={[{ icon: Image01Icon, label: locale === "hi" ? "फ़ोटो प्रमाण" : "Photo proof" }]} />
            </div>
          </Section>
        </Specimen>

        <Specimen name="SevaDayPicker" id="seva-day-picker" className="mt-14">
          <Contain>
            <SevaDayPickerDemo locale={locale} />
          </Contain>
        </Specimen>

        <Specimen name={L(g.booking, locale)} id="booking" className="mt-14">
          <Contain>
            <BookingDemo locale={locale} m={m} steps={g.steps[locale]} trust={trust} enabled={bookingOn} />
          </Contain>
        </Specimen>

        <Specimen name={L(g.reader, locale)} id="reader" className="mt-14">
          <Contain>
            <div className="grid gap-7 lg:grid-cols-[1fr_330px]">
              <ReaderDemo locale={locale} m={m} />
              <div className="grid content-start gap-4">
                <p lang="en" className="font-mono text-[12px] font-semibold uppercase tracking-wider text-rd-muted">{L(g.side, locale)}</p>
                <AudioBar title={L(g.audioTitle, locale)} position={L(g.audioPos, locale)} elapsed="1:42" duration="9:40" progress={0.18} repeat={11} m={m} />
                <p className="text-[12.5px] text-rd-muted">{m.audio.demoNote}</p>
                <PathCounter goal={11} initial={3} m={m} />
                <PathCounter goal={108} initial={40} m={m} presets={counterPresets} goalLabel={locale === "hi" ? "लक्ष्य" : "Goal"} />
              </div>
            </div>
          </Contain>
        </Specimen>

        <Specimen name="RamDarbarBand" id="ram-darbar" className="mt-14">
          <RamDarbarBand
            eyebrow={demoDarbar.eyebrow[locale]}
            title={demoDarbar.title[locale]}
            body={demoDarbar.body[locale]}
            doha={demoDarbar.doha.hi}
            links={demoDarbar.links.map((l) => l[locale])}
            count={demoDarbar.count}
            countNote={m.darbar.counterNote}
            writeLabel={m.darbar.write}
            artCaption={L(g.darbarCap, locale)}
            comingSoon={m.comingSoon}
          />
        </Specimen>

        <Specimen name="AudioCard" id="audio-card" className="mt-14">
          <Section className="py-0! sm:py-0!">
            <SectionHeading eyebrow={L(g.audio, locale)} title={L(g.audioT, locale)} />
            <div className="mt-8 grid grid-cols-2 gap-3.5 md:grid-cols-3 lg:grid-cols-5">
              {demoAudio.map((a, i) => (
                <AudioCard key={a.id} locale={locale} piece={a.piece} title={a.title[locale]} meta={a.meta[locale]} progress={a.progress} tone={(["sindoor", "maroon", "dusk", "night", "river"] as const)[i]} playLabel={m.audio.play} comingSoon={m.comingSoon} />
              ))}
            </div>
          </Section>
        </Specimen>

        <Specimen name="FestivalCard" id="festival-card" className="mt-14">
          <Section className="py-0! sm:py-0!">
            <SectionHeading eyebrow={L(g.fest, locale)} title={L(g.festT, locale)} />
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {demoFestivals.map((f) => (
                <FestivalCard key={f.id} big={f.big[locale]} sub={f.sub[locale]} title={f.title[locale]} body={f.body[locale]} link={m.festival.details} comingSoon={m.comingSoon} />
              ))}
            </div>
          </Section>
        </Specimen>

        <Specimen name="MapCard + HowToReach" id="visit" className="mt-14">
          <Section className="py-0! sm:py-0!">
            <SectionHeading eyebrow={L(g.visit, locale)} title={L(g.visitT, locale)} />
            <div className="mt-8 grid gap-5 lg:grid-cols-[1.1fr_1fr]">
              <MapCard pinLabel={`${m.visit.pinLabel} (${brand.contact.location[locale]})`} openLabel={m.visit.openMaps} note={m.visit.mapNote} mapsUrl={brand.contact.mapsUrl} notSet={m.comingSoon} />
              <HowToReach
                title={m.visit.howToReach}
                items={demoReach.map((r) => ({ id: r.id, icon: r.icon, label: r.label[locale], value: r.value[locale] }))}
                rulesTitle={m.visit.rules}
                rules={demoRules.map((r) => r[locale])}
              />
            </div>
          </Section>
        </Specimen>

        <Specimen name="Gallery" id="gallery" className="mt-14">
          <Section className="py-0! sm:py-0!">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <SectionHeading align="start" eyebrow={L(g.gal, locale)} title={L(g.galT, locale)} />
              <Button variant="outline" size="sm" disabled>{m.gallery.all}</Button>
            </div>
            <Gallery locale={locale} items={demoGallery.map((it) => ({ id: it.id, tone: it.tone, piece: it.piece, caption: it.caption[locale] }))} />
          </Section>
        </Specimen>

        <Specimen name="ArticleCard" id="article-card" className="mt-14">
          <Section className="py-0! sm:py-0!">
            <SectionHeading eyebrow={L(g.blog, locale)} title={L(g.blogT, locale)} />
            <div className="mt-8 grid gap-[18px] md:grid-cols-3">
              {demoArticles.map((a) => (
                <ArticleCard key={a.id} locale={locale} piece={"piece" in a ? a.piece : undefined} tone={a.tone} category={a.category[locale]} title={a.title[locale]} excerpt={a.excerpt[locale]} author={a.author[locale]} readTime={`${a.minutes} ${m.article.read}`} />
              ))}
            </div>
          </Section>
        </Specimen>

        <Specimen name="OrnateHeading (light · dark) · SectionNav · PanelCard · TickList (tick · cross) · TempleNow (compact · detailed) · CtaBand" id="page-blocks" className="mt-14">
          <Contain>
            <OrnateHeading title={L(planDarshan.title, locale)} lead={L(planDarshan.festivalNote, locale)} />
            <div className="mt-6 rounded-[22px] bg-maroon py-6">
              <OrnateHeading title={L(planDarshan.title, locale)} tone="dark" />
            </div>
          </Contain>
          <SectionNav label="SectionNav" items={[{ id: "page-blocks", label: m.nav.darshan, icon: Clock01Icon }, { id: "faq", label: m.nav.faq, icon: HelpCircleIcon }]} />
          <Contain>
            <div className="mt-6 grid gap-5 lg:grid-cols-2">
              <PanelCard icon={Clock01Icon} title={L(planDarshan.timingsTitle, locale)}>
                <TempleNow locale={locale} labels={planDarshan.status} />
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <TickList items={[L(planDarshan.bestTime[0], locale), L(planDarshan.bestTime[1], locale)]} />
                  <TickList tone="cross" items={[L(planDarshan.festivalNote, locale)]} />
                </div>
              </PanelCard>
              <div className="rd-card p-5">
                <TempleNow locale={locale} labels={planDarshan.status} detailed />
              </div>
            </div>
          </Contain>
          <CtaBand icon={Clock01Icon} title={L(planDarshan.title, locale)} lead={L(planDarshan.festivalNote, locale)}>
            <a href="#page-blocks" className={buttonVariants({ variant: "gold", size: "lg" })}>{m.nav.darshan}</a>
          </CtaBand>
        </Specimen>

        <Specimen name="FAQ · WhatsAppBand" id="faq" className="mt-14">
          <Section className="py-0! sm:py-0!">
            <SectionHeading eyebrow={L(g.faq, locale)} title={L(g.faqT, locale)} />
            <div className="mt-8">
              <Faq items={demoFaqs.map((f) => ({ q: f.q[locale], a: f.a[locale] }))} />
            </div>
            <div className="mt-10 sm:mt-[72px]">
              <WhatsAppBand title={L(g.waT, locale)} sub={L(g.waS, locale)} cta={m.whatsapp.join} url={brand.contact.whatsappChannel} notSet={m.whatsapp.notSet} />
            </div>
            <div className="mt-6 flex items-center gap-3">
              <WhatsAppFab inline label={m.whatsapp.fab} url={brand.contact.whatsappChannel} notSet={m.whatsapp.notSet} />
              <span lang="en" className="font-mono text-[12px] text-rd-muted">WhatsAppFab (fixed on every page)</span>
            </div>
          </Section>
        </Specimen>

        <Specimen name={`${L(g.mobile, locale)} · LivePlayer · DonationForm · AudioBar (docked) · BottomTabBar`} id="mobile" className="mt-14">
          <Contain>
            <div className="flex flex-wrap justify-center gap-6 xl:justify-between">
              <Phone label={`01 ${m.nav.home}`}>
                <div className="flex items-center gap-2.5 border-b border-rd-line bg-paper px-4 py-2.5">
                  <BrandLockup locale={locale} compact />
                </div>
                <div className="flex-1 overflow-hidden px-3.5 py-3">
                  <div className="relative h-[230px] overflow-hidden rounded-[18px]">
                    <Art piece="heroStormyPeaks" locale={locale} showLabel={false} sizes="360px" className="absolute inset-0" rounded="rounded-none" />
                    <p className="absolute inset-x-0 bottom-0 bg-linear-to-b from-transparent to-[rgb(30_10_4/0.85)] px-3.5 pb-3 pt-14 font-head text-[22px] font-bold text-on-dark-head">{L(g.hero, locale)}</p>
                  </div>
                  <div className="mt-3">
                    <TodayCard compact schedule={demoStatusSchedule} slotLabels={slotLabels} aartiLabels={aartiLabels} actions={qa} m={m} />
                  </div>
                  <div className="mt-3">
                    <MantraStrip rounded mantra={demoMantra.text.hi} />
                  </div>
                </div>
                <BottomTabBar inline locale={locale} m={m} active="home" />
              </Phone>

              <Phone label={`02 ${m.nav.live}`}>
                <div className="flex-1 overflow-hidden px-3.5 py-3">
                  <LivePlayer
                    title={demoLive.title[locale]}
                    shringar={demoLive.shringar[locale]}
                    viewers={demoLive.viewers}
                    live={brand.features.liveDarshan}
                    schedule={demoSchedule.aarti.filter((a) => a.id !== "bhog").map((a) => ({ id: a.id, label: a.label[locale], time: a.time }))}
                    currentId="sandhya"
                    m={m}
                  />
                </div>
                <BottomTabBar inline locale={locale} m={m} active="live" />
              </Phone>

              <Phone label={`03 ${m.nav.path}`}>
                <div className="grid flex-1 content-start gap-2.5 overflow-hidden px-3.5 py-3">
                  {demoVerses.slice(1).map((v, i) => (
                    <VerseCardCompact key={v.n} v={v} locale={locale} active={i === 1} m={m} />
                  ))}
                </div>
                <div className="px-2 pb-2">
                  <AudioBar docked title={`${demoAudio[0].title[locale]} · 3 / 11`} position="" elapsed="1:42" duration="9:40" progress={0.2} repeat={11} m={m} />
                </div>
                <BottomTabBar inline locale={locale} m={m} active="path" />
              </Phone>

              <Phone label={`04 ${m.nav.daan}`}>
                <div className="flex-1 overflow-y-auto px-4 pt-3">
                  <DonationForm purposes={demoDonation.purposes.map((p) => ({ id: p.id, label: p.label[locale] }))} amounts={[...demoDonation.amounts]} m={m} enabled={donationsOn} />
                </div>
              </Phone>
            </div>
          </Contain>
        </Specimen>
      </main>

      <Specimen name="Footer" id="footer" className="mt-10">
        <Footer locale={locale} m={m} columns={columns} />
      </Specimen>
      <BottomTabBar locale={locale} m={m} active="home" />
      <WhatsAppFab label={m.whatsapp.fab} url={brand.contact.whatsappChannel} notSet={m.whatsapp.notSet} />
    </>
  );
}

function VerseCardCompact({ v, locale, active, m }: { v: (typeof demoVerses)[number]; locale: Locale; active: boolean; m: ReturnType<typeof getMessages> }) {
  return <VerseCard compact n={v.n - 1} kind={v.kind[locale]} lines={v.text} meaning={v.meaning[locale]} meaningLabel="" active={active} activeLabel={m.timings.now} />;
}
