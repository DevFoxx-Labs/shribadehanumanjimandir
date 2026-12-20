/**
 * राम दरबार (Plan B4, kit PRD RAM-01): the significance of Ram Darbar, its iconography, key
 * prasangs and links to stutis. General devotional knowledge in our own words; it does not
 * claim anything about shrines inside this temple (the temple office confirms those).
 */
import type { Localized } from "@/lib/i18n";

type L = Localized<string>;

export const ramDarbarPage = {
  meta: {
    title: { hi: "राम दरबार", en: "Ram Darbar" },
    description: {
      hi: "राम दरबार का महत्व: श्री राम, माता सीता, लक्ष्मण जी और हनुमान जी; मूर्ति-स्वरूप का अर्थ, प्रमुख प्रसंग और स्तुतियाँ।",
      en: "The significance of Ram Darbar: Shri Ram, Mata Sita, Lakshman ji and Hanuman ji; what the iconography means, the key prasangs and stutis.",
    },
  },
  hero: {
    eyebrow: { hi: "राम दुआरे तुम रखवारे", en: "“Ram duare tum rakhvare”" },
    title: { hi: "राम दरबार", en: "Ram Darbar" },
    lead: {
      hi: "श्री राम का दरबार, जहाँ हनुमान जी सदा प्रभु के चरणों में सेवक रूप में विराजते हैं।",
      en: "The court of Shri Ram, where Hanuman ji is ever present at the Lord's feet as His servant.",
    },
  },
  significance: {
    title: { hi: "राम दरबार का महत्व", en: "Why Ram Darbar matters" },
    paras: [
      {
        hi: "राम दरबार अयोध्या में श्री राम के राज्याभिषेक के बाद के उस स्वरूप को दर्शाता है जिसमें प्रभु सिंहासन पर माता सीता के साथ विराजमान हैं, लक्ष्मण जी पास खड़े हैं और हनुमान जी चरणों में बैठे हैं। यह धर्म, मर्यादा और सेवा से चलने वाले राम-राज्य का प्रतीक है।",
        en: "Ram Darbar shows Shri Ram after His coronation in Ayodhya: the Lord enthroned with Mata Sita, Lakshman ji standing near and Hanuman ji seated at His feet. It is the symbol of Ram Rajya, a rule of dharma, dignity and service.",
      },
      {
        hi: "हनुमान जी के भक्तों के लिए राम दरबार विशेष है, क्योंकि हनुमान जी की हर शक्ति प्रभु राम की भक्ति से आती है। हनुमान चालीसा भी कहती है: “राम दुआरे तुम रखवारे।”",
        en: "Ram Darbar is special to Hanuman ji's devotees, because all of Hanuman ji's strength comes from his devotion to Shri Ram. The Hanuman Chalisa says it too: “Ram duare tum rakhvare” (you guard Ram's door).",
      },
    ],
  },
  iconography: {
    title: { hi: "स्वरूप का अर्थ", en: "Reading the iconography" },
    figures: [
      { name: { hi: "श्री राम", en: "Shri Ram" }, text: { hi: "मध्य में सिंहासन पर, धनुष-बाण के साथ: मर्यादा पुरुषोत्तम, धर्म के रक्षक।", en: "Enthroned at the centre with bow and arrow: Maryada Purushottam, protector of dharma." } },
      { name: { hi: "माता सीता", en: "Mata Sita" }, text: { hi: "प्रभु के वाम भाग में: करुणा, धैर्य और शक्ति का स्वरूप।", en: "At the Lord's left: compassion, patience and strength." } },
      { name: { hi: "लक्ष्मण जी", en: "Lakshman ji" }, text: { hi: "धनुष लिए पास खड़े: भाई के प्रति निष्ठा और सदा सजग सेवा।", en: "Standing near with a bow: loyalty to his brother and ever-watchful service." } },
      { name: { hi: "हनुमान जी", en: "Hanuman ji" }, text: { hi: "चरणों में हाथ जोड़े बैठे: दास्य-भक्ति, विनम्रता और समर्पण।", en: "Seated at the feet with folded hands: devotion as a servant, humility and surrender." } },
    ] as { name: L; text: L }[],
    note: {
      hi: "कई चित्रों में भरत जी और शत्रुघ्न जी भी दिखाए जाते हैं।",
      en: "Many depictions also show Bharat ji and Shatrughan ji.",
    },
  },
  prasangs: {
    title: { hi: "प्रमुख प्रसंग", en: "Key prasangs" },
    items: [
      { title: { hi: "प्रभु से पहली भेंट", en: "First meeting with the Lord" }, text: { hi: "ऋष्यमूक पर्वत के पास हनुमान जी ब्राह्मण वेश में श्री राम और लक्ष्मण जी से मिले और उन्हें सुग्रीव से मिलवाया।", en: "Near Rishyamook hill, Hanuman ji met Shri Ram and Lakshman ji in the guise of a brahmin and brought them to Sugriva." } },
      { title: { hi: "सीता जी की खोज", en: "The search for Sita ji" }, text: { hi: "समुद्र लाँघकर हनुमान जी लंका पहुँचे, अशोक वाटिका में माता सीता को प्रभु की मुद्रिका दी और उनका संदेश लेकर लौटे (सुंदरकांड)।", en: "Leaping across the ocean to Lanka, Hanuman ji gave Mata Sita the Lord's ring in the Ashok Vatika and returned with her message (Sundarkand)." } },
      { title: { hi: "संजीवनी", en: "Sanjeevani" }, text: { hi: "युद्ध में लक्ष्मण जी के मूर्छित होने पर हनुमान जी संजीवनी बूटी के लिए पूरा पर्वत उठा लाए।", en: "When Lakshman ji fell unconscious in battle, Hanuman ji carried back the whole mountain to bring the Sanjeevani herb." } },
      { title: { hi: "राज्याभिषेक", en: "The coronation" }, text: { hi: "अयोध्या लौटकर श्री राम का राज्याभिषेक हुआ; राम दरबार इसी आनंद का स्वरूप है, और हनुमान जी ने प्रभु की सेवा को ही अपना सर्वस्व माना।", en: "Back in Ayodhya Shri Ram was crowned; Ram Darbar is the image of that joy, and Hanuman ji held serving the Lord to be everything." } },
    ] as { title: L; text: L }[],
  },
  stutis: {
    title: { hi: "स्तुतियाँ", en: "Stutis" },
    lead: {
      hi: "राम दरबार के सामने हनुमान चालीसा और श्री राम की स्तुति का पाठ करें। अन्य स्तुतियाँ पंडित जी की जाँच के बाद जोड़ी जाएँगी।",
      en: "Recite the Hanuman Chalisa and Shri Ram's stuti before Ram Darbar. More stutis will be added after a pandit has checked them.",
    },
    chalisa: { hi: "हनुमान चालीसा पढ़ें", en: "Read the Hanuman Chalisa" },
    library: { hi: "सभी पाठ", en: "All texts" },
  },
};
