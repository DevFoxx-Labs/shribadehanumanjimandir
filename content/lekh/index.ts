/**
 * Articles (PRD MEDIA-02, PAR-60/61). Written in our own words; facts that can change (times,
 * distances) are not typed here: the article links to the page that has them. Each article
 * has a publish date; edits add `updated`.
 */
import type { Picture } from "@/content/temple/home";
import { pictures } from "@/content/temple/images";
import type { Localized } from "@/lib/i18n";
import type { RouteKey } from "@/lib/routes";

type L = Localized<string>;

export type Article = {
  slug: string;
  category: L;
  title: L;
  summary: L;
  published: string;
  updated?: string;
  picture: Picture;
  keyPoints: L[];
  sections: { heading: L; paras: L[] }[];
  cta: { title: L; route: RouteKey; hash?: string };
};

const team = { hi: "पोर्टल संपादक मंडल", en: "Portal editorial team" };
export const articleAuthor = team;

export const articles: Article[] = [
  {
    slug: "pehli-baar-darshan",
    category: { hi: "यात्रा गाइड", en: "Travel guide" },
    title: { hi: "पहली बार बड़े हनुमान जी के दर्शन: क्या जानें", en: "Your First Darshan at Bade Hanuman Ji: What to Know" },
    summary: {
      hi: "पहली बार मंदिर आ रहे हैं? समय, भीड़, पंक्ति और आसपास के स्थलों के बारे में ज़रूरी बातें।",
      en: "Visiting for the first time? The essentials on timings, crowds, the queue and the places nearby.",
    },
    published: "2026-12-20",
    picture: pictures.gate,
    keyPoints: [
      { hi: "जाने से पहले दर्शन पृष्ठ पर आज का समय देखें।", en: "Check today's timings on the Darshan page before you go." },
      { hi: "मंगलवार-शनिवार और पर्वों पर भीड़ अधिक रहती है।", en: "Tuesdays, Saturdays and festivals are much busier." },
      { hi: "संगम, अक्षयवट और किला पास ही हैं; एक ही यात्रा में दर्शन करें।", en: "The Sangam, Akshayavat and the Fort are close by; see them on the same trip." },
    ],
    sections: [
      {
        heading: { hi: "कब जाएँ", en: "When to go" },
        paras: [
          { hi: "शांत दर्शन के लिए प्रातःकाल सबसे अच्छा समय माना जाता है। आरती के समय वातावरण अत्यंत भक्तिमय होता है, पर भीड़ भी अधिक रहती है। मंदिर का आज का समय और आरती का समय दर्शन पृष्ठ पर हमेशा अद्यतन रहता है।", en: "Early morning is usually the best time for a peaceful darshan. The aarti is deeply moving but also draws the biggest crowds. Today's opening and aarti times are always up to date on the Darshan page." },
        ],
      },
      {
        heading: { hi: "दर्शन के समय", en: "At the temple" },
        paras: [
          { hi: "यहाँ हनुमान जी लेटी हुई मुद्रा में विराजमान हैं, इसलिए दर्शन का अनुभव दूसरे मंदिरों से अलग है। पंक्ति में धैर्य रखें, स्वयंसेवकों के निर्देश मानें और बुज़ुर्गों व बच्चों को पहले अवसर दें।", en: "Here Hanuman ji rests in a reclining posture, so the darshan feels different from other temples. Be patient in the queue, follow the volunteers and let elders and children go first." },
          { hi: "मंदिर के अपने नियम (फ़ोटोग्राफ़ी, प्रसाद, सामान) मौके पर लगे निर्देशों से जानें; पुष्टि होते ही वे यात्री मार्गदर्शिका में भी जोड़े जाएँगे।", en: "Follow the temple's own rules on site (photography, offerings, belongings); they will be added to the Visitor Guide once confirmed." },
        ],
      },
      {
        heading: { hi: "आसपास", en: "Nearby" },
        paras: [
          { hi: "मंदिर त्रिवेणी संगम के पास है। बहुत से श्रद्धालु संगम स्नान के बाद दर्शन करते हैं, और अक्षयवट व इलाहाबाद किला भी देखते हैं।", en: "The temple is close to the Triveni Sangam. Many devotees take darshan after a dip at the Sangam and also visit the Akshayavat and Allahabad Fort." },
        ],
      },
    ],
    cta: { title: { hi: "यात्री मार्गदर्शिका देखें", en: "Open the Visitor Guide" }, route: "yatra" },
  },
  {
    slug: "mangalvar-shanivar-mahatva",
    category: { hi: "परंपरा", en: "Tradition" },
    title: { hi: "मंगलवार और शनिवार हनुमान जी के दिन क्यों", en: "Why Tuesday and Saturday Are Hanuman Ji's Days" },
    summary: {
      hi: "परंपरा में मंगलवार और शनिवार को हनुमान जी की उपासना का विशेष महत्व क्यों है, और भक्त इन दिनों क्या करते हैं।",
      en: "Why tradition gives Tuesday and Saturday special importance in Hanuman ji's worship, and what devotees do on these days.",
    },
    published: "2026-12-20",
    picture: pictures.aartiThali,
    keyPoints: [
      { hi: "मंगलवार को हनुमान जी की उपासना का प्रमुख दिन माना जाता है।", en: "Tuesday is held to be the main day of Hanuman ji's worship." },
      { hi: "शनिवार को भी भक्त विशेष श्रद्धा से हनुमान जी की पूजा करते हैं।", en: "Devotees also worship Hanuman ji with special devotion on Saturdays." },
      { hi: "चालीसा, सुंदरकांड और चोला अर्पण इन दिनों की प्रमुख परंपराएँ हैं।", en: "The Chalisa, Sundarkand and chola offering are the main customs of these days." },
    ],
    sections: [
      {
        heading: { hi: "मंगलवार", en: "Tuesday" },
        paras: [
          { hi: "लोक-परंपरा में मंगलवार हनुमान जी को समर्पित माना जाता है। भक्त इस दिन व्रत रखते हैं, हनुमान चालीसा या सुंदरकांड का पाठ करते हैं और मंदिर में दर्शन करते हैं।", en: "In popular tradition Tuesday is dedicated to Hanuman ji. Devotees fast, recite the Hanuman Chalisa or Sundarkand and come for darshan." },
        ],
      },
      {
        heading: { hi: "शनिवार", en: "Saturday" },
        paras: [
          { hi: "एक प्रचलित मान्यता के अनुसार हनुमान जी की उपासना करने वालों को शनि-पीड़ा नहीं सताती, इसलिए शनिवार को भी भक्त बड़ी संख्या में हनुमान जी के दर्शन करते हैं।", en: "A popular belief holds that Hanuman ji's devotees are spared the troubles of Shani, so devotees also come in large numbers on Saturdays." },
        ],
      },
      {
        heading: { hi: "इन दिनों क्या करें", en: "What devotees do" },
        paras: [
          { hi: "पाठ, दीपदान, सिंदूर और चोला अर्पण, और ज़रूरतमंदों की सेवा इन दिनों की प्रमुख परंपराएँ हैं। सबसे बड़ी बात है श्रद्धा और शांत मन।", en: "Recitation, lighting lamps, offering sindoor and a chola, and serving those in need are the main customs. What matters most is faith and a calm mind." },
        ],
      },
    ],
    cta: { title: { hi: "हनुमान चालीसा पढ़ें", en: "Read the Hanuman Chalisa" }, route: "path" },
  },
  {
    slug: "magh-mela-darshan-sujhav",
    category: { hi: "उत्सव", en: "Festivals" },
    title: { hi: "माघ मेले में मंदिर दर्शन: उपयोगी सुझाव", en: "Temple Darshan During the Magh Mela: Useful Tips" },
    summary: {
      hi: "माघ मेले की भीड़ में सुरक्षित और सुगम दर्शन के लिए व्यावहारिक सुझाव।",
      en: "Practical tips for a safe and smooth darshan amid the Magh Mela crowds.",
    },
    published: "2026-12-20",
    picture: pictures.maghMela,
    keyPoints: [
      { hi: "प्रमुख स्नान पर्वों पर सबसे अधिक भीड़ रहती है।", en: "The main bathing days are the busiest." },
      { hi: "वाहन-प्रतिबंध रहते हैं; पैदल चलने की तैयारी रखें।", en: "Vehicle restrictions apply; be ready to walk." },
      { hi: "परिवार के साथ मिलने का स्थान पहले से तय करें।", en: "Agree on a meeting point with your family in advance." },
    ],
    sections: [
      {
        heading: { hi: "योजना बनाएँ", en: "Plan ahead" },
        paras: [
          { hi: "माघ मेले में देश भर से श्रद्धालु संगम स्नान के लिए आते हैं और बहुत से लोग स्नान के बाद बड़े हनुमान जी के दर्शन करते हैं। प्रमुख स्नान पर्वों पर भीड़ कई गुना हो जाती है, इसलिए हो सके तो सामान्य दिनों में आएँ।", en: "During the Magh Mela, devotees from across India come for a dip at the Sangam, and many visit Bade Hanuman ji afterwards. Crowds multiply on the main bathing days, so come on an ordinary day if you can." },
        ],
      },
      {
        heading: { hi: "सुरक्षा", en: "Stay safe" },
        paras: [
          { hi: "मेला प्रशासन और पुलिस के निर्देश मानें, कम सामान रखें, बच्चों का हाथ पकड़े रहें और अफ़वाहों पर ध्यान न दें। सर्दी अधिक होती है, इसलिए गर्म कपड़े और पानी साथ रखें।", en: "Follow the mela administration and police, carry little, hold children's hands and ignore rumours. It is cold, so bring warm clothes and water." },
        ],
      },
    ],
    cta: { title: { hi: "माघ मेला उत्सव पृष्ठ", en: "Magh Mela festival page" }, route: "utsav" },
  },
];

