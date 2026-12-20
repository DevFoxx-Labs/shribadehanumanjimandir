/**
 * DEMO content for /dev/components only (M1). It is NOT temple fact: timings, prices,
 * counts and distances are sample values from the design references and must be replaced
 * by the CMS (M5) with values confirmed by the temple. Verse texts are the public-domain
 * Hanuman Chalisa (Goswami Tulsidas); meanings are our own wording.
 */
import type { ArtId } from "@/content/ramdoot/art";
import type { Localized } from "@/lib/i18n";

type L = Localized<string>;

export const demoSchedule = {
  darshan: [
    { id: "morning", start: "05:00", end: "12:00", label: { hi: "प्रातः दर्शन", en: "Morning darshan" } },
    { id: "rest", start: "12:00", end: "13:00", label: { hi: "मध्याह्न विश्राम", en: "Midday rest" }, closed: true },
    { id: "afternoon", start: "13:00", end: "17:30", label: { hi: "अपराह्न दर्शन", en: "Afternoon darshan" } },
    { id: "evening", start: "17:30", end: "21:00", label: { hi: "संध्या दर्शन", en: "Evening darshan" } },
    { id: "night", start: "21:00", end: "22:30", label: { hi: "रात्रि दर्शन", en: "Night darshan" } },
  ],
  aarti: [
    { id: "mangala", time: "04:30", label: { hi: "मंगला आरती", en: "Mangala aarti" }, note: { hi: "शंख-ध्वनि व मंगल पाठ", en: "Conch and morning prayers" } },
    { id: "shringar", time: "07:00", label: { hi: "श्रृंगार आरती", en: "Shringar aarti" }, note: { hi: "दिव्य श्रृंगार दर्शन", en: "Darshan of the day's shringar" } },
    { id: "bhog", time: "11:30", label: { hi: "भोग आरती", en: "Bhog aarti" }, note: { hi: "भोग अर्पण", en: "Bhog offering" } },
    { id: "sandhya", time: "18:30", label: { hi: "संध्या आरती", en: "Sandhya aarti" }, note: { hi: "दीप, शंख-ध्वनि व सामूहिक चालीसा पाठ", en: "Lamps, conch and group chalisa path" } },
    { id: "shayan", time: "22:00", label: { hi: "शयन आरती", en: "Shayan aarti" }, note: { hi: "रात्रि विश्राम से पहले", en: "Before the night rest" } },
  ],
} as const;

/** Only open slots feed the status logic (rest is shown in the table but is closed). */
export const demoStatusSchedule = {
  darshan: demoSchedule.darshan.filter((s) => !("closed" in s)),
  aarti: demoSchedule.aarti,
};

export const demoNotices: L[] = [
  { hi: "मंगलवार व शनिवार को विशेष भीड़ — प्रातः जल्दी पहुँचें", en: "Heavy crowds on Tuesdays and Saturdays — come early in the morning" },
  { hi: "हनुमान जयंती पर अखंड रामायण पाठ — पंजीकरण खुला", en: "Akhand Ramayan path on Hanuman Jayanti — registration open" },
  { hi: "प्रत्येक शनिवार सायं सुंदरकांड पाठ", en: "Sundarkand path every Saturday evening" },
];

export const demoStats: { value: L; label: L }[] = [
  { value: { hi: "365 दिन", en: "365 days" }, label: { hi: "नित्य दर्शन की जानकारी", en: "of daily darshan info" } },
  { value: { hi: "4 पहर", en: "4 prahar" }, label: { hi: "दैनिक आरती", en: "daily aarti" } },
  { value: { hi: "40 चौपाई", en: "40 chaupai" }, label: { hi: "हनुमान चालीसा पाठ व अर्थ", en: "Hanuman Chalisa with meaning" } },
  { value: { hi: "12+ उत्सव", en: "12+ festivals" }, label: { hi: "वार्षिक पर्व व मेले", en: "yearly festivals & melas" } },
];

export const demoMantra = {
  text: { hi: "॥ ॐ श्री हनुमते नमः ॥", en: "॥ Om Shri Hanumate Namah ॥" },
  note: { hi: "— साहस, सुरक्षा और संकट-नाश हेतु", en: "— for courage, protection and relief from troubles" },
};

