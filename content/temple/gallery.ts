/**
 * /gallery copy and albums, from the owner's Gallery design (2026-12-20). Photo/video counts,
 * the video album and "Submit photos" (an upload flow) are left out: there are no real photos
 * yet and uploads need moderation and storage (Plan C4). Every picture is labelled as
 * representative until real, permitted photos replace them.
 */
import type { Picture } from "@/content/temple/home";
import { pictures } from "@/content/temple/images";
import type { Localized } from "@/lib/i18n";

type L = Localized<string>;

export type Album = { id: string; icon: string; title: L; items: { picture: Picture; caption: L }[] };

const cap = (hi: string, en: string): L => ({ hi, en });

export const galleryPage = {
  meta: {
    title: { hi: "गैलरी", en: "Gallery" },
    description: {
      hi: "श्री बड़े हनुमान जी मंदिर, प्रयागराज की चित्र-झलकियाँ: दर्शन, आरती, उत्सव, मंदिर परिसर, माघ मेला और श्रृंगार।",
      en: "A visual journey of Shri Bade Hanuman Ji Mandir, Prayagraj: darshan, aarti, festivals, the temple premises, the Magh Mela and shringar.",
    },
  },
  hero: {
    title: { hi: "गैलरी", en: "Gallery" },
    lead: { hi: "दिव्य दर्शन, अनुष्ठानों, उत्सवों और विशेष अवसरों की चित्र-यात्रा।", en: "A visual journey of the divine darshan, rituals, festivals and special occasions." },
  },
  navLabel: { hi: "एल्बम", en: "Albums" },
  featured: {
    title: { hi: "दिव्य दर्शन", en: "Divine Darshan" },
    body: {
      hi: "शयन मुद्रा में विराजमान श्री बड़े हनुमान जी की दिव्य झलक, दैनिक अनुष्ठान, उत्सव और मंदिर का भक्तिमय वातावरण।",
      en: "A glimpse of Shri Bade Hanuman Ji in the reclining form, the daily rituals, festivals and the devotional atmosphere of the temple.",
    },
  },
  notice: {
    hi: "ये चित्र प्रतिनिधि कलाकृतियाँ हैं। मंदिर की वास्तविक, अनुमति-प्राप्त तस्वीरें जल्द यहाँ जोड़ी जाएँगी।",
    en: "These are representative artworks. Real, permitted photographs of the temple will be added here soon.",
  },
  albumsTitle: { hi: "एल्बम", en: "Gallery Albums" },
  albums: [
    {
      id: "darshan",
      icon: "flower",
      title: cap("दर्शन", "Darshan"),
      items: [
        { picture: pictures.darshanWide, caption: cap("शयन मुद्रा में हनुमान जी", "Hanuman ji in the reclining form") },
        { picture: pictures.darshanFace, caption: cap("श्रृंगार दर्शन", "Shringar darshan") },
      ],
    },
    {
      id: "aarti",
      icon: "fire",
      title: cap("पूजा व आरती", "Puja & Rituals"),
      items: [
        { picture: pictures.aarti, caption: cap("आरती", "Aarti") },
        { picture: pictures.aartiThali, caption: cap("आरती की थाली", "The aarti lamp") },
        { picture: pictures.aartiLamps, caption: cap("संध्या के दीप", "Evening lamps") },
      ],
    },
    { id: "utsav", icon: "festival", title: cap("उत्सव व आयोजन", "Festivals & Events"), items: [{ picture: pictures.festival, caption: cap("उत्सव में श्रद्धालु", "Devotees at a festival") }] },
    { id: "parisar", icon: "landmark", title: cap("मंदिर परिसर", "Temple Premises"), items: [{ picture: pictures.gate, caption: cap("मंदिर प्रवेश द्वार", "Temple entrance") }] },
    {
      id: "magh-mela",
      icon: "flag",
      title: cap("माघ मेला", "Magh Mela"),
      items: [
        { picture: pictures.maghMela, caption: cap("संगम तट पर माघ मेला", "Magh Mela at the Sangam") },
        { picture: pictures.ghats, caption: cap("प्रयागराज के घाट", "The ghats of Prayagraj") },
      ],
    },
    { id: "shringar", icon: "bell", title: cap("श्रृंगार व सज्जा", "Alankar & Shringar"), items: [{ picture: pictures.shringar, caption: cap("पुष्प-सज्जा व घंटा", "Flowers and the temple bell") }] },
  ] satisfies Album[],
};
