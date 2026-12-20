/**
 * Home page copy (owner's home design, 2026-12-20), Hindi + English. Facts that can drift
 * (times, address, distances) are NOT here: timings come from content/temple/timings.ts and
 * contact/location from content/facts.ts. Descriptions avoid promised results (DESIGN v2 §7):
 * "believed to", "offer", not "will grant".
 */
import type { StaticImageData } from "next/image";
import akshayavat from "@/assets/temple/place-akshayavat.jpg";
import allahabadFort from "@/assets/temple/place-allahabad-fort.jpg";
import darshanHero from "@/assets/temple/darshan-hero.jpg";
import galleryAarti from "@/assets/temple/gallery-aarti.jpg";
import galleryDarshan from "@/assets/temple/gallery-darshan.jpg";
import ghatsPanorama from "@/assets/temple/ghats-panorama.jpg";
import templeGate from "@/assets/temple/temple-gate.jpg";
import triveniSangam from "@/assets/temple/place-triveni-sangam.jpg";
import type { Localized } from "@/lib/i18n";
import type { Feature, RouteKey } from "@/lib/routes";

type L = Localized<string>;
export type Picture = { src: StaticImageData; alt: L };

/**
 * Images are AI artwork cut from the owner's design mockups (labelled "प्रतिनिधि चित्र" on
 * screen). Replace them with real, permitted temple photos (docs/owner-todo.md).
 */
export const homeImages = {
  hero: {
    src: darshanHero,
    alt: { hi: "गर्भगृह में पुष्प-माला व सिंदूरी चोले से सजे लेटे हुए श्री हनुमान जी (प्रतिनिधि चित्र)", en: "Shri Hanuman ji in the reclining form, adorned with garlands and a sindoor chola, in the sanctum (representative image)" },
  },
  gate: {
    src: templeGate,
    alt: { hi: "श्री बड़े हनुमान जी मंदिर, प्रयागराज का लाल-सुनहरा प्रवेश द्वार, भगवा ध्वजों के साथ (प्रतिनिधि चित्र)", en: "The red-and-gold entrance gate of Shri Bade Hanuman Ji Mandir, Prayagraj, with saffron flags (representative image)" },
  },
  ghats: {
    src: ghatsPanorama,
    alt: { hi: "सूर्यास्त के समय प्रयागराज के घाट और नावें (प्रतिनिधि चित्र)", en: "Prayagraj ghats and boats at sunset (representative image)" },
  },
} satisfies Record<string, Picture>;

export const hero = {
  invocation: { hi: "॥ जय श्री हनुमते नमः ॥", en: "॥ Jai Shri Hanumate Namah ॥" },
  lead: { hi: "त्रिवेणी संगम के तट पर पावन दर्शन", en: "A sacred darshan at the Triveni Sangam" },
  planVisit: { hi: "दर्शन की योजना बनाएँ", en: "Plan Your Visit" },
  watchLive: { hi: "लाइव दर्शन देखें", en: "Watch Live Darshan" },
  links: [
    { label: { hi: "मंदिर समय", en: "Temple timings" }, href: "#plan-darshan" },
    { label: { hi: "आरती", en: "Aarti" }, href: "#aarti-schedule" },
    { label: { hi: "यात्रा मार्गदर्शिका", en: "Travel guide" }, href: "#visitor-guide" },
  ],
  imageTag: { hi: "प्रतिनिधि चित्र", en: "Representative image" },
};

export type QuickAction =
  | { id: string; icon: string; label: L; route: RouteKey; feature?: Feature }
  | { id: string; icon: string; label: L; href: string };

export const quickActions: QuickAction[] = [
  { id: "live", icon: "live", label: { hi: "लाइव दर्शन", en: "Live Darshan" }, route: "live" },
  { id: "timings", icon: "clock", label: { hi: "मंदिर समय", en: "Temple Timings" }, href: "#plan-darshan" },
  { id: "aarti", icon: "fire", label: { hi: "आरती समय", en: "Aarti Schedule" }, href: "#aarti-schedule" },
  { id: "puja", icon: "calendar", label: { hi: "पूजा बुक करें", en: "Book Puja" }, route: "seva", feature: "sevaBooking" },
  { id: "daan", icon: "donate", label: { hi: "दान करें", en: "Make Donation" }, route: "daan" },
  { id: "directions", icon: "location", label: { hi: "मार्ग देखें", en: "Get Directions" }, href: "#location" },
];