export const demoSeva = [
  { id: "chola", icon: "fire", popular: true, title: { hi: "चोला व सिंदूर अर्पण", en: "Chola & sindoor offering" }, body: { hi: "मंगलवार/शनिवार को आपके नाम व गोत्र से चोला अर्पण, वीडियो सहित।", en: "Chola offered in your name and gotra on Tuesday/Saturday, with video." }, price: 1100, cta: { hi: "बुक करें →", en: "Book →" } },
  { id: "sundarkand", icon: "book", title: { hi: "सुंदरकांड पाठ", en: "Sundarkand path" }, body: { hi: "संगीतमय सुंदरकांड पाठ — मंदिर में या आपके घर पर।", en: "Musical Sundarkand path — at the temple or at your home." }, price: 2100, cta: { hi: "बुक करें →", en: "Book →" } },
  { id: "prasad", icon: "gift", title: { hi: "प्रसाद सेवा", en: "Prasad seva" }, body: { hi: "बेसन/बूंदी लड्डू प्रसाद, सिंदूर व रक्षा-सूत्र, पूरे भारत में डिलीवरी।", en: "Besan/boondi laddoo prasad, sindoor and raksha-sutra, delivered across India." }, price: 351, cta: { hi: "मँगाएँ →", en: "Order →" } },
  { id: "daan", icon: "heart", title: { hi: "दान व भंडारा", en: "Donation & bhandara" }, body: { hi: "भंडारा, गौ-सेवा व मंदिर सेवा हेतु दान — रसीद सहित।", en: "Donate for bhandara, gau-seva and temple seva — with a receipt." }, price: null, cta: { hi: "दान करें →", en: "Donate →" } },
] as const;

export const demoPackages = [
  { id: "basic", title: { hi: "साधारण चोला", en: "Simple chola" }, body: { hi: "सिंदूर, चमेली तेल, पुष्प व संकल्प", en: "Sindoor, jasmine oil, flowers and sankalp" }, price: 1100 },
  { id: "special", popular: true, title: { hi: "विशेष चोला + श्रृंगार", en: "Special chola + shringar" }, body: { hi: "चोला, चाँदी वर्क, माला, लड्डू भोग, वीडियो", en: "Chola, silver leaf, garland, laddoo bhog, video" }, price: 2100 },
  { id: "maha", title: { hi: "महा चोला + सुंदरकांड", en: "Maha chola + Sundarkand" }, body: { hi: "विशेष चोला, संगीतमय सुंदरकांड पाठ, भंडारा अंश", en: "Special chola, musical Sundarkand path, bhandara share" }, price: 5100 },
] as const;

export const demoAddOns = [
  { id: "prasad", label: { hi: "प्रसाद घर भेजें (लड्डू, सिंदूर, रक्षा-सूत्र)", en: "Send prasad home (laddoo, sindoor, raksha-sutra)" }, price: 351 },
  { id: "chalisa11", label: { hi: "11 बार हनुमान चालीसा पाठ", en: "Hanuman Chalisa path 11 times" }, price: 501 },
  { id: "gau", label: { hi: "गौ-सेवा अंश", en: "Gau-seva share" }, price: 251 },
] as const;

