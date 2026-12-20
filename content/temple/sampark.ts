/**
 * Contact page copy (Plan B6, PRD PAR-80). Every contact value comes from lib/site.ts (env)
 * or content/facts.ts; this file holds only labels and guidance text.
 */
export const samparkPage = {
  meta: {
    title: { hi: "संपर्क", en: "Contact" },
    description: {
      hi: "श्री बड़े हनुमान जी मंदिर, प्रयागराज से संपर्क: पता, फ़ोन, ईमेल, कार्यालय समय और शिकायत अधिकारी।",
      en: "Contact Shri Bade Hanuman Ji Mandir, Prayagraj: address, phone, email, office hours and the Grievance Officer.",
    },
  },
  hero: {
    title: { hi: "संपर्क", en: "Contact" },
    lead: { hi: "मंदिर कार्यालय से संपर्क करें, या शिकायत अधिकारी को लिखें।", en: "Reach the temple office, or write to the Grievance Officer." },
  },
  office: { hi: "मंदिर कार्यालय", en: "Temple office" },
  address: { hi: "पता", en: "Address" },
  phone: { hi: "फ़ोन", en: "Phone" },
  email: { hi: "ईमेल", en: "Email" },
  officeHours: { hi: "कार्यालय समय", en: "Office hours" },
  whatsapp: { hi: "व्हाट्सऐप चैनल", en: "WhatsApp channel" },
  whatsappAction: { hi: "चैनल से जुड़ें", en: "Join the channel" },
  map: { hi: "नक्शे में देखें", en: "Open in Maps" },
  call: { hi: "कॉल करें", en: "Call" },
  write: { hi: "ईमेल लिखें", en: "Write an email" },
  newTab: { hi: "(नए टैब में खुलेगा)", en: "(opens in a new tab)" },
  grievance: {
    title: { hi: "शिकायत अधिकारी", en: "Grievance Officer" },
    lead: {
      hi: "इस पोर्टल या आपके निजी डेटा से जुड़ी शिकायत शिकायत अधिकारी को ईमेल करें। यह सेवा निःशुल्क है।",
      en: "Email the Grievance Officer about this portal or your personal data. This is free of charge.",
    },
    name: { hi: "नाम", en: "Name" },
    times: (ack: number, days: number) => ({
      hi: `हम ${ack} घंटे में प्राप्ति की सूचना देंगे और ${days} दिनों में समाधान करेंगे।`,
      en: `We acknowledge within ${ack} hours and resolve within ${days} days.`,
    }),
    board: {
      hi: "उत्तर से संतुष्ट न होने पर आप भारत के डेटा संरक्षण बोर्ड (Data Protection Board of India) में शिकायत कर सकते हैं।",
      en: "If you are not satisfied with the reply, you may complain to the Data Protection Board of India.",
    },
  },
  safety: {
    title: { hi: "सावधान रहें", en: "Stay safe" },
    points: [
      { hi: "मंदिर या यह पोर्टल कभी फ़ोन पर OTP, PIN या कार्ड नंबर नहीं माँगता।", en: "Neither the temple nor this portal ever asks for an OTP, PIN or card number by phone." },
      { hi: "केवल इसी पेज पर दिए गए संपर्क ही आधिकारिक हैं।", en: "Only the contacts on this page are official." },
      { hi: "मौके पर आपात स्थिति में मंदिर के स्वयंसेवकों या पुलिस से संपर्क करें।", en: "In an emergency on site, contact the temple volunteers or the police." },
    ],
  },
  noForm: {
    hi: "इस पेज पर कोई फ़ॉर्म नहीं है और हम यहाँ आपकी कोई जानकारी नहीं लेते।",
    en: "There is no form on this page and we collect nothing from you here.",
  },
};