export const discover = {
  title: { hi: "मंदिर के दर्शन", en: "Discover the Temple" },
  body: {
    hi: "श्री बड़े हनुमान जी मंदिर, जिसे लेटे हनुमान मंदिर भी कहा जाता है, प्रयागराज का एक पूज्य मंदिर है जहाँ हनुमान जी लेटी हुई (शयन) मुद्रा में विराजमान हैं। त्रिवेणी संगम और इलाहाबाद किले के समीप स्थित यह प्राचीन मंदिर, विशेषकर माघ मेला और महाकुंभ के समय, आस्था का बड़ा केंद्र है।",
    en: "Shri Bade Hanuman Ji Mandir, also known as Lete Hanuman Mandir, is a revered temple in Prayagraj where Lord Hanuman is enshrined in a reclining (lete) posture. Located near the Triveni Sangam and Allahabad Fort, this ancient temple is a major centre of devotion, especially during the Magh Mela and Maha Kumbh.",
  },
  features: [
    { icon: "flower", label: { hi: "अनूठी शयन मुद्रा", en: "Unique reclining form" } },
    { icon: "waves", label: { hi: "त्रिवेणी संगम के समीप", en: "Near Triveni Sangam" } },
    { icon: "landmark", label: { hi: "प्रयागराज की पावन धरोहर", en: "A revered Prayagraj landmark" } },
  ],
  more: { hi: "मंदिर का इतिहास पढ़ें", en: "Explore Temple History" },
};

export const planDarshan = {
  title: { hi: "दर्शन की योजना बनाएँ", en: "Plan Your Darshan" },
  timingsTitle: { hi: "मंदिर समय", en: "Temple Timings" },
  openDaily: { hi: "प्रतिदिन खुला", en: "Open Daily" },
  aartiTitle: { hi: "आरती समय", en: "Aarti Schedule" },
  bestTimeTitle: { hi: "दर्शन का उत्तम समय", en: "Best Time to Visit" },
  bestTime: [
    { hi: "शांत दर्शन के लिए प्रातःकाल", en: "Early morning for a peaceful darshan" },
    { hi: "मंगलवार व शनिवार (विशेष शुभ दिन)", en: "Tuesdays & Saturdays (especially auspicious)" },
  ],
  locationTitle: { hi: "स्थान", en: "Location" },
  viewMap: { hi: "नक्शा देखें", en: "View Map" },
  festivalNote: { hi: "पर्व व मेलों पर समय बदल सकता है", en: "Timings may change on festivals and mela days" },
  status: {
    open: { hi: "अभी दर्शन खुले हैं", en: "Open for darshan now" },
    closed: { hi: "अभी दर्शन बंद हैं", en: "Closed for darshan now" },
    closedToday: { hi: "आज मंदिर बंद है", en: "The temple is closed today" },
    aartiNow: { hi: "अभी आरती चल रही है", en: "Aarti in progress" },
    nextAarti: { hi: "अगली आरती", en: "Next aarti" },
    today: { hi: "आज", en: "today" },
    tomorrow: { hi: "कल", en: "tomorrow" },
  },
  addressNote: { hi: "पूरा पता", en: "Full address" },
};

export const seva = {
  title: { hi: "पूजा व सेवा", en: "Puja & Seva" },
  lead: { hi: "मंदिर में विभिन्न पूजाओं और सेवाओं के माध्यम से अपनी भक्ति अर्पित करें।", en: "Offer your devotion through various pujas and sevas at the temple." },
  book: { hi: "बुक करें", en: "Book Now" },
  all: { hi: "सभी पूजा व सेवा देखें", en: "Explore All Puja & Seva" },
  items: [
    { id: "hanuman-puja", icon: "flower", title: { hi: "हनुमान पूजा", en: "Hanuman Puja" }, body: { hi: "बल, सुरक्षा और साहस की कामना से हनुमान जी की पूजा।", en: "A puja to Lord Hanuman, offered for strength, protection and courage." } },
    { id: "sundarkand", icon: "book", title: { hi: "सुंदरकांड पाठ", en: "Sundarkand Path" }, body: { hi: "शांति और संकट-निवारण की भावना से सुंदरकांड का पावन पाठ।", en: "A sacred recitation of the Sundarkand, offered for peace and the removal of obstacles." } },
    { id: "chalisa", icon: "bookOpen", title: { hi: "हनुमान चालीसा पाठ", en: "Hanuman Chalisa Path" }, body: { hi: "सामूहिक या व्यक्तिगत हनुमान चालीसा पाठ।", en: "A collective or individual recitation of the Hanuman Chalisa." } },
    { id: "chola", icon: "shirt", title: { hi: "चोला अर्पण", en: "Chola Arpan" }, body: { hi: "श्रद्धा से हनुमान जी को पावन चोला अर्पित करें।", en: "Offer a sacred chola to Lord Hanuman with devotion." } },
    { id: "bhog", icon: "bowl", title: { hi: "भोग सेवा", en: "Bhog Seva" }, body: { hi: "हनुमान जी को भोग अर्पित करें और प्रसाद पाएँ।", en: "Offer bhog (sacred food) to Lord Hanuman and receive prasad." } },
    { id: "aarti", icon: "fire", title: { hi: "आरती सेवा", en: "Aarti Seva" }, body: { hi: "दैनिक आरती में सहभागी बनें और इस दिव्य परंपरा का हिस्सा बनें।", en: "Take part in the daily aarti and be part of the divine tradition." } },
  ],
};