export const demoVerses = [
  {
    n: 1,
    kind: { hi: "दोहा", en: "Doha" },
    text: ["श्रीगुरु चरन सरोज रज, निज मनु मुकुरु सुधारि।", "बरनउँ रघुबर बिमल जसु, जो दायकु फल चारि॥"],
    meaning: {
      hi: "श्री गुरु के चरण-कमलों की धूल से अपने मन रूपी दर्पण को स्वच्छ करके, मैं श्री रघुवीर के निर्मल यश का वर्णन करता हूँ, जो चारों फल देने वाला है।",
      en: "Cleansing the mirror of my mind with the dust of my Guru's lotus feet, I sing the pure glory of Shri Raghuvir, which grants the four fruits of life.",
    },
  },
  {
    n: 2,
    kind: { hi: "चौपाई", en: "Chaupai" },
    text: ["जय हनुमान ज्ञान गुन सागर।", "जय कपीस तिहुँ लोक उजागर॥"],
    meaning: {
      hi: "हे हनुमान जी, आपकी जय हो! आप ज्ञान और गुणों के सागर हैं। हे कपीश, आपकी जय हो — आप तीनों लोकों में प्रसिद्ध हैं।",
      en: "Victory to Hanuman ji, the ocean of wisdom and virtue. Victory to the lord of the vanaras, renowned in all three worlds.",
    },
  },
  {
    n: 3,
    kind: { hi: "चौपाई", en: "Chaupai" },
    text: ["राम दूत अतुलित बल धामा।", "अंजनि-पुत्र पवनसुत नामा॥"],
    meaning: {
      hi: "आप श्री राम के दूत और अतुलित बल के धाम हैं। आप अंजनी-पुत्र और पवनसुत नाम से जाने जाते हैं।",
      en: "You are Shri Ram's messenger and the abode of matchless strength, known as Anjani's son and the son of the wind.",
    },
  },
] as const;

export const demoAudio = [
  { id: "chalisa", piece: "blessingNamaste" as ArtId, title: { hi: "हनुमान चालीसा", en: "Hanuman Chalisa" }, meta: { hi: "पाठ · अर्थ सहित · 9:40", en: "Path · with meaning · 9:40" }, progress: 0.3 },
  { id: "bajrang", piece: "warriorGadaShoulder" as ArtId, title: { hi: "बजरंग बाण", en: "Bajrang Baan" }, meta: { hi: "पाठ · 6:15", en: "Path · 6:15" }, progress: 0 },
  { id: "sundarkand", piece: "warriorGadaRaised" as ArtId, title: { hi: "सुंदरकांड", en: "Sundarkand" }, meta: { hi: "संपूर्ण पाठ · 2:10:00", en: "Complete path · 2:10:00" }, progress: 0 },
  { id: "aarti", piece: "abhayaGlow" as ArtId, title: { hi: "हनुमान जी की आरती", en: "Hanuman ji's aarti" }, meta: { hi: "आरती कीजै हनुमान लला की · 4:05", en: "Aarti keejai Hanuman lala ki · 4:05" }, progress: 0 },
  { id: "ramstuti", piece: "meditating" as ArtId, title: { hi: "श्री राम स्तुति", en: "Shri Ram Stuti" }, meta: { hi: "श्री रामचंद्र कृपालु भजु मन · 5:20", en: "Shri Ramchandra kripalu bhaju man · 5:20" }, progress: 0 },
] as const;

export const demoFestivals = [
  { id: "tue-sat", big: { hi: "मंगल–शनि", en: "Tue–Sat" }, sub: { hi: "हर सप्ताह", en: "every week" }, title: { hi: "विशेष हनुमान दर्शन", en: "Special Hanuman darshan" }, body: { hi: "चोला अर्पण, चालीसा पाठ व विशेष श्रृंगार।", en: "Chola offering, chalisa path and special shringar." } },
  { id: "magh", big: { hi: "जन–फर", en: "Jan–Feb" }, sub: { hi: "2027", en: "2027" }, title: { hi: "माघ मेला", en: "Magh Mela" }, body: { hi: "संगम स्नान के बाद दर्शन हेतु भारी भीड़ — यात्रा गाइड पढ़ें।", en: "Large crowds after the Sangam bath — read the travel guide." } },
  { id: "ramnavami", big: { hi: "चैत्र", en: "Chaitra" }, sub: { hi: "शुक्ल नवमी", en: "Shukla Navami" }, title: { hi: "श्री राम नवमी", en: "Shri Ram Navami" }, body: { hi: "राम जन्मोत्सव, राम दरबार श्रृंगार व भजन संध्या।", en: "Ram's birth celebration, Ram Darbar shringar and bhajan evening." } },
  { id: "jayanti", big: { hi: "चैत्र", en: "Chaitra" }, sub: { hi: "पूर्णिमा", en: "Purnima" }, title: { hi: "श्री हनुमान जयंती", en: "Shri Hanuman Jayanti" }, body: { hi: "अखंड रामायण, भंडारा व विशेष आरती।", en: "Akhand Ramayan, bhandara and special aarti." } },
] as const;

