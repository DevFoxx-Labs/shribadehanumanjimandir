/**
 * "आरती कीजै हनुमान लला की" (traditional, public domain). The most widely sung form; temples
 * and families sing slightly different closing lines. Meanings are our own. A pandit
 * proofreads the text before launch (docs/owner-todo.md).
 */
import type { PathText } from "@/content/path/types";

const pad = { hi: "पद", en: "Verse" };

export const hanumanAarti: PathText = {
  slug: "hanuman-aarti",
  title: { hi: "श्री हनुमान जी की आरती", en: "Shri Hanuman Ji Ki Aarti" },
  author: { hi: "पारंपरिक", en: "Traditional" },
  description: {
    hi: "\"आरती कीजै हनुमान लला की\": श्री हनुमान जी की आरती का पूरा पाठ, सरल हिंदी व अंग्रेज़ी अर्थ के साथ।",
    en: "\"Aarti Keeje Hanuman Lala Ki\": the complete Shri Hanuman ji aarti with a simple Hindi and English meaning.",
  },
  intro: {
    hi: "मंदिर की मंगला और संध्या आरती में गाई जाने वाली यह आरती हनुमान जी के पराक्रम और राम-सेवा का स्मरण कराती है।",
    en: "Sung at the temple's morning and evening aarti, this hymn recalls Hanuman ji's valour and his service to Shri Ram.",
  },
  verses: [
    { kind: pad, lines: ["आरती कीजै हनुमान लला की।", "दुष्ट दलन रघुनाथ कला की॥"], meaning: { hi: "दुष्टों का दलन करने वाले, श्री रघुनाथ की शक्ति रूप हनुमान लला की आरती कीजिए।", en: "Perform the aarti of beloved Hanuman, destroyer of the wicked, the very power of Shri Raghunath." } },
    { kind: pad, lines: ["जाके बल से गिरिवर काँपे।", "रोग दोष जाके निकट न झाँके॥"], meaning: { hi: "जिनके बल से पर्वत भी काँपते हैं, और रोग व दोष जिनके पास नहीं फटकते।", en: "Whose strength makes mountains tremble, and near whom disease and faults dare not come." } },
    { kind: pad, lines: ["अंजनि पुत्र महा बलदाई।", "संतन के प्रभु सदा सहाई॥"], meaning: { hi: "अंजनी के पुत्र महान बल देने वाले हैं और संतों के सदा सहायक हैं।", en: "Anjani's son is the giver of great strength and ever the helper of the saints." } },
    { kind: pad, lines: ["दे बीरा रघुनाथ पठाए।", "लंका जारि सिया सुधि लाए॥"], meaning: { hi: "श्री रघुनाथ ने उन्हें बीड़ा देकर भेजा; उन्होंने लंका जलाई और सीता जी का समाचार लाए।", en: "Shri Raghunath sent him on the mission; he burned Lanka and brought news of Sita." } },
    { kind: pad, lines: ["लंका सो कोट समुद्र सी खाई।", "जात पवनसुत बार न लाई॥"], meaning: { hi: "लंका जैसा किला और समुद्र जैसी खाई थी, फिर भी पवनपुत्र को पहुँचने में देर न लगी।", en: "A fortress like Lanka and a moat like the ocean, yet the Wind's son crossed without delay." } },
    { kind: pad, lines: ["लंका जारि असुर संहारे।", "सियारामजी के काज सँवारे॥"], meaning: { hi: "लंका जलाकर असुरों का संहार किया और श्री सीता-राम के कार्य सँवारे।", en: "He burned Lanka, slew the demons and fulfilled the work of Sita and Ram." } },
    { kind: pad, lines: ["लक्ष्मण मूर्छित पड़े सकारे।", "आनि संजीवन प्राण उबारे॥"], meaning: { hi: "लक्ष्मण जी मूर्छित पड़े थे; संजीवनी लाकर उनके प्राण बचाए।", en: "When Lakshman lay unconscious, he brought the sanjeevani and saved his life." } },
    { kind: pad, lines: ["पैठि पाताल तोरि जम-कारे।", "अहिरावण की भुजा उखारे॥"], meaning: { hi: "पाताल में जाकर यम के बंधन तोड़े और अहिरावण की भुजाएँ उखाड़ दीं।", en: "Entering the netherworld he broke the bonds of death and tore off Ahiravan's arms." } },
    { kind: pad, lines: ["बाएँ भुजा असुर दल मारे।", "दाहिने भुजा संतजन तारे॥"], meaning: { hi: "बाईं भुजा से असुरों के दल का नाश किया और दाहिनी भुजा से संतों का उद्धार किया।", en: "With his left arm he struck down the demon hosts; with his right he saved the saints." } },
    { kind: pad, lines: ["सुर नर मुनि आरती उतारें।", "जय जय जय हनुमान उचारें॥"], meaning: { hi: "देवता, मनुष्य और मुनि आरती उतारते हैं और \"जय जय जय हनुमान\" का उच्चारण करते हैं।", en: "Gods, people and sages wave the aarti and call out \"Victory, victory, victory to Hanuman\"." } },
    { kind: pad, lines: ["कंचन थार कपूर लौ छाई।", "आरती करत अंजना माई॥"], meaning: { hi: "सोने के थाल में कपूर की लौ जल रही है, और माता अंजना आरती कर रही हैं।", en: "In a golden plate the camphor flame glows, and Mother Anjana performs the aarti." } },
    { kind: pad, lines: ["जो हनुमानजी की आरती गावै।", "बसि बैकुंठ परम पद पावै॥"], meaning: { hi: "जो हनुमान जी की आरती गाता है, वह बैकुंठ में बसकर परम पद पाता है।", en: "Whoever sings Hanuman ji's aarti dwells in Vaikuntha and attains the highest state." } },
  ],
  vidhi: [
    { hi: "दीप या कपूर जलाकर आरती की थाली तैयार करें।", en: "Prepare the aarti plate with a lamp or camphor." },
    { hi: "खड़े होकर, घंटी के साथ थाली को प्रभु के सामने घड़ी की दिशा में घुमाएँ।", en: "Standing, wave the plate clockwise before the Lord, ringing a bell." },
    { hi: "आरती के बाद आरती लें और प्रसाद बाँटें।", en: "Afterwards, receive the aarti's blessing and share the prasad." },
  ],
};
