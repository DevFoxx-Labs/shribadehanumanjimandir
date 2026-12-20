/**
 * Festivals and occasions (PRD UTSAV-10/11, PAR-40/41). `when` is the traditional (lunar)
 * timing, which is fact. `date` is the Gregorian date for a given year: null until the temple
 * confirms it (owner-todo); only dated or recurring items get an .ics download and Event
 * JSON-LD. Programme details and timing overrides arrive with the admin (Plan C4).
 */
import type { Picture } from "@/content/temple/home";
import { pictures } from "@/content/temple/images";
import type { Localized } from "@/lib/i18n";
import type { IcsEvent } from "@/lib/ics";

type L = Localized<string>;

export type Utsav = {
  slug: string;
  title: L;
  when: L;
  /** Confirmed first day "YYYY-MM-DD", or null. */
  date: string | null;
  endDate?: string;
  /** Weekly recurrence (only for weekly observances). */
  weekly?: IcsEvent["weekly"];
  /** First occurrence for a weekly item (any past matching weekday). */
  weeklyFrom?: string;
  picture: Picture;
  summary: L;
  significance: L[];
  atTemple: L[];
};

/** DTSTAMP of the .ics files: when this list last changed (UTC). Update with the list. */
export const utsavUpdated = "20261220T000000Z";