export function articleBySlug(slug: string): Article | undefined {
  return articles.find((a) => a.slug === slug);
}

/** Read time in minutes at ~200 words a minute (both languages). */
export function readMinutes(a: Article, locale: "hi" | "en"): number {
  const text = [a.summary, ...a.keyPoints, ...a.sections.flatMap((s) => [s.heading, ...s.paras])].map((x) => x[locale]).join(" ");
  return Math.max(1, Math.round(text.split(/\s+/).length / 200));
}

export const lekhPage = {
  meta: {
    title: { hi: "लेख", en: "Articles" },
    description: {
      hi: "श्री बड़े हनुमान जी मंदिर, प्रयागराज से जुड़े लेख: यात्रा गाइड, परंपरा, उत्सव और पाठ।",
      en: "Articles about Shri Bade Hanuman Ji Mandir, Prayagraj: travel guides, tradition, festivals and recitation.",
    },
  },
  hero: {
    title: { hi: "लेख", en: "Articles" },
    lead: { hi: "मंदिर, परंपरा और यात्रा से जुड़े सरल, उपयोगी लेख।", en: "Simple, useful reading on the temple, its traditions and your visit." },
  },
  minRead: { hi: "मिनट में पढ़ें", en: "min read" },
  keyPoints: { hi: "मुख्य बिंदु", en: "Key points" },
  by: { hi: "लेखक", en: "By" },
  published: { hi: "प्रकाशित", en: "Published" },
  authorNote: { hi: "मंदिर पोर्टल की संपादकीय टीम; तथ्य मंदिर प्रशासन से पुष्टि के बाद ही जोड़े जाते हैं।", en: "The temple portal's editorial team; facts are added only after the temple administration confirms them." },
  more: { hi: "और लेख", en: "More articles" },
  read: { hi: "पढ़ें", en: "Read" },
};
