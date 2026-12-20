/**
 * /seva (Puja & Seva) copy, from the owner's two Puja & Seva designs (2026-12-20). This is an
 * information page: what puja and seva are and which kinds are offered. Left out until puja
 * booking (Plan E, money module) is switched on: prices, "Book a Puja"/"Contribute a Seva",
 * "popular offerings", the online booking steps and the photo/video and prasad-delivery
 * promises. The confirmed seva list with days and fees comes from the temple (owner-todo).
 * Puja fees are never donations: no 80G wording anywhere here.
 */
import { pictures } from "@/content/temple/images";
import type { Picture } from "@/content/temple/home";
import type { Localized } from "@/lib/i18n";

type L = Localized<string>;

export const sevaPage = {
  meta: {
    title: { hi: "पूजा व सेवा", en: "Puja & Seva" },
    description: {
      hi: "श्री बड़े हनुमान जी मंदिर, प्रयागराज में पूजा और सेवा: हनुमान जी की पूजा, पाठ, चोला व श्रृंगार, भोग, आरती और पर्व-सेवा की जानकारी।",
      en: "Puja and seva at Shri Bade Hanuman Ji Mandir, Prayagraj: Hanuman ji puja, path, chola and shringar, bhog, aarti and festival seva.",
    },
  },
  hero: {
    title: { hi: "पूजा व सेवा", en: "Puja & Seva" },
    lead: { hi: "श्री बड़े हनुमान जी मंदिर, प्रयागराज में पावन पूजा और सेवा के माध्यम से अपनी भक्ति अर्पित करें।", en: "Offer your devotion through sacred pujas and sevas at Shri Bade Hanuman Ji Mandir, Prayagraj." },
    explore: { hi: "सेवाएँ देखें", en: "Explore Offerings" },
  },
  what: {
    title: { hi: "पूजा और सेवा क्या है?", en: "What is Puja & Seva?" },
    puja: {
      title: { hi: "पूजा", en: "Puja" },
      body: { hi: "मंत्र, विधि और संकल्प के साथ संपन्न होने वाला पावन अनुष्ठान, जिसमें भक्त शांति, स्वास्थ्य, सफलता, रक्षा और संकट-निवारण के लिए हनुमान जी का आशीर्वाद माँगते हैं।", en: "A sacred ritual performed with mantra, vidhi and sankalp, in which devotees seek Shri Hanuman ji's blessings for peace, health, success, protection and the removal of obstacles." },
    },
    seva: {
      title: { hi: "सेवा", en: "Seva" },
      body: { hi: "प्रभु और मंदिर के प्रति भक्तिपूर्ण अर्पण, जो दैनिक पूजा, मंदिर के रखरखाव और श्रद्धालुओं की सेवा में सहायक होता है।", en: "A devotional offering to the Lord and the temple that supports the daily worship, the temple's upkeep and services for devotees." },
    },
  },
  categories: {
    title: { hi: "पूजा व सेवा के प्रकार", en: "Offering Categories" },
    items: [
      { id: "puja", picture: pictures.darshanFace, title: { hi: "हनुमान जी पूजा", en: "Hanuman Ji Puja" }, list: [{ hi: "हनुमान पूजा", en: "Hanuman Puja" }, { hi: "संकल्प पूजा", en: "Sankalp Puja" }, { hi: "मंगलवार व शनिवार पूजा", en: "Tuesday & Saturday Puja" }, { hi: "पारिवारिक पूजा", en: "Family Puja" }] },
      { id: "path", picture: pictures.aartiLamps, title: { hi: "पाठ", en: "Path & Paath" }, list: [{ hi: "सुंदरकांड पाठ", en: "Sundarkand Path" }, { hi: "हनुमान चालीसा पाठ", en: "Hanuman Chalisa Path" }, { hi: "हनुमान अष्टक पाठ", en: "Hanuman Ashtak Path" }, { hi: "राम नाम संकीर्तन", en: "Ram Naam Sankirtan" }] },
      { id: "chola", picture: pictures.darshanWide, title: { hi: "चोला व श्रृंगार सेवा", en: "Chola & Shringar Seva" }, list: [{ hi: "चोला अर्पण", en: "Chola Arpan" }, { hi: "सिंदूर सेवा", en: "Sindoor Seva" }, { hi: "पुष्प श्रृंगार", en: "Flower Shringar" }, { hi: "वस्त्र सेवा", en: "Vastra Seva" }] },
      { id: "bhog", picture: pictures.shringar, title: { hi: "भोग सेवा", en: "Bhog Seva" }, list: [{ hi: "भोग अर्पण", en: "Bhog Arpan" }, { hi: "बूँदी-लड्डू भोग", en: "Boondi Laddu Bhog" }, { hi: "प्रसाद वितरण", en: "Prasad Distribution" }] },
      { id: "aarti", picture: pictures.aarti, title: { hi: "आरती व दैनिक सेवा", en: "Aarti & Daily Seva" }, list: [{ hi: "मंगला आरती सेवा", en: "Mangala Aarti Seva" }, { hi: "संध्या आरती सेवा", en: "Sandhya Aarti Seva" }, { hi: "दीप सेवा", en: "Deep Seva" }, { hi: "दैनिक पुष्प सेवा", en: "Daily Flower Seva" }] },
      { id: "utsav", picture: pictures.festival, title: { hi: "पर्व व विशेष सेवा", en: "Special & Festival Seva" }, list: [{ hi: "हनुमान जयंती सेवा", en: "Hanuman Jayanti Seva" }, { hi: "माघ मेला सेवा", en: "Magh Mela Seva" }, { hi: "भंडारा सेवा", en: "Bhandara Seva" }, { hi: "पर्व सज्जा सेवा", en: "Festival Decoration Seva" }] },
    ] satisfies { id: string; picture: Picture; title: L; list: L[] }[],
  },
  howNow: {
    title: { hi: "पूजा या सेवा कैसे कराएँ", en: "How to Arrange a Puja or Seva" },
    steps: [
      { hi: "मंदिर पहुँचकर मंदिर कार्यालय या पुजारी जी से संपर्क करें।", en: "At the temple, contact the temple office or the pujari ji." },
      { hi: "अपनी पूजा या सेवा, दिन और संकल्प (नाम, गोत्र) बताएँ।", en: "Tell them the puja or seva, the day and your sankalp (name, gotra)." },
      { hi: "शुल्क और समय की जानकारी मंदिर कार्यालय से ही लें।", en: "Take the fee and timing details from the temple office only." },
    ] satisfies L[],
    phone: { hi: "मंदिर कार्यालय", en: "Temple office" },
    caution: {
      hi: "सावधान: मंदिर के नाम पर फ़ोन या सोशल मीडिया से पैसे माँगने वालों से बचें। ऑनलाइन बुकिंग शुरू होने पर वह केवल इसी वेबसाइट पर होगी।",
      en: "Beware of anyone asking for money in the temple's name by phone or social media. When online booking starts, it will be on this website only.",
    },
  },
  pending: {
    hi: "उपलब्ध पूजा-सेवाओं की पुष्ट सूची, दिन और शुल्क मंदिर प्रशासन की स्वीकृति के बाद यहाँ प्रकाशित होंगे।",
    en: "The confirmed list of pujas and sevas, with days and fees, will be published here once the temple administration approves it.",
  },
  cta: {
    title: { hi: "दर्शन व आरती में सम्मिलित हों", en: "Join the Darshan & Aarti" },
    lead: { hi: "आज का दर्शन और आरती समय देखें।", en: "See today's darshan and aarti timings." },
    button: { hi: "दर्शन समय", en: "Darshan Timings" },
  },
};