export const demoReach = [
  { id: "rail", icon: "train", label: { hi: "नज़दीकी रेलवे स्टेशन", en: "Nearest railway station" }, value: { hi: "— किमी", en: "— km" } },
  { id: "air", icon: "plane", label: { hi: "नज़दीकी हवाई अड्डा", en: "Nearest airport" }, value: { hi: "— किमी", en: "— km" } },
  { id: "bus", icon: "bus", label: { hi: "बस स्टैंड", en: "Bus stand" }, value: { hi: "— किमी", en: "— km" } },
  { id: "parking", icon: "car", label: { hi: "पार्किंग सुविधा", en: "Parking" }, value: { hi: "पुष्टि बाकी", en: "to be confirmed" } },
] as const;

export const demoRules: L[] = [
  { hi: "शालीन वस्त्र", en: "Modest clothing" },
  { hi: "जूते बाहर उतारें", en: "Leave footwear outside" },
  { hi: "गर्भगृह में फ़ोटो वर्जित", en: "No photos in the sanctum" },
  { hi: "कतार का पालन करें", en: "Keep to the queue" },
  { hi: "कीमती सामान सँभालें", en: "Mind your valuables" },
];

export const demoGallery: { id: string; tone: ArtTone; piece?: ArtId; caption: L }[] = [
  { id: "serene", tone: "sindoor", piece: "sereneStanding", caption: { hi: "शांत भाव", en: "Serene" } },
  { id: "meditating", tone: "maroon", piece: "meditating", caption: { hi: "ध्यान मुद्रा", en: "In meditation" } },
  { id: "abhaya", tone: "dusk", piece: "abhayaStorm", caption: { hi: "आशीर्वाद", en: "Blessing" } },
  { id: "temple", tone: "dusk", caption: { hi: "प्रतिनिधि चित्र · मंदिर की फ़ोटो", en: "Placeholder · temple photo" } },
  { id: "sangam", tone: "river", caption: { hi: "प्रतिनिधि चित्र · संगम तट", en: "Placeholder · Sangam ghat" } },
];

export type ArtTone = "sindoor" | "maroon" | "dusk" | "night" | "river";

export const demoArticles = [
  { id: "a1", tone: "sindoor" as ArtTone, piece: "warriorGadaRaised" as ArtId, category: { hi: "इतिहास", en: "History" }, title: { hi: "हनुमान जी के 11 प्रेरक प्रसंग", en: "11 inspiring episodes of Hanuman ji" }, excerpt: { hi: "रामायण से लेकर लोक-कथाओं तक, संकटमोचन की कृपा के प्रसंग।", en: "From the Ramayan to folk tales — stories of Sankatmochan's grace." }, author: { hi: "लेखक का नाम", en: "Author name" }, minutes: 6 },
  { id: "a2", tone: "maroon" as ArtTone, category: { hi: "राम कथा", en: "Ram Katha" }, title: { hi: "राम दरबार में हनुमान जी का स्थान क्यों विशेष है", en: "Why Hanuman ji's place in the Ram Darbar is special" }, excerpt: { hi: "सेवा, समर्पण और भक्ति का अर्थ — सरल भाषा में।", en: "The meaning of seva, surrender and bhakti — in simple words." }, author: { hi: "लेखक का नाम", en: "Author name" }, minutes: 5 },
  { id: "a3", tone: "river" as ArtTone, category: { hi: "यात्रा गाइड", en: "Travel guide" }, title: { hi: "माघ मेला 2027: कैसे पहुँचें, कहाँ रुकें", en: "Magh Mela 2027: how to reach, where to stay" }, excerpt: { hi: "स्नान तिथियाँ, पार्किंग, ठहरने और दर्शन की पूरी जानकारी।", en: "Bathing dates, parking, stays and darshan — all in one place." }, author: { hi: "लेखक का नाम", en: "Author name" }, minutes: 8 },
];