export const utsavList: Utsav[] = [
  {
    slug: "mangalvar-shanivar",
    title: { hi: "मंगलवार व शनिवार दर्शन", en: "Tuesday & Saturday Darshan" },
    when: { hi: "हर सप्ताह, मंगलवार और शनिवार", en: "Every week, Tuesday and Saturday" },
    date: null,
    weekly: ["TU", "SA"],
    weeklyFrom: "2026-12-22",
    picture: pictures.aartiThali,
    summary: { hi: "हनुमान जी की उपासना के विशेष दिन; मंदिर में सामान्य से अधिक भीड़ रहती है।", en: "Hanuman ji's special days of worship; the temple is busier than usual." },
    significance: [
      { hi: "परंपरा में मंगलवार और शनिवार हनुमान जी की उपासना के विशेष दिन माने जाते हैं।", en: "By tradition, Tuesday and Saturday are Hanuman ji's special days of worship." },
      { hi: "भक्त इन दिनों हनुमान चालीसा, सुंदरकांड और चोला अर्पण करते हैं।", en: "Devotees recite the Hanuman Chalisa and Sundarkand and offer a chola on these days." },
    ],
    atTemple: [
      { hi: "प्रातः और संध्या आरती के समय सबसे अधिक भीड़ रहती है; शांत दर्शन के लिए दोपहर से पहले आएँ।", en: "Crowds peak around the morning and evening aarti; come before noon for a calmer darshan." },
      { hi: "पंक्ति में धैर्य रखें और स्वयंसेवकों के निर्देश मानें।", en: "Be patient in the queue and follow the volunteers' instructions." },
    ],
  },
  {
    slug: "hanuman-jayanti",
    title: { hi: "हनुमान जयंती", en: "Hanuman Jayanti" },
    when: { hi: "चैत्र पूर्णिमा", en: "Chaitra Purnima (full moon of Chaitra)" },
    date: null,
    picture: pictures.festival,
    summary: { hi: "श्री हनुमान जी का प्राकट्य उत्सव, मंदिर का सबसे बड़ा पर्व।", en: "The celebration of Shri Hanuman ji's appearance, the temple's biggest festival." },
    significance: [
      { hi: "उत्तर भारत की परंपरा में चैत्र पूर्णिमा को हनुमान जी का प्राकट्य दिवस मनाया जाता है।", en: "In the North Indian tradition, Hanuman ji's appearance is celebrated on Chaitra Purnima." },
      { hi: "इस दिन विशेष श्रृंगार, चोला अर्पण, सुंदरकांड और भंडारे की परंपरा है।", en: "The day traditionally brings special shringar, chola offerings, Sundarkand recitals and bhandaras." },
    ],
    atTemple: [
      { hi: "अत्यधिक भीड़; बहुत जल्दी पहुँचें और बच्चों व बुज़ुर्गों का विशेष ध्यान रखें।", en: "Very large crowds; arrive very early and take special care of children and elders." },
      { hi: "दर्शन व आरती का समय बदल सकता है; जाने से पहले दर्शन पृष्ठ देखें।", en: "Darshan and aarti times may change; check the Darshan page before you go." },
    ],
  },
  {
    slug: "bada-mangal",
    title: { hi: "बड़ा मंगल", en: "Bada Mangal" },
    when: { hi: "ज्येष्ठ मास के मंगलवार", en: "The Tuesdays of the month of Jyeshtha" },
    date: null,
    picture: pictures.aartiLamps,
    summary: { hi: "ज्येष्ठ के मंगलवारों पर हनुमान जी की विशेष उपासना और सेवा।", en: "Special worship and seva for Hanuman ji on the Tuesdays of Jyeshtha." },
    significance: [
      { hi: "ज्येष्ठ मास के मंगलवार \"बड़ा मंगल\" कहलाते हैं; भक्त इन दिनों हनुमान जी की विशेष पूजा करते हैं।", en: "The Tuesdays of Jyeshtha are called \"Bada Mangal\"; devotees offer special worship on these days." },
      { hi: "इस समय भक्तों द्वारा जल-सेवा और भंडारे की परंपरा है।", en: "Devotees traditionally offer water and food to passers-by during this season." },
    ],
    atTemple: [
      { hi: "गर्मी अधिक रहती है; पानी साथ रखें और प्रातः जल्दी दर्शन करें।", en: "It is hot; carry water and come early in the morning." },
    ],
  },
  {
    slug: "ram-navami",
    title: { hi: "श्री राम नवमी", en: "Shri Ram Navami" },
    when: { hi: "चैत्र शुक्ल नवमी", en: "Chaitra Shukla Navami" },
    date: null,
    picture: pictures.shringar,
    summary: { hi: "प्रभु श्री राम का जन्मोत्सव; राम-भक्त हनुमान जी के मंदिर में विशेष उल्लास।", en: "The birth of Prabhu Shri Ram, celebrated with special joy at the temple of His devotee Hanuman ji." },
    significance: [
      { hi: "चैत्र शुक्ल नवमी को श्री राम का जन्मोत्सव मनाया जाता है।", en: "Shri Ram's birth is celebrated on Chaitra Shukla Navami." },
      { hi: "भक्त राम-नाम संकीर्तन, रामचरितमानस पाठ और हनुमान जी की आरती करते हैं।", en: "Devotees sing Ram's name, recite the Ramcharitmanas and join the aarti of Hanuman ji." },
    ],
    atTemple: [{ hi: "दोपहर के समय विशेष भीड़ रह सकती है; समय दर्शन पृष्ठ पर देखें।", en: "Crowds may peak around midday; check the times on the Darshan page." }],
  },
  {
    slug: "magh-mela",
    title: { hi: "माघ मेला", en: "Magh Mela" },
    when: { hi: "माघ मास (लगभग जनवरी–फ़रवरी), संगम तट पर", en: "The month of Magh (about January–February), on the Sangam" },
    date: null,
    picture: pictures.maghMela,
    summary: { hi: "संगम तट पर कल्पवास और पवित्र स्नान का मेला; मंदिर में देश भर से श्रद्धालु।", en: "The fair of kalpvas and holy dips on the Sangam; devotees come to the temple from across India." },
    significance: [
      { hi: "माघ मास में संगम स्नान और कल्पवास की प्राचीन परंपरा है।", en: "Bathing at the Sangam and kalpvas in the month of Magh is an ancient tradition." },
      { hi: "संगम स्नान के बाद बड़े हनुमान जी के दर्शन की मान्यता है।", en: "Many devotees take darshan of Bade Hanuman ji after their dip at the Sangam." },
    ],
    atTemple: [
      { hi: "प्रमुख स्नान पर्वों पर भारी भीड़ और वाहन-प्रतिबंध रहते हैं; पैदल चलने की तैयारी रखें।", en: "Main bathing days bring huge crowds and vehicle restrictions; be ready to walk." },
      { hi: "प्रशासन और मेला पुलिस के निर्देशों का पालन करें।", en: "Follow the instructions of the administration and mela police." },
    ],
  },
  {
    slug: "kumbh",
    title: { hi: "कुंभ व महाकुंभ", en: "Kumbh & Maha Kumbh" },
    when: { hi: "प्रयागराज में हर छह वर्ष पर कुंभ (अर्धकुंभ) और हर बारह वर्ष पर महाकुंभ", en: "In Prayagraj, the Kumbh (Ardh Kumbh) every six years and the Maha Kumbh every twelve" },
    date: null,
    picture: pictures.ghats,
    summary: { hi: "संसार का सबसे बड़ा धार्मिक समागम; मंदिर आस्था का प्रमुख केंद्र।", en: "The world's largest religious gathering; the temple is a major centre of faith." },
    significance: [
      { hi: "कुंभ में संगम स्नान का विशेष महत्व माना जाता है।", en: "A dip at the Sangam during the Kumbh is held to be especially sacred." },
    ],
    atTemple: [
      { hi: "करोड़ों श्रद्धालु आते हैं; दर्शन की व्यवस्था और समय प्रशासन के अनुसार बदलते हैं।", en: "Crores of pilgrims come; darshan arrangements and timings follow the administration's plan." },
    ],
  },
  {
    slug: "deepotsav",
    title: { hi: "दीपावली व दीपोत्सव", en: "Diwali & Deepotsav" },
    when: { hi: "कार्तिक अमावस्या", en: "Kartik Amavasya (new moon of Kartik)" },
    date: null,
    picture: pictures.aarti,
    summary: { hi: "प्रभु श्री राम के अयोध्या आगमन का उत्सव; मंदिर दीपों से सजता है।", en: "The festival of Shri Ram's return to Ayodhya; the temple glows with lamps." },
    significance: [
      { hi: "दीपावली पर श्री राम के अयोध्या लौटने के उल्लास में दीप जलाए जाते हैं।", en: "Lamps are lit on Diwali in joy at Shri Ram's return to Ayodhya." },
    ],
    atTemple: [{ hi: "संध्या आरती के समय विशेष भीड़; दीपदान करते समय सावधानी रखें।", en: "Busy at the evening aarti; take care when offering lamps." }],
  },
];

