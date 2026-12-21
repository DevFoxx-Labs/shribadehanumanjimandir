/**
 * राम नाम लेखन (Plan I, PRD RAM-02). Claims are phrased as tradition and belief ("मान्यता है"),
 * never as promised results (PRD §6.11, DESIGN §6).
 */
import type { Localized } from "@/lib/i18n";

type L = Localized<string>;
const L = (hi: string, en: string): L => ({ hi, en });

export const NAAM_PER_PAGE = 108;
/** Personal milestones (PRD RAM-02: 1,008 and 11,000 naam). */
export const NAAM_MILESTONES = [1_008, 11_000, 1_08_000] as const;
export const nextMilestone = (naam: number): number | null => NAAM_MILESTONES.find((m) => m > naam) ?? null;

export const ramNaamText = {
  meta: {
    title: L("राम नाम लेखन", "Ram Naam Lekhan"),
    description: L("ऑनलाइन राम नाम लेखन: 108 राम नाम का एक पृष्ठ लिखें और भक्तों के सामूहिक लेखन में जुड़ें।", "Write Ram naam online: fill a page of 108 and join the devotees' shared count."),
  },
  hero: {
    title: L("राम नाम लेखन", "Ram Naam Lekhan"),
    lead: L("हनुमान जी को राम नाम सबसे प्रिय है। एक-एक राम नाम लिखकर 108 का पृष्ठ पूरा करें।", "Ram naam is dearest to Hanuman ji. Write it one at a time to fill a page of 108."),
  },
  intro: L(
    "परंपरा में राम नाम लेखन को जप का ही एक रूप माना जाता है; मान्यता है कि श्रद्धा से लिखा गया हर नाम मन को शांत करता है। यहाँ लिखा गया हर पूरा पृष्ठ सभी भक्तों के सामूहिक लेखन में जुड़ता है।",
    "In tradition, writing Ram naam is held to be a form of japa; many devotees believe each name written with faith calms the mind. Every full page written here joins the devotees' shared count.",
  ),
  write: L("राम", "राम"),
  writeLabel: L("एक राम नाम लिखें", "Write one Ram naam"),
  typeLabel: L("या यहाँ \"राम\" टाइप करें", "or type \"राम\" / \"ram\" here"),
  progress: L("इस पृष्ठ पर {n} / 108", "{n} / 108 on this page"),
  pageDone: L("पृष्ठ पूर्ण हुआ। जय श्री राम!", "Page complete. Jai Shri Ram!"),
  saving: L("पृष्ठ जोड़ा जा रहा है…", "Adding the page…"),
  newPage: L("नया पृष्ठ", "New page"),
  retry: L("फिर से जोड़ें", "Try adding again"),
  thisVisit: L("इस बार आपने: {n} राम नाम", "This visit: {n} Ram naam"),
  mine: L("आपके खाते में कुल: {n} राम नाम", "Your account total: {n} Ram naam"),
  milestone: L("अगला पड़ाव: {m} राम नाम", "Next milestone: {m} Ram naam"),
  reached: L("आपने {m} राम नाम पूरे किए। जय श्री राम!", "You have completed {m} Ram naam. Jai Shri Ram!"),
  site: L("सभी भक्तों का कुल लेखन", "Written by all devotees"),
  siteUnit: L("राम नाम", "Ram naam"),
  saveNote: L("पृष्ठ पूरा होने पर ही गिना जाता है। साइन इन हों तो आपके खाते में भी जुड़ता है; नहीं तो हम आपके बारे में कुछ नहीं रखते।", "A page is counted only when it is full. If you are signed in it is also added to your account; otherwise we keep nothing about you."),
  errors: {
    throttled: L("बहुत अधिक पृष्ठ बहुत जल्दी। थोड़ी देर बाद फिर जोड़ें।", "Too many pages too quickly. Please add it again in a little while."),
    fast: L("पृष्ठ बहुत जल्दी पूरा हुआ। कृपया एक-एक नाम श्रद्धा से लिखें।", "That page was finished too quickly. Please write each name with care."),
    invalid: L("यह पृष्ठ जोड़ा नहीं जा सका। नया पृष्ठ शुरू करें।", "This page could not be added. Please start a new page."),
    generic: L("पृष्ठ अभी नहीं जुड़ा (नेटवर्क?)। फिर से जोड़ें।", "The page wasn't added yet (network?). Please try again."),
  },
  ramDarbarLink: {
    title: L("राम नाम लेखन", "Ram Naam Lekhan"),
    body: L("108 राम नाम का एक पृष्ठ लिखें।", "Write a page of 108 Ram naam."),
  },
};