export const demoFaqs: { q: L; a: L }[] = [
  { q: { hi: "दर्शन का सबसे अच्छा समय कौन-सा है?", en: "What is the best time for darshan?" }, a: { hi: "मंगला आरती के बाद प्रातः भीड़ प्रायः कम रहती है। मंगलवार व शनिवार को जल्दी पहुँचें। (डेमो उत्तर)", en: "Crowds are usually smaller in the early morning after the Mangala aarti. Come early on Tuesdays and Saturdays. (demo answer)" } },
  { q: { hi: "क्या ऑनलाइन पूजा का वीडियो मिलता है?", en: "Do I get a video of an online puja?" }, a: { hi: "सेवा बुकिंग शुरू होने पर हर पूजा का वीडियो 24 घंटे में WhatsApp पर भेजा जाएगा। (डेमो उत्तर)", en: "Once seva booking starts, each puja's video will be sent on WhatsApp within 24 hours. (demo answer)" } },
  { q: { hi: "प्रसाद कितने दिनों में पहुँचता है?", en: "How long does prasad take to arrive?" }, a: { hi: "प्रसाद सेवा FSSAI पंजीकरण के बाद ही शुरू होगी; तब डिलीवरी समय यहाँ लिखा जाएगा। (डेमो उत्तर)", en: "The prasad service starts only after FSSAI registration; delivery times will be listed here then. (demo answer)" } },
  { q: { hi: "दान की रसीद व 80G प्रमाण-पत्र कैसे मिलेगा?", en: "How do I get a donation receipt and 80G certificate?" }, a: { hi: "हर दान की रसीद मिलेगी; 80G केवल तभी लिखा जाएगा जब ट्रस्ट के पास वैध 80G पंजीकरण हो। (डेमो उत्तर)", en: "Every donation gets a receipt; 80G is shown only if the trust holds a valid 80G registration. (demo answer)" } },
];

export const demoDarbar = {
  eyebrow: { hi: "श्री राम दरबार", en: "Shri Ram Darbar" },
  title: { hi: "जहाँ राम, वहाँ हनुमान", en: "Where there is Ram, there is Hanuman" },
  body: {
    hi: "श्री राम, माता सीता, लक्ष्मण जी और चरणों में विराजमान हनुमान जी — राम दरबार भक्ति, मर्यादा और सेवा का सबसे सुंदर रूप है। यहाँ पढ़ें स्तुतियाँ, कथाएँ और राम नाम की महिमा।",
    en: "Shri Ram, Mata Sita, Lakshman ji and Hanuman ji seated at their feet — the Ram Darbar is the most beautiful form of devotion, dignity and service. Read the stutis, stories and the glory of Ram naam.",
  },
  doha: { hi: "राम काज कीन्हे बिनु मोहि कहाँ बिश्राम॥", en: "राम काज कीन्हे बिनु मोहि कहाँ बिश्राम॥" },
  links: [
    { hi: "श्री राम स्तुति", en: "Shri Ram Stuti" },
    { hi: "राम रक्षा स्तोत्र", en: "Ram Raksha Stotra" },
    { hi: "राम कथा व प्रसंग", en: "Ram Katha & episodes" },
    { hi: "राम नवमी उत्सव", en: "Ram Navami festival" },
  ] as L[],
  count: 108432,
};

export const demoDonation = {
  purposes: [
    { id: "bhandara", label: { hi: "भंडारा", en: "Bhandara" } },
    { id: "gau", label: { hi: "गौ-सेवा", en: "Gau-seva" } },
    { id: "mandir", label: { hi: "मंदिर सेवा", en: "Temple seva" } },
    { id: "deep", label: { hi: "दीपदान", en: "Deepdaan" } },
  ],
  amounts: [101, 501, 1100, 2100, 5100],
} as const;

export const demoLive = {
  title: { hi: "संध्या आरती — सीधा प्रसारण", en: "Sandhya aarti — live" },
  shringar: { hi: "लाल चोला, गेंदा माला · पुजारी जी द्वारा (डेमो)", en: "Red chola, marigold garland · by the pujari (demo)" },
  viewers: "2.4k",
};