export function utsavBySlug(slug: string): Utsav | undefined {
  return utsavList.find((u) => u.slug === slug);
}

/** The .ics event for an item, or null when it has no confirmed date or recurrence. */
export function utsavIcs(u: Utsav, url: string, location: string): IcsEvent | null {
  const start = u.weekly ? u.weeklyFrom : u.date;
  if (!start) return null;
  return {
    uid: `${u.slug}@${new URL(url).hostname}`,
    title: `${u.title.hi} / ${u.title.en}`,
    description: `${u.summary.hi}\n${u.summary.en}`,
    date: start,
    endDate: u.weekly ? undefined : u.endDate,
    weekly: u.weekly,
    url,
    location,
  };
}

export const utsavPage = {
  meta: {
    title: { hi: "उत्सव व पर्व", en: "Festivals & Occasions" },
    description: {
      hi: "श्री बड़े हनुमान जी मंदिर, प्रयागराज के प्रमुख उत्सव: हनुमान जयंती, बड़ा मंगल, राम नवमी, माघ मेला, कुंभ, दीपावली और हर मंगलवार-शनिवार; महत्व, भीड़ व दर्शन सलाह।",
      en: "Festivals at Shri Bade Hanuman Ji Mandir, Prayagraj: Hanuman Jayanti, Bada Mangal, Ram Navami, the Magh Mela, Kumbh, Diwali and every Tuesday and Saturday, with significance and darshan advice.",
    },
  },
  hero: {
    title: { hi: "उत्सव व पर्व", en: "Festivals & Occasions" },
    lead: { hi: "मंदिर के प्रमुख पर्व, उनका महत्व और दर्शन की सलाह।", en: "The temple's main festivals, their significance and advice for darshan." },
  },
  dateTbc: { hi: "इस वर्ष की तिथि मंदिर द्वारा घोषित होगी", en: "This year's date will be announced by the temple" },
  details: { hi: "विवरण देखें", en: "View details" },
  significanceTitle: { hi: "महत्व", en: "Significance" },
  atTempleTitle: { hi: "मंदिर में दर्शन की सलाह", en: "Darshan advice at the temple" },
  addToCalendar: { hi: "कैलेंडर में जोड़ें", en: "Add to calendar" },
  calendarNote: { hi: "एक .ics फ़ाइल डाउनलोड होगी; यह किसी बाहरी सेवा से नहीं जुड़ती।", en: "Downloads an .ics file; no outside service is involved." },
  guidance: {
    title: { hi: "पर्व व स्नान दिवसों पर दर्शन", en: "Darshan on Festival & Bathing Days" },
    points: [
      { hi: "पंक्ति में रहें और धक्का-मुक्की से बचें।", en: "Stay in the queue and avoid pushing." },
      { hi: "बुज़ुर्ग, दिव्यांग और बच्चों के साथ आने वाले स्वयंसेवकों से सहायता लें।", en: "If you are with elders, divyang devotees or children, ask the volunteers for help." },
      { hi: "कीमती सामान कम से कम साथ रखें।", en: "Carry as few valuables as possible." },
      { hi: "बिछड़ने की स्थिति के लिए परिवार के साथ एक मिलने का स्थान तय करें।", en: "Agree on a meeting point with your family in case you get separated." },
    ] satisfies L[],
  },
  timingsCta: { hi: "दर्शन समय देखें", en: "See darshan timings" },
  others: { hi: "अन्य उत्सव", en: "Other festivals" },
};

/** The item with the staff-confirmed date (lib/data/public.ts getUtsavDates) when there is one. */
export function withConfirmedDate(u: Utsav, dates: Record<string, { date: string; endDate: string | null }>): Utsav {
  const d = dates[u.slug];
  return d ? { ...u, date: d.date, endDate: d.endDate ?? undefined } : u;
}
