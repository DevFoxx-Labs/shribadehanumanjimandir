/**
 * FAQ (Plan B6, PRD PAR-50): questions devotees actually ask. Answers never type a time,
 * fee, distance or rule: times are passed in from the timings engine (`ctx`), and anything
 * the temple office has not confirmed says so. Grouped for the page; all go into FAQPage JSON-LD.
 */
import type { Localized } from "@/lib/i18n";
import type { RouteKey } from "@/lib/routes";

type L = Localized<string>;

/** Filled by the page from content/temple/timings.ts (formatRange/formatClock). */
export type FaqCtx = { darshan: string; aartis: L; disclaimer: L };

export type FaqItem = { id: string; q: L; a: (ctx: FaqCtx) => L; link?: { route: RouteKey; hash?: string; label: L } };

export const faqGroups: { id: string; title: L; items: FaqItem[] }[] = [
  {
    id: "darshan",
    title: { hi: "दर्शन और आरती", en: "Darshan and aarti" },
    items: [
      {
        id: "timings",
        q: { hi: "मंदिर में दर्शन का समय क्या है?", en: "What are the darshan timings?" },
        a: (c) => ({
          hi: `सामान्य दिनों में दर्शन ${c.darshan} तक होते हैं। पर्व, मेले या ग्रहण पर समय बदल सकता है; आज का सही समय दर्शन पृष्ठ पर देखें।`,
          en: `On normal days darshan is open ${c.darshan}. Times can change on festivals, during the mela or an eclipse; check today's exact times on the Darshan page.`,
        }),
        link: { route: "darshan", label: { hi: "आज का समय", en: "Today's timings" } },
      },
      {
        id: "aarti",
        q: { hi: "आरती कब होती है?", en: "When is the aarti?" },
        a: (c) => ({
          hi: `प्रतिदिन ${c.aartis.hi}। आरती के समय भीड़ अधिक रहती है, इसलिए थोड़ा पहले पहुँचें।`,
          en: `Every day: ${c.aartis.en}. The aarti draws the biggest crowds, so arrive a little early.`,
        }),
      },
      {
        id: "best-time",
        q: { hi: "दर्शन के लिए सबसे अच्छा समय कौन सा है?", en: "What is the best time for darshan?" },
        a: () => ({
          hi: "शांत दर्शन के लिए प्रातःकाल सबसे अच्छा रहता है। मंगलवार, शनिवार, पर्वों और माघ मेले में भीड़ बहुत अधिक होती है।",
          en: "Early morning is best for a calm darshan. Tuesdays, Saturdays, festivals and the Magh Mela are very crowded.",
        }),
      },
      {
        id: "reclining",
        q: { hi: "यहाँ हनुमान जी लेटी हुई मुद्रा में क्यों हैं?", en: "Why is Hanuman ji in a reclining posture here?" },
        a: () => ({
          hi: "यह देश के उन दुर्लभ मंदिरों में है जहाँ हनुमान जी लेटी हुई मुद्रा में विराजमान हैं। इससे जुड़ी मान्यताएँ और मंदिर का इतिहास परिचय पृष्ठ पर पढ़ें।",
          en: "It is one of the rare temples where Hanuman ji rests in a reclining posture. Read the traditions behind it and the temple's history on the About page.",
        }),
        link: { route: "about", hash: "itihas", label: { hi: "मंदिर का इतिहास", en: "Temple history" } },
      },
      {
        id: "fee",
        q: { hi: "क्या दर्शन के लिए कोई शुल्क या VIP पास है?", en: "Is there a fee or VIP pass for darshan?" },
        a: () => ({
          hi: "यह पोर्टल कोई दर्शन-पास नहीं बेचता। दर्शन शुल्क या विशेष दर्शन की कोई व्यवस्था होगी तो मंदिर कार्यालय की पुष्टि के बाद ही यहाँ बताई जाएगी। ऐसे पास बेचने वाले अनजान लोगों से सावधान रहें।",
          en: "This portal sells no darshan passes. Any fee or special darshan will be listed here only after the temple office confirms it. Beware of strangers selling such passes.",
        }),
      },
    ],
  },
  {
    id: "seva",
    title: { hi: "पूजा, दान और प्रसाद", en: "Puja, donations and prasad" },
    items: [
      {
        id: "puja",
        q: { hi: "क्या मैं पूजा या अनुष्ठान करवा सकता हूँ?", en: "Can I arrange a puja or ritual?" },
        a: () => ({
          hi: "उपलब्ध पूजाओं और सेवाओं की जानकारी पूजा व सेवा पृष्ठ पर है। ऑनलाइन बुकिंग अभी शुरू नहीं हुई है; तब तक मंदिर कार्यालय से संपर्क करें।",
          en: "The pujas and sevas offered are described on the Puja & Seva page. Online booking has not started yet; until then, contact the temple office.",
        }),
        link: { route: "seva", label: { hi: "पूजा व सेवा", en: "Puja & Seva" } },
      },
      {
        id: "donation-safety",
        q: { hi: "मंदिर के नाम पर दान कैसे करूँ, धोखे से कैसे बचूँ?", en: "How do I donate safely in the temple's name?" },
        a: () => ({
          hi: "दान केवल मंदिर के पंजीकृत ट्रस्ट के खाते में करें। फ़ोन या व्हाट्सऐप पर आए अनजान QR कोड या लिंक पर भुगतान न करें। यह पोर्टल कभी आपका OTP, PIN या कार्ड नंबर नहीं माँगता।",
          en: "Donate only to the temple's registered trust. Don't pay through unknown QR codes or links sent by phone or WhatsApp. This portal never asks for your OTP, PIN or card number.",
        }),
      },
      {
        id: "prasad",
        q: { hi: "क्या प्रसाद घर पर मँगवाया जा सकता है?", en: "Can prasad be delivered home?" },
        a: () => ({
          hi: "अभी नहीं। प्रसाद सेवा मंदिर ट्रस्ट की अनुमति और खाद्य-सुरक्षा पंजीकरण के बाद ही शुरू होगी, और तब इसकी घोषणा यहीं होगी।",
          en: "Not yet. A prasad service will start only with the temple trust's approval and food-safety registration, and will be announced here.",
        }),
      },
    ],
  },
  {
    id: "visit",
    title: { hi: "यात्रा", en: "Your visit" },
    items: [
      {
        id: "reach",
        q: { hi: "मंदिर कैसे पहुँचें?", en: "How do I reach the temple?" },
        a: () => ({
          hi: "मंदिर प्रयागराज में त्रिवेणी संगम के पास है। रेल, सड़क और हवाई मार्ग से पहुँचने की जानकारी यात्री मार्गदर्शिका में है।",
          en: "The temple is near the Triveni Sangam in Prayagraj. Rail, road and air routes are in the Visitor Guide.",
        }),
        link: { route: "yatra", label: { hi: "यात्री मार्गदर्शिका", en: "Visitor Guide" } },
      },
      {
        id: "rules",
        q: { hi: "क्या मंदिर में फ़ोटो ले सकते हैं? सामान का क्या करें?", en: "Can I take photos? What about my belongings?" },
        a: () => ({
          hi: "फ़ोटोग्राफ़ी और सामान से जुड़े नियम मंदिर कार्यालय से पुष्टि के बाद यहाँ जोड़े जाएँगे। तब तक मौके पर लगे निर्देशों और स्वयंसेवकों की बात मानें।",
          en: "Rules on photography and belongings will be added here once the temple office confirms them. Until then, follow the signs and volunteers on site.",
        }),
      },
      {
        id: "official",
        q: { hi: "क्या यह मंदिर की आधिकारिक वेबसाइट है?", en: "Is this the temple's official website?" },
        a: (c) => c.disclaimer,
      },
    ],
  },
];

export const prashnPage = {
  meta: {
    title: { hi: "सामान्य प्रश्न", en: "Frequently Asked Questions" },
    description: {
      hi: "श्री बड़े हनुमान जी मंदिर, प्रयागराज: दर्शन का समय, आरती, पूजा, दान, प्रसाद और यात्रा से जुड़े सामान्य प्रश्नों के उत्तर।",
      en: "Shri Bade Hanuman Ji Mandir, Prayagraj: answers on darshan timings, aarti, puja, donations, prasad and your visit.",
    },
  },
  hero: {
    title: { hi: "सामान्य प्रश्न", en: "Frequently Asked Questions" },
    lead: { hi: "दर्शन, पूजा और यात्रा से जुड़े प्रश्नों के सीधे उत्तर।", en: "Straight answers on darshan, puja and your visit." },
  },
  stillTitle: { hi: "आपका प्रश्न यहाँ नहीं है?", en: "Question not here?" },
  stillLead: { hi: "मंदिर कार्यालय से संपर्क करें।", en: "Contact the temple office." },
};