export const offerings = {
  title: { hi: "ऑनलाइन सेवा व भक्ति अर्पण", en: "Online Seva & Devotional Offerings" },
  lead: { hi: "कहीं से भी श्री बड़े हनुमान जी मंदिर की भक्ति से जुड़ें।", en: "Experience the devotion of Shri Bade Hanuman Ji Mandir from anywhere." },
  items: [
    { id: "book-puja", icon: "calendar", route: "seva", feature: "sevaBooking", title: { hi: "पूजा बुक करें", en: "Book a Puja" }, body: { hi: "विभिन्न पूजाओं व सेवाओं में से चुनें और अपनी तिथि तय करें।", en: "Choose from various pujas and sevas and pick your preferred date." }, cta: { hi: "पूजा बुक करें", en: "Book Now" } },
    { id: "daan", icon: "donate", route: "daan", feature: "donations", title: { hi: "संकल्प व दान", en: "Sankalp & Donation" }, body: { hi: "अपना संकल्प अर्पित करें और मंदिर की धार्मिक सेवाओं व रखरखाव में सहयोग दें।", en: "Offer your sankalp and contribute to the temple's religious services and upkeep." }, cta: { hi: "सहयोग करें", en: "Contribute" } },
    { id: "prasad", icon: "gift", route: "prasad", feature: "prasadShop", title: { hi: "प्रसाद व पूजा किट", en: "Prasad & Pooja Kit" }, body: { hi: "मंदिर का प्रसाद और विशेष पूजा किट मँगाएँ, आपके द्वार तक।", en: "Order temple prasad and special pooja kits, delivered to your doorstep." }, cta: { hi: "मँगाएँ", en: "Order Now" } },
    { id: "sponsor-aarti", icon: "lamp", route: "seva", feature: "sevaBooking", title: { hi: "आरती सेवा अर्पित करें", en: "Sponsor an Aarti" }, body: { hi: "अपने या परिवार के नाम से मंगला या संध्या आरती की सेवा अर्पित करें।", en: "Sponsor the daily Mangala or Sandhya aarti in your or your family's name." }, cta: { hi: "सेवा अर्पित करें", en: "Sponsor Now" } },
    { id: "live", icon: "live", route: "live", feature: "liveDarshan", title: { hi: "लाइव दर्शन", en: "Live Darshan" }, body: { hi: "दुनिया में कहीं से भी श्री बड़े हनुमान जी के दिव्य दर्शन करें।", en: "Join the divine darshan of Shri Bade Hanuman Ji from anywhere in the world." }, cta: { hi: "दर्शन करें", en: "Watch Now" } },
    { id: "festival", icon: "festival", route: "utsav", feature: "sevaBooking", title: { hi: "उत्सव सेवा", en: "Festival Seva" }, body: { hi: "प्रमुख पर्वों, माघ मेला और महाकुंभ में विशेष पूजा व सेवा में भाग लें।", en: "Take part in special pujas and sevas during major festivals, the Magh Mela and Maha Kumbh." }, cta: { hi: "देखें", en: "Explore" } },
  ] satisfies { id: string; icon: string; route: RouteKey; feature: Feature; title: L; body: L; cta: L }[],
};

