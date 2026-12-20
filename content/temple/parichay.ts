/**
 * /parichay (About) copy, from the owner's About design (2026-12-20), in our own words.
 * History is told as tradition and belief ("माना जाता है", "believed"), never as dated fact:
 * the approved history text with sources comes from the temple administration (owner-todo).
 */
import type { Localized } from "@/lib/i18n";

type L = Localized<string>;

export const parichay = {
  meta: {
    title: { hi: "मंदिर परिचय", en: "About the Temple" },
    description: {
      hi: "श्री बड़े हनुमान जी मंदिर (लेटे हनुमान मंदिर), प्रयागराज का परिचय: शयन मुद्रा में विराजमान हनुमान जी, मंदिर की परंपरा, आध्यात्मिक महत्व और श्रद्धालुओं के लिए जानकारी।",
      en: "About Shri Bade Hanuman Ji Mandir (Lete Hanuman Mandir), Prayagraj: Lord Hanuman in the reclining form, the temple's tradition, its spiritual significance and information for devotees.",
    },
  },
  hero: {
    eyebrow: { hi: "मंदिर परिचय", en: "About the Temple" },
    lead: {
      hi: "पावन त्रिवेणी संगम पर शयन मुद्रा में विराजमान श्री हनुमान जी का पवित्र धाम।",
      en: "A sacred abode of Lord Hanuman in His unique reclining (lete) posture at the holy Triveni Sangam.",
    },
  },
  intro: {
    title: { hi: "श्री बड़े हनुमान जी का पावन मंदिर", en: "The Sacred Temple of Shri Bade Hanuman Ji" },
    body: [
      {
        hi: "श्री बड़े हनुमान जी मंदिर, जिसे लेटे हनुमान मंदिर भी कहते हैं, प्रयागराज के सबसे पूज्य मंदिरों में से एक है। यहाँ हनुमान जी की विशाल प्रतिमा लेटी हुई (शयन) मुद्रा में है, जो देश में दुर्लभ है। भक्तों का मानना है कि यह मुद्रा प्रभु के विश्राम की है, जो भक्तों की रक्षा का दैवी कर्तव्य निभाने के बाद का विश्राम है।",
        en: "Shri Bade Hanuman Ji Mandir, also known as Lete Hanuman Mandir, is one of the most revered temples in Prayagraj. Its grand idol of Lord Hanuman rests in a reclining (lete) posture, which is rare in India. Devotees believe the posture shows the Lord at rest after fulfilling His divine duty of protecting His devotees.",
      },
      {
        hi: "त्रिवेणी संगम और इलाहाबाद किले के समीप स्थित यह प्राचीन मंदिर आस्था का बड़ा केंद्र है, विशेषकर माघ मेला और महाकुंभ के समय।",
        en: "Located near the Triveni Sangam and Allahabad Fort, this ancient temple is a major centre of faith, especially during the Magh Mela and Maha Kumbh.",
      },
    ],
  },
  highlights: [
    { icon: "flower", label: { hi: "हनुमान जी की अनूठी शयन मुद्रा", en: "Unique reclining form of Lord Hanuman" } },
    { icon: "star", label: { hi: "श्रद्धालुओं में अत्यंत पूज्य", en: "Deeply revered by devotees" } },
    { icon: "waves", label: { hi: "त्रिवेणी संगम के समीप", en: "Located near the Triveni Sangam" } },
    { icon: "landmark", label: { hi: "प्रयागराज का प्राचीन मंदिर", en: "An ancient temple of Prayagraj" } },
    { icon: "people", label: { hi: "माघ मेला व महाकुंभ का प्रमुख आकर्षण", en: "A major draw during the Magh Mela & Maha Kumbh" } },
  ] satisfies { icon: string; label: L }[],
  history: {
    title: { hi: "इतिहास व परंपरा", en: "History & Legacy" },
    badge: { hi: "परंपरा के अनुसार", en: "As per tradition" },
    body: {
      hi: "मंदिर की ऐतिहासिक और आध्यात्मिक विरासत समृद्ध है, और इसे प्रयागराज के प्राचीनतम हनुमान मंदिरों में गिना जाता है। सदियों से संत, श्रद्धालु और साधक यहाँ बल, रक्षा और संकट-निवारण की कामना लेकर आते रहे हैं।",
      en: "The temple has a rich historical and spiritual legacy and is counted among the oldest Hanuman temples in Prayagraj. For centuries, saints, devotees and spiritual seekers have come here seeking the Lord's blessings for strength, protection and the removal of obstacles.",
    },
    pending: {
      hi: "विस्तृत इतिहास, स्रोतों सहित, मंदिर प्रशासन की स्वीकृति के बाद यहाँ प्रकाशित होगा।",
      en: "A detailed history, with sources, will be published here once the temple administration approves it.",
    },
  },
  significance: {
    title: { hi: "आध्यात्मिक महत्व", en: "Spiritual Significance" },
    points: [
      { hi: "दुर्लभ शयन (लेटी) मुद्रा में हनुमान जी के दर्शन", en: "Darshan of Lord Hanuman in the rare reclining (lete) posture" },
      { hi: "भक्तों की आस्था है कि यहाँ बल, साहस और रक्षा का आशीर्वाद मिलता है", en: "Devotees believe He blesses them with strength, courage and protection" },
      { hi: "संकल्प, पूजा और आरती के लिए एक पावन स्थान", en: "A sacred place for sankalp, puja and aarti" },
      { hi: "माघ मेला और महाकुंभ में विशेष आध्यात्मिक महत्व", en: "Special spiritual importance during the Magh Mela and Maha Kumbh" },
      { hi: "देश-विदेश से आने वाले श्रद्धालुओं का आस्था-केंद्र", en: "A centre of faith for devotees from across India and abroad" },
    ] satisfies L[],
  },
  glance: {
    title: { hi: "एक दृष्टि में", en: "Temple at a Glance" },
    ancient: { label: { hi: "प्राचीन मंदिर", en: "Ancient temple" }, value: { hi: "सदियों पुरानी परंपरा", en: "Centuries-old tradition" } },
    location: { hi: "स्थान", en: "Location" },
    timings: { hi: "दर्शन समय", en: "Darshan timings" },
    events: { label: { hi: "प्रमुख आयोजन", en: "Major events" }, value: { hi: "माघ मेला, महाकुंभ", en: "Magh Mela, Maha Kumbh" } },
    feature: { label: { hi: "विशेषता", en: "Unique feature" }, value: { hi: "शयन (लेटे) हनुमान जी", en: "Reclining (lete) Hanuman ji" } },
  },
  explore: {
    title: { hi: "श्रद्धालुओं के लिए", en: "For Devotees" },
    lead: { hi: "दर्शन, पूजा और यात्रा की हर जानकारी एक क्लिक पर।", en: "Everything for your darshan, puja and visit, one click away." },
  },
  commitment: {
    title: { hi: "हमारा संकल्प", en: "Our Commitment" },
    body: {
      hi: "श्री बड़े हनुमान जी मंदिर की पवित्रता, परंपरा और विरासत को सहेजना, और हर श्रद्धालु के लिए सुगम, सुरक्षित और आध्यात्मिक रूप से संतोषजनक दर्शन सुनिश्चित करना।",
      en: "To preserve the sanctity, tradition and heritage of Shri Bade Hanuman Ji Mandir, while ensuring a smooth, safe and spiritually fulfilling experience for every devotee.",
    },
    cta: { hi: "यात्रा की योजना बनाएँ", en: "Plan Your Visit" },
  },
};
