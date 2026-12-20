/**
 * /darshan copy, from the owner's Darshan design (2026-12-20). Every time on the page comes from
 * content/temple/timings.ts. Left out of the design on purpose: "Book your darshan" and
 * VIP/priority darshan (the temple sells no darshan; nothing to book), the live player (shown
 * only when FEATURE_LIVE_DARSHAN is on) and the noon bhog time (not confirmed; owner-todo).
 */
import type { Localized } from "@/lib/i18n";

type L = Localized<string>;

export const darshanPage = {
  meta: {
    title: { hi: "दर्शन व आरती समय", en: "Darshan & Aarti Timings" },
    description: {
      hi: "श्री बड़े हनुमान जी मंदिर, प्रयागराज के आज के दर्शन और आरती का समय, दैनिक क्रम, विशेष दिन और दर्शन से जुड़ी जानकारी।",
      en: "Today's darshan and aarti timings at Shri Bade Hanuman Ji Mandir, Prayagraj: the daily schedule, special days and what to know before your darshan.",
    },
  },
  hero: {
    title: { hi: "दर्शन", en: "Darshan" },
    lead: {
      hi: "प्रयागराज में शयन (लेटी) मुद्रा में विराजमान श्री बड़े हनुमान जी के दिव्य दर्शन करें।",
      en: "Have a divine darshan of Shri Bade Hanuman Ji in His unique reclining (lete) posture at Prayagraj.",
    },
  },
  nav: {
    label: { hi: "इस पृष्ठ पर", en: "On this page" },
    today: { hi: "आज के दर्शन", en: "Today's Darshan" },
    schedule: { hi: "दैनिक क्रम", en: "Daily Schedule" },
    special: { hi: "विशेष दिन", en: "Special Days" },
    gallery: { hi: "दर्शन झलक", en: "Darshan Gallery" },
    plan: { hi: "यात्रा योजना", en: "Plan Your Visit" },
    live: { hi: "लाइव दर्शन", en: "Live Darshan" },
  },
  today: {
    title: { hi: "आज के दर्शन", en: "Today's Darshan" },
    timings: { hi: "दर्शन समय", en: "Darshan Timings" },
    openDaily: { hi: "प्रतिदिन खुला", en: "Open Daily" },
    aarti: { hi: "आरती", en: "Aarti" },
    festivalNote: { hi: "पर्व, मेले और विशेष दिनों पर समय बदल सकता है; बदलाव यहीं दिखेगा।", en: "Timings may change on festivals, mela and special days; any change shows here." },
  },
  schedule: {
    title: { hi: "दैनिक क्रम", en: "Daily Rituals & Darshan Schedule" },
    lead: { hi: "मंदिर में प्रतिदिन दर्शन और आरती का पारंपरिक क्रम।", en: "The temple's traditional daily order of darshan and aarti." },
    opens: { hi: "मंदिर खुलता है", en: "Temple opens" },
    closes: { hi: "मंदिर बंद होता है", en: "Temple closes" },
  },
  etiquette: {
    title: { hi: "दर्शन के समय ध्यान रखें", en: "During Your Darshan" },
    points: [
      { hi: "पंक्ति में धैर्य से अपनी बारी की प्रतीक्षा करें", en: "Wait patiently for your turn in the queue" },
      { hi: "मंदिर परिसर में शांति और स्वच्छता बनाए रखें", en: "Keep the temple premises calm and clean" },
      { hi: "बुज़ुर्गों, बच्चों और दिव्यांग श्रद्धालुओं को पहले अवसर दें", en: "Give way to elders, children and divyang devotees" },
      { hi: "मंदिर कर्मचारियों और स्वयंसेवकों के निर्देशों का पालन करें", en: "Follow the instructions of temple staff and volunteers" },
    ] satisfies L[],
  },
  special: {
    title: { hi: "विशेष दिन व अवसर", en: "Special Darshan & Occasions" },
    lead: { hi: "इन दिनों मंदिर में विशेष श्रद्धा और भीड़ रहती है; जल्दी पहुँचें।", en: "These days draw special devotion and larger crowds; come early." },
    items: [
      { id: "tuesday", picture: "aartiThali", title: { hi: "मंगलवार दर्शन", en: "Tuesday Darshan" }, body: { hi: "हनुमान जी की उपासना का सबसे शुभ दिन।", en: "The most auspicious day for worshipping Hanuman ji." } },
      { id: "saturday", picture: "aartiLamps", title: { hi: "शनिवार दर्शन", en: "Saturday Darshan" }, body: { hi: "विशेष प्रार्थना और भक्ति का दिन।", en: "A day of special prayers and devotion." } },
      { id: "jayanti", picture: "festival", title: { hi: "हनुमान जयंती", en: "Hanuman Jayanti" }, body: { hi: "भव्य उत्सव और विशेष दर्शन।", en: "Grand celebrations and special darshan." } },
      { id: "magh-mela", picture: "maghMela", title: { hi: "माघ मेला दर्शन", en: "Magh Mela Darshan" }, body: { hi: "माघ मेले में भारी भीड़; समय और व्यवस्थाएँ बदल सकती हैं।", en: "Very large crowds during the Magh Mela; timings and arrangements may change." } },
    ] satisfies { id: string; picture: "aartiThali" | "aartiLamps" | "festival" | "maghMela"; title: L; body: L }[],
  },
  gallery: {
    title: { hi: "दर्शन झलक", en: "Darshan Gallery" },
    lead: { hi: "मंदिर, आरती, श्रृंगार और विशेष अवसरों की झलकियाँ।", en: "Glimpses of the temple, aarti, shringar and special occasions." },
    more: { hi: "पूरी गैलरी देखें", en: "View Full Gallery" },
  },
  plan: {
    title: { hi: "दर्शन के लिए यात्रा योजना", en: "Plan Your Visit for Darshan" },
    lead: { hi: "सुगम दर्शन के लिए ज़रूरी हर जानकारी।", en: "Everything you need for a smooth darshan." },
    items: [
      { id: "location", icon: "location", hash: "location", title: { hi: "स्थान", en: "Location" } },
      { id: "reach", icon: "car", hash: "reach", title: { hi: "कैसे पहुँचें", en: "How to Reach" }, body: { hi: "सड़क, रेल व हवाई मार्ग", en: "Road, Rail & Air" } },
      { id: "stay", icon: "bed", hash: "stay", title: { hi: "कहाँ ठहरें", en: "Where to Stay" }, body: { hi: "होटल व धर्मशालाएँ", en: "Hotels & Dharamshalas" } },
      { id: "guidelines", icon: "checklist", hash: "guidelines", title: { hi: "यात्री निर्देश", en: "Visitor Guidelines" }, body: { hi: "क्या करें, क्या न करें", en: "Do's & don'ts" } },
      { id: "facilities", icon: "wheelchair", hash: "facilities", title: { hi: "सुविधाएँ", en: "Facilities" }, body: { hi: "पेयजल, पार्किंग, सुगमता", en: "Water, parking, accessibility" } },
    ] satisfies { id: string; icon: string; hash: string; title: L; body?: L }[],
  },
  cta: {
    title: { hi: "अपनी दर्शन यात्रा आरंभ करें", en: "Begin Your Darshan Journey" },
    lead: { hi: "समय, मार्ग और सुविधाएँ देखें, और निश्चिंत होकर दर्शन करें।", en: "Check the timings, route and facilities, and come for darshan with peace of mind." },
    button: { hi: "यात्री मार्गदर्शिका", en: "Visitor Guide" },
  },
};