export const prayagraj = {
  title: { hi: "मंदिर के आसपास प्रयागराज", en: "Explore Prayagraj Around the Temple" },
  lead: { hi: "श्री बड़े हनुमान जी मंदिर के समीप पावन और ऐतिहासिक स्थल।", en: "Visit the sacred and historic places near Shri Bade Hanuman Ji Mandir." },
  places: [
    { id: "triveni", src: triveniSangam, title: { hi: "त्रिवेणी संगम", en: "Triveni Sangam" }, body: { hi: "गंगा, यमुना और सरस्वती का पावन संगम।", en: "The sacred confluence of the Ganga, Yamuna and Saraswati." }, alt: { hi: "नावों के साथ त्रिवेणी संगम (प्रतिनिधि चित्र)", en: "Triveni Sangam with boats (representative image)" } },
    { id: "akshayavat", src: akshayavat, title: { hi: "अक्षयवट", en: "Akshayavat" }, body: { hi: "प्रयागराज का अमर वटवृक्ष, आस्था से ओतप्रोत।", en: "The immortal banyan tree of Prayagraj, steeped in faith." }, alt: { hi: "विशाल अक्षयवट वृक्ष (प्रतिनिधि चित्र)", en: "The great Akshayavat banyan tree (representative image)" } },
    { id: "fort", src: allahabadFort, title: { hi: "इलाहाबाद किला", en: "Allahabad Fort" }, body: { hi: "त्रिवेणी संगम के समीप ऐतिहासिक किला।", en: "A historic fort near the Triveni Sangam." }, alt: { hi: "इलाहाबाद किले की प्राचीर (प्रतिनिधि चित्र)", en: "The ramparts of Allahabad Fort (representative image)" } },
  ],
  plan: { hi: "अपनी यात्रा योजना बनाएँ", en: "Build Your Visit Plan" },
};

export const visitorGuide = {
  title: { hi: "यात्री मार्गदर्शिका", en: "Visitor Guide" },
  items: [
    { id: "reach", icon: "car", route: "yatra", hash: "reach", title: { hi: "कैसे पहुँचें", en: "How to Reach" }, body: { hi: "सड़क, रेल व हवाई मार्ग", en: "Road, Rail & Air" } },
    { id: "stay", icon: "bed", route: "yatra", hash: "stay", title: { hi: "कहाँ ठहरें", en: "Where to Stay" }, body: { hi: "होटल व धर्मशालाएँ", en: "Hotels & Dharamshalas" } },
    { id: "tips", icon: "checklist", route: "yatra", hash: "tips", title: { hi: "यात्रा सुझाव", en: "Travel Tips" }, body: { hi: "सुगम यात्रा के लिए क्या करें, क्या न करें", en: "Do's & don'ts for a smooth visit" } },
    { id: "access", icon: "wheelchair", route: "yatra", hash: "facilities", title: { hi: "सुगमता व सुविधाएँ", en: "Accessibility & Facilities" }, body: { hi: "रैंप, सहायता व आवश्यक सुविधाएँ", en: "Ramps, assistance and basic amenities" } },
    { id: "faq", icon: "help", route: "faq", title: { hi: "प्रश्नोत्तर", en: "FAQs" }, body: { hi: "सामान्य प्रश्न व उपयोगी उत्तर", en: "Common questions and helpful answers" } },
  ] satisfies { id: string; icon: string; route: RouteKey; hash?: string; title: L; body: L }[],
};

export const gallery = {
  title: { hi: "गैलरी", en: "Gallery" },
  viewAll: { hi: "सभी फ़ोटो देखें", en: "View All Photos" },
  items: [
    { id: "exterior", src: templeGate, caption: { hi: "मंदिर प्रवेश द्वार", en: "Temple Exterior" }, alt: { hi: "मंदिर का प्रवेश द्वार (प्रतिनिधि चित्र)", en: "The temple's entrance gate (representative image)" } },
    { id: "darshan", src: galleryDarshan, caption: { hi: "हनुमान जी के दर्शन", en: "Hanuman Darshan" }, alt: { hi: "श्री हनुमान जी के मुख का श्रृंगार दर्शन (प्रतिनिधि चित्र)", en: "Darshan of Shri Hanuman ji's adorned face (representative image)" } },
    { id: "aarti", src: galleryAarti, caption: { hi: "आरती व उत्सव", en: "Aarti & Festivals" }, alt: { hi: "प्रज्वलित आरती की थाली (प्रतिनिधि चित्र)", en: "A lit aarti lamp (representative image)" } },
  ],
};
