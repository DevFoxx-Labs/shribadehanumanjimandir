/**
 * /yatra (Visitor Guide) copy, from the owner's Visitor Guide design (2026-12-20). Distances and
 * facilities come from content/facts.ts (placeholders until the temple office confirms them);
 * times from content/temple/timings.ts. The design's figures (airport ≈ 15 km, junction ≈ 8 km,
 * nearby places ≈ 1–3 km, pincode) are NOT used until confirmed (owner-todo).
 * Guidelines are general devotee etiquette; the temple's own rules replace them once given.
 */
import type { Localized } from "@/lib/i18n";

type L = Localized<string>;

export const yatra = {
  meta: {
    title: { hi: "यात्री मार्गदर्शिका", en: "Visitor Guide" },
    description: {
      hi: "श्री बड़े हनुमान जी मंदिर, प्रयागराज की यात्रा: दर्शन समय, स्थान, कैसे पहुँचें, सुविधाएँ, यात्री निर्देश, दर्शन का उत्तम समय और आसपास के दर्शनीय स्थल।",
      en: "Visiting Shri Bade Hanuman Ji Mandir, Prayagraj: timings, location, how to reach, facilities, visitor guidelines, the best time to visit and nearby places.",
    },
  },
  hero: {
    title: { hi: "यात्री मार्गदर्शिका", en: "Visitor Guide" },
    lead: {
      hi: "दर्शन समय, सुविधाओं और निर्देशों सहित श्री बड़े हनुमान जी मंदिर की यात्रा की पूरी जानकारी।",
      en: "Plan your visit to Shri Bade Hanuman Ji Mandir with all the essential information, timings, facilities and guidelines.",
    },
  },
  nav: {
    label: { hi: "इस पृष्ठ पर", en: "On this page" },
    timings: { hi: "मंदिर समय", en: "Temple Timings" },
    location: { hi: "स्थान", en: "Location" },
    reach: { hi: "कैसे पहुँचें", en: "How to Reach" },
    facilities: { hi: "सुविधाएँ", en: "Facilities" },
    guidelines: { hi: "यात्री निर्देश", en: "Visitor Guidelines" },
    nearby: { hi: "आसपास के स्थल", en: "Nearby Places" },
    tips: { hi: "यात्रा सुझाव", en: "Travel Tips" },
  },
  intro: {
    title: { hi: "अपनी यात्रा की योजना बनाएँ", en: "Plan Your Visit" },
    body: {
      hi: "श्री बड़े हनुमान जी मंदिर (लेटे हनुमान मंदिर), प्रयागराज की सुगम, सुरक्षित और आध्यात्मिक यात्रा के लिए पूरी मार्गदर्शिका।",
      en: "A complete guide for a smooth, safe and spiritually fulfilling visit to Shri Bade Hanuman Ji Mandir (Lete Hanuman Mandir), Prayagraj.",
    },
    highlights: [
      { icon: "flower", label: { hi: "हनुमान जी की शयन (लेटी) मुद्रा", en: "Reclining (lete) form of Hanuman ji" } },
      { icon: "people", label: { hi: "प्रयागराज का प्रमुख आस्था-केंद्र", en: "A major centre of faith in Prayagraj" } },
      { icon: "star", label: { hi: "माघ मेला व महाकुंभ में विशेष पूज्य", en: "Especially revered during the Magh Mela & Maha Kumbh" } },
    ] satisfies { icon: string; label: L }[],
  },
  timings: { title: { hi: "मंदिर समय", en: "Temple Timings" }, openDaily: { hi: "प्रतिदिन खुला", en: "Open Daily" } },
  location: { title: { hi: "स्थान", en: "Location" }, viewMap: { hi: "नक्शे पर देखें", en: "View on Map" } },
  reach: {
    title: { hi: "कैसे पहुँचें", en: "How to Reach" },
    air: { hi: "हवाई मार्ग", en: "By Air" },
    rail: { hi: "रेल मार्ग", en: "By Train" },
    road: { hi: "सड़क मार्ग", en: "By Road" },
    roadNote: { hi: "प्रयागराज बसों और टैक्सियों से प्रमुख शहरों से जुड़ा है। मेले के दिनों में संगम क्षेत्र में वाहन-प्रवेश सीमित हो सकता है।", en: "Prayagraj is connected to major cities by bus and taxi. On mela days, vehicle entry to the Sangam area may be restricted." },
  },
  facilities: { title: { hi: "मंदिर में सुविधाएँ", en: "Facilities at the Temple" } },
  guidelines: {
    title: { hi: "यात्री निर्देश", en: "Visitor Guidelines" },
    dos: { hi: "क्या करें", en: "Do's" },
    donts: { hi: "क्या न करें", en: "Don'ts" },
    doList: [
      { hi: "स्वच्छता और अनुशासन बनाए रखें", en: "Maintain cleanliness and discipline" },
      { hi: "मंदिर के समय और निर्देशों का पालन करें", en: "Follow the temple timings and instructions" },
      { hi: "मोबाइल फ़ोन साइलेंट पर रखें", en: "Keep your mobile on silent" },
      { hi: "शालीन और मर्यादित वस्त्र पहनें", en: "Wear modest, respectful clothing" },
      { hi: "मंदिर कर्मचारियों और स्वयंसेवकों का सहयोग करें", en: "Cooperate with temple staff and volunteers" },
    ] satisfies L[],
    dontList: [
      { hi: "कोई भी नुकीली या प्रतिबंधित वस्तु साथ न लाएँ", en: "Do not carry sharp or prohibited items" },
      { hi: "प्रतिमा या प्रतिबंधित स्थानों को स्पर्श न करें", en: "Do not touch the deity or enter restricted areas" },
      { hi: "ऊँची आवाज़ में बातचीत या अव्यवस्था न करें", en: "Avoid loud conversations and disruption" },
      { hi: "कूड़ा इधर-उधर न फेंकें; कूड़ेदान का उपयोग करें", en: "Do not litter; use the bins" },
    ] satisfies L[],
    note: { hi: "मंदिर के अपने नियम (फ़ोटोग्राफ़ी, प्रसाद, सामान आदि) प्रशासन से पुष्टि के बाद यहाँ जोड़े जाएँगे।", en: "The temple's own rules (photography, offerings, belongings) will be added here once the administration confirms them." },
  },
  bestTime: {
    title: { hi: "दर्शन का उत्तम समय", en: "Best Time to Visit" },
    morning: { title: { hi: "प्रातःकाल", en: "Early morning" }, body: { hi: "शांत दर्शन; भीड़ कम रहती है।", en: "A peaceful darshan with smaller crowds." } },
    evening: { title: { hi: "संध्या आरती", en: "Evening aarti" }, body: { hi: "अत्यंत भक्तिमय अनुभव।", en: "A deeply devotional experience." } },
    mela: { title: { hi: "माघ मेला व महाकुंभ", en: "Magh Mela & Maha Kumbh" }, body: { hi: "विशेष व्यवस्थाएँ और भारी भीड़; बहुत जल्दी पहुँचें।", en: "Special arrangements and very large crowds; arrive very early." } },
  },
  stay: {
    title: { hi: "कहाँ ठहरें", en: "Where to Stay" },
    body: {
      hi: "प्रयागराज में हर बजट के होटल, गेस्ट हाउस और धर्मशालाएँ हैं। माघ मेला, महाकुंभ और प्रमुख पर्वों पर कमरे जल्दी भर जाते हैं, इसलिए पहले से बुकिंग करें और केवल विश्वसनीय माध्यम से भुगतान करें।",
      en: "Prayagraj has hotels, guest houses and dharamshalas for every budget. Rooms fill up fast during the Magh Mela, Maha Kumbh and major festivals, so book ahead and pay only through trusted channels.",
    },
  },
  nearby: { title: { hi: "आसपास के दर्शनीय स्थल", en: "Nearby Attractions" } },
  tips: {
    title: { hi: "उपयोगी यात्रा सुझाव", en: "Useful Travel Tips" },
    items: [
      { hi: "पर्व और मेले के दिनों में यात्रा जल्दी शुरू करें", en: "Start early on festival and mela days" },
      { hi: "भीड़ के दिनों में सार्वजनिक या साझा वाहन चुनें", en: "Prefer public or shared transport on busy days" },
      { hi: "पानी, ज़रूरी दवाइयाँ और हल्का नाश्ता साथ रखें", en: "Carry water, essential medicines and a light snack" },
      { hi: "स्थानीय प्रशासन और भीड़-प्रबंधन के निर्देश मानें", en: "Follow local advisories and crowd-management instructions" },
      { hi: "यात्रा से पहले मौसम और मेले की सूचनाएँ देख लें", en: "Check the weather and mela updates before you travel" },
    ] satisfies L[],
  },
  planner: {
    navLabel: { hi: "यात्रा योजना", en: "Visit plan" },
    title: { hi: "अपनी यात्रा योजना बनाएँ", en: "Build Your Visit Plan" },
    lead: {
      hi: "तिथि चुनें: उस दिन का दर्शन व आरती समय, विशेष सूचनाएँ और दर्शन का क्रम यहाँ दिखेगा। समय मंदिर की समय-सारणी से आते हैं।",
      en: "Pick a date to see that day’s darshan and aarti times, special notices and an order for your visit. Times come from the temple’s schedule.",
    },
    date: { hi: "यात्रा की तिथि", en: "Date of visit" },
    days: { hi: "कितने दिन", en: "How many days" },
    oneDay: { hi: "1 दिन", en: "1 day" },
    twoDays: { hi: "2 दिन", en: "2 days" },
    sangam: { hi: "संगम स्नान भी करना है", en: "Include a Sangam snan" },
    day: { hi: "दिन", en: "Day" },
    closed: { hi: "इस दिन मंदिर बंद रहेगा।", en: "The temple is closed on this day." },
    nextOpen: { hi: "अगला खुला दिन:", en: "Next open day:" },
    snan: { hi: "भोर में त्रिवेणी संगम स्नान (दर्शन से पहले)", en: "Early-morning snan at the Triveni Sangam (before darshan)" },
    darshan: { hi: "दर्शन का समय", en: "Darshan hours" },
    place: { hi: "आसपास दर्शन:", en: "Nearby visit:" },
    sangamNote: {
      hi: "स्नान के घाट, नाव और मेले के दिनों के नियम स्थानीय प्रशासन तय करता है; जाने से पहले उनकी सूचना देख लें।",
      en: "Bathing ghats, boats and mela-day rules are set by the local administration; check their notices before you go.",
    },
    noTimes: { hi: "यह योजना केवल क्रम बताती है; हर चरण में कितना समय लगेगा, यह भीड़ पर निर्भर है।", en: "The plan gives an order only; how long each step takes depends on the crowd." },
  },
  cta: {
    title: { hi: "दर्शन व आरती का समय", en: "Darshan & Aarti Timings" },
    lead: { hi: "आज का समय, आरती और विशेष दिनों की जानकारी देखें।", en: "See today's timings, aarti and special days." },
    button: { hi: "दर्शन पृष्ठ देखें", en: "Go to Darshan" },
  },
};
