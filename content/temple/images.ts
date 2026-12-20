/**
 * Image registry for the inner pages. All are AI artwork cut from the owner's design mockups
 * (2026-12-20) and are labelled "प्रतिनिधि चित्र" on screen; replace them with real, permitted
 * temple photos (docs/owner-todo.md, known-gaps #8). Alt text says "representative image".
 */
import albumAarti from "@/assets/temple/album-aarti.jpg";
import albumAartiLamps from "@/assets/temple/album-aarti-lamps.jpg";
import albumFestival from "@/assets/temple/album-festival.jpg";
import albumMaghMela from "@/assets/temple/album-magh-mela.jpg";
import albumShringar from "@/assets/temple/album-shringar.jpg";
import darshanWide from "@/assets/temple/darshan-wide.jpg";
import type { Picture } from "@/content/temple/home";
import { gallery, homeImages, prayagraj } from "@/content/temple/home";

const rep = { hi: " (प्रतिनिधि चित्र)", en: " (representative image)" };
const pic = (src: Picture["src"], hi: string, en: string): Picture => ({ src, alt: { hi: hi + rep.hi, en: en + rep.en } });

export const pictures = {
  darshanWide: pic(darshanWide, "पुष्प-मालाओं व सिंदूरी चोले से सजे लेटे हुए श्री हनुमान जी के दर्शन", "Darshan of Shri Hanuman ji in the reclining form, adorned with garlands and a sindoor chola"),
  darshanHero: homeImages.hero,
  darshanFace: { src: gallery.items[1].src, alt: gallery.items[1].alt },
  gate: homeImages.gate,
  ghats: homeImages.ghats,
  aartiThali: { src: gallery.items[2].src, alt: gallery.items[2].alt },
  aarti: pic(albumAarti, "भक्त के हाथों में प्रज्वलित आरती", "A lit aarti lamp held by a devotee"),
  aartiLamps: pic(albumAartiLamps, "संध्या के समय घाट पर जलते दीप", "Lamps lit on the ghats at dusk"),
  festival: pic(albumFestival, "भगवा ध्वजों के साथ उत्सव में उमड़े श्रद्धालु", "Devotees gathered for a festival with saffron flags"),
  maghMela: pic(albumMaghMela, "संगम तट पर माघ मेला", "The Magh Mela on the banks of the Sangam"),
  shringar: pic(albumShringar, "पुष्प-मालाओं के बीच मंदिर का घंटा", "A temple bell among flower garlands"),
  places: prayagraj.places,
} as const;
