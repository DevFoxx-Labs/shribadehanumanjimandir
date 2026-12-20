/**
 * श्री हनुमान चालीसा, Goswami Tulsidas (16th century; public domain). Text in the widely
 * printed Awadhi form; regional printings differ in spelling. Meanings are our own plain
 * renderings, not a quotation of any published translation. A pandit proofreads the text
 * before launch (docs/owner-todo.md).
 */
import type { PathText } from "@/content/path/types";

const doha = { hi: "दोहा", en: "Doha" };
const chaupai = { hi: "चौपाई", en: "Chaupai" };

export const hanumanChalisa: PathText = {
  slug: "hanuman-chalisa",
  title: { hi: "श्री हनुमान चालीसा", en: "Shri Hanuman Chalisa" },
  author: { hi: "गोस्वामी तुलसीदास", en: "Goswami Tulsidas" },
  description: {
    hi: "श्री हनुमान चालीसा का पूरा पाठ, हर दोहे और चौपाई के सरल हिंदी व अंग्रेज़ी अर्थ के साथ। पढ़ने का आकार, रात्रि मोड और पाठ-संकल्प गिनती।",
    en: "The complete Shri Hanuman Chalisa with a simple Hindi and English meaning for every doha and chaupai, adjustable text size, night mode and a path counter.",
  },
  intro: {
    hi: "गोस्वामी तुलसीदास रचित चालीस चौपाइयों का यह स्तोत्र श्री हनुमान जी के गुण, पराक्रम और राम-भक्ति का गान है। भक्त इसे प्रतिदिन, विशेषकर मंगलवार और शनिवार को, श्रद्धा से पढ़ते हैं।",
    en: "Composed by Goswami Tulsidas, these forty chaupais sing of Shri Hanuman ji's virtues, valour and devotion to Shri Ram. Devotees recite it daily, especially on Tuesdays and Saturdays.",
  },
  verses: [
    { kind: doha, lines: ["श्रीगुरु चरन सरोज रज, निज मनु मुकुरु सुधारि।", "बरनउँ रघुबर बिमल जसु, जो दायकु फल चारि॥"], meaning: { hi: "श्री गुरु के चरण-कमलों की धूल से अपने मन रूपी दर्पण को स्वच्छ करके, मैं श्री रघुवीर के निर्मल यश का वर्णन करता हूँ, जो चारों फल (धर्म, अर्थ, काम, मोक्ष) देने वाला है।", en: "Cleansing the mirror of my mind with the dust of my Guru's lotus feet, I sing the pure glory of Shri Raghuvir, which grants the four fruits of life." } },
    { kind: doha, lines: ["बुद्धिहीन तनु जानिके, सुमिरौं पवन-कुमार।", "बल बुधि बिद्या देहु मोहिं, हरहु कलेस बिकार॥"], meaning: { hi: "स्वयं को बुद्धिहीन जानकर मैं पवनपुत्र हनुमान जी का स्मरण करता हूँ। हे प्रभु, मुझे बल, बुद्धि और विद्या दीजिए और मेरे क्लेश व विकार दूर कीजिए।", en: "Knowing myself to be lacking in wisdom, I remember the son of the Wind. Grant me strength, wisdom and knowledge, and remove my sorrows and faults." } },
    { kind: chaupai, lines: ["जय हनुमान ज्ञान गुन सागर।", "जय कपीस तिहुँ लोक उजागर॥"], meaning: { hi: "ज्ञान और गुणों के सागर हनुमान जी की जय हो। तीनों लोकों को प्रकाशित करने वाले कपीश्वर की जय हो।", en: "Victory to Hanuman, ocean of wisdom and virtue. Victory to the lord of the vanaras, who lights up the three worlds." } },
    { kind: chaupai, lines: ["राम दूत अतुलित बल धामा।", "अंजनि-पुत्र पवनसुत नामा॥"], meaning: { hi: "आप श्री राम के दूत और अतुलनीय बल के धाम हैं; अंजनी-पुत्र और पवनसुत नाम से जाने जाते हैं।", en: "You are Shri Ram's messenger and the abode of matchless strength, known as Anjani's son and the son of the Wind." } },
    { kind: chaupai, lines: ["महाबीर बिक्रम बजरंगी।", "कुमति निवार सुमति के संगी॥"], meaning: { hi: "हे महावीर, पराक्रमी बजरंगबली! आप कुमति को दूर करते हैं और सुमति वालों के साथी हैं।", en: "Great hero, mighty Bajrangi, you drive away ill thoughts and are the companion of the good-minded." } },
    { kind: chaupai, lines: ["कंचन बरन बिराज सुबेसा।", "कानन कुंडल कुंचित केसा॥"], meaning: { hi: "आपका वर्ण सोने जैसा है और वेश सुंदर है; कानों में कुंडल और घुँघराले केश शोभा पाते हैं।", en: "Your complexion is golden and your attire graceful, with earrings in your ears and curly hair." } },
    { kind: chaupai, lines: ["हाथ बज्र औ ध्वजा बिराजै।", "काँधे मूँज जनेऊ साजै॥"], meaning: { hi: "आपके हाथ में वज्र (गदा) और ध्वजा है, और कंधे पर मूँज का जनेऊ सुशोभित है।", en: "A thunderbolt mace and a banner shine in your hands, and a sacred thread of munja grass adorns your shoulder." } },
    { kind: chaupai, lines: ["संकर सुवन केसरीनंदन।", "तेज प्रताप महा जग बंदन॥"], meaning: { hi: "आप शंकर के अंश और केसरी के पुत्र हैं; आपके तेज और प्रताप की सारा संसार वंदना करता है।", en: "Born of Shankar's grace and son of Kesari, your radiance and glory are revered by the whole world." } },
    { kind: chaupai, lines: ["बिद्यावान गुनी अति चातुर।", "राम काज करिबे को आतुर॥"], meaning: { hi: "आप विद्वान, गुणी और अत्यंत चतुर हैं, और श्री राम का कार्य करने के लिए सदा उत्सुक रहते हैं।", en: "Learned, virtuous and very wise, you are always eager to do Shri Ram's work." } },
    { kind: chaupai, lines: ["प्रभु चरित्र सुनिबे को रसिया।", "राम लखन सीता मन बसिया॥"], meaning: { hi: "आपको प्रभु की कथा सुनने में आनंद आता है; श्री राम, लक्ष्मण और सीता जी आपके मन में बसते हैं।", en: "You delight in hearing the Lord's story; Shri Ram, Lakshman and Sita dwell in your heart." } },
    { kind: chaupai, lines: ["सूक्ष्म रूप धरि सियहिं दिखावा।", "बिकट रूप धरि लंक जरावा॥"], meaning: { hi: "आपने सूक्ष्म रूप धरकर सीता जी को दर्शन दिए और विकराल रूप धरकर लंका जलाई।", en: "Taking a tiny form you appeared before Sita, and taking a fearsome form you burned Lanka." } },
    { kind: chaupai, lines: ["भीम रूप धरि असुर सँहारे।", "रामचंद्र के काज सँवारे॥"], meaning: { hi: "भयंकर रूप धरकर आपने असुरों का संहार किया और श्री रामचंद्र के कार्य पूरे किए।", en: "Taking a mighty form you destroyed the demons and fulfilled Shri Ramchandra's tasks." } },
    { kind: chaupai, lines: ["लाय सजीवन लखन जियाये।", "श्रीरघुबीर हरषि उर लाये॥"], meaning: { hi: "संजीवनी बूटी लाकर आपने लक्ष्मण जी के प्राण बचाए; प्रसन्न होकर श्री रघुवीर ने आपको हृदय से लगा लिया।", en: "Bringing the sanjeevani herb you revived Lakshman, and Shri Raghuvir embraced you with joy." } },
    { kind: chaupai, lines: ["रघुपति कीन्ही बहुत बड़ाई।", "तुम मम प्रिय भरतहि सम भाई॥"], meaning: { hi: "श्री रघुपति ने आपकी बहुत प्रशंसा की और कहा, \"तुम मुझे भरत के समान प्रिय भाई हो।\"", en: "Shri Raghupati praised you greatly: \"You are as dear to me as my brother Bharat.\"" } },
    { kind: chaupai, lines: ["सहस बदन तुम्हरो जस गावैं।", "अस कहि श्रीपति कंठ लगावैं॥"], meaning: { hi: "\"हज़ार मुख वाले शेषनाग भी तुम्हारा यश गाएँ\", ऐसा कहकर श्री राम ने आपको गले लगा लिया।", en: "\"May the thousand-mouthed Shesh sing your glory,\" said Shri Ram, and held you close." } },
    { kind: chaupai, lines: ["सनकादिक ब्रह्मादि मुनीसा।", "नारद सारद सहित अहीसा॥"], meaning: { hi: "सनक आदि ऋषि, ब्रह्मा आदि देव, मुनिश्रेष्ठ, नारद, सरस्वती और शेषनाग भी आपका गुणगान करते हैं।", en: "Sanak and the sages, Brahma and the gods, the great munis, Narad, Saraswati and Shesh all sing your praise." } },
    { kind: chaupai, lines: ["जम कुबेर दिगपाल जहाँ ते।", "कबि कोबिद कहि सके कहाँ ते॥"], meaning: { hi: "यम, कुबेर और दिशाओं के रक्षक भी जब आपका पूरा यश नहीं कह सकते, तो कवि और विद्वान कैसे कह पाएँगे?", en: "When even Yama, Kubera and the guardians of the directions cannot fully tell your glory, how could poets and scholars?" } },
    { kind: chaupai, lines: ["तुम उपकार सुग्रीवहिं कीन्हा।", "राम मिलाय राज पद दीन्हा॥"], meaning: { hi: "आपने सुग्रीव पर उपकार किया; उन्हें श्री राम से मिलाकर राजपद दिलाया।", en: "You did Sugriva a great service: you brought him to Shri Ram and restored his kingdom." } },
    { kind: chaupai, lines: ["तुम्हरो मंत्र बिभीषन माना।", "लंकेस्वर भए सब जग जाना॥"], meaning: { hi: "विभीषण ने आपकी सलाह मानी और लंका के राजा बने, यह सारा संसार जानता है।", en: "Vibhishan heeded your counsel and became king of Lanka, as the whole world knows." } },
    { kind: chaupai, lines: ["जुग सहस्र जोजन पर भानू।", "लील्यो ताहि मधुर फल जानू॥"], meaning: { hi: "हज़ारों योजन दूर स्थित सूर्य को आपने मीठा फल समझकर निगल लिया था।", en: "You swallowed the sun, thousands of yojanas away, thinking it a sweet fruit." } },
    { kind: chaupai, lines: ["प्रभु मुद्रिका मेलि मुख माहीं।", "जलधि लाँघि गये अचरज नाहीं॥"], meaning: { hi: "प्रभु की अँगूठी मुख में रखकर आपने समुद्र लाँघ लिया; इसमें कोई आश्चर्य नहीं।", en: "Holding the Lord's ring in your mouth you leapt across the ocean, and no wonder." } },
    { kind: chaupai, lines: ["दुर्गम काज जगत के जेते।", "सुगम अनुग्रह तुम्हरे तेते॥"], meaning: { hi: "संसार के जितने भी कठिन कार्य हैं, आपकी कृपा से वे सब सरल हो जाते हैं।", en: "Every hard task in the world becomes easy by your grace." } },
    { kind: chaupai, lines: ["राम दुआरे तुम रखवारे।", "होत न आज्ञा बिनु पैसारे॥"], meaning: { hi: "आप श्री राम के द्वार के रक्षक हैं; आपकी आज्ञा के बिना वहाँ कोई प्रवेश नहीं कर सकता।", en: "You guard Shri Ram's door; no one enters without your leave." } },
    { kind: chaupai, lines: ["सब सुख लहै तुम्हारी सरना।", "तुम रच्छक काहू को डर ना॥"], meaning: { hi: "आपकी शरण में आने वाला सब सुख पाता है; आप रक्षक हों तो किसी का डर नहीं।", en: "Whoever takes refuge in you finds every joy; with you as protector, there is nothing to fear." } },
    { kind: chaupai, lines: ["आपन तेज सम्हारो आपै।", "तीनों लोक हाँक तें काँपै॥"], meaning: { hi: "अपने तेज को आप ही सँभाल सकते हैं; आपकी एक हुंकार से तीनों लोक काँप उठते हैं।", en: "Only you can contain your own might; the three worlds tremble at your roar." } },
    { kind: chaupai, lines: ["भूत पिसाच निकट नहिं आवै।", "महाबीर जब नाम सुनावै॥"], meaning: { hi: "जहाँ महावीर का नाम लिया जाता है, वहाँ भूत-पिशाच पास नहीं आते।", en: "Where the name of the great hero is spoken, ghosts and evil spirits do not come near." } },
    { kind: chaupai, lines: ["नासै रोग हरै सब पीरा।", "जपत निरंतर हनुमत बीरा॥"], meaning: { hi: "वीर हनुमान जी का निरंतर जप करने से रोग नष्ट होते हैं और सारी पीड़ा दूर होती है।", en: "Constantly chanting the name of brave Hanuman, disease and every pain are said to depart." } },
    { kind: chaupai, lines: ["संकट तें हनुमान छुड़ावै।", "मन क्रम बचन ध्यान जो लावै॥"], meaning: { hi: "जो मन, कर्म और वचन से हनुमान जी का ध्यान करता है, उसे वे संकटों से छुड़ाते हैं।", en: "Hanuman frees from trouble whoever meditates on him in thought, deed and word." } },
    { kind: chaupai, lines: ["सब पर राम तपस्वी राजा।", "तिन के काज सकल तुम साजा॥"], meaning: { hi: "तपस्वी राजा श्री राम सबसे श्रेष्ठ हैं; उनके सभी कार्य आपने ही पूरे किए।", en: "Shri Ram, the ascetic king, is supreme over all, and you accomplished all his works." } },
    { kind: chaupai, lines: ["और मनोरथ जो कोई लावै।", "सोइ अमित जीवन फल पावै॥"], meaning: { hi: "जो कोई भी अपनी कोई और कामना लेकर आता है, वह जीवन का असीम फल पाता है।", en: "Whoever comes to you with any other wish receives life's boundless reward." } },
    { kind: chaupai, lines: ["चारों जुग परताप तुम्हारा।", "है परसिद्ध जगत उजियारा॥"], meaning: { hi: "चारों युगों में आपका प्रताप प्रसिद्ध है और संसार को प्रकाशित करता है।", en: "Your glory is renowned through all four ages and lights up the world." } },
    { kind: chaupai, lines: ["साधु संत के तुम रखवारे।", "असुर निकंदन राम दुलारे॥"], meaning: { hi: "आप साधु-संतों के रक्षक, असुरों का नाश करने वाले और श्री राम के दुलारे हैं।", en: "Protector of saints and sages, destroyer of demons, beloved of Shri Ram." } },
    { kind: chaupai, lines: ["अष्ट सिद्धि नौ निधि के दाता।", "अस बर दीन जानकी माता॥"], meaning: { hi: "माता जानकी ने आपको वर दिया कि आप आठ सिद्धियाँ और नौ निधियाँ देने वाले होंगे।", en: "Mother Janaki blessed you to be the giver of the eight siddhis and nine treasures." } },
    { kind: chaupai, lines: ["राम रसायन तुम्हरे पासा।", "सदा रहो रघुपति के दासा॥"], meaning: { hi: "राम-नाम रूपी रसायन आपके पास है; आप सदा श्री रघुपति के सेवक बने रहते हैं।", en: "You hold the elixir of Ram's name and remain forever the servant of Shri Raghupati." } },
    { kind: chaupai, lines: ["तुम्हरे भजन राम को पावै।", "जनम जनम के दुख बिसरावै॥"], meaning: { hi: "आपके भजन से श्री राम मिलते हैं और जन्म-जन्मांतर के दुख भूल जाते हैं।", en: "Through devotion to you one reaches Shri Ram and forgets the sorrows of many lives." } },
    { kind: chaupai, lines: ["अंत काल रघुबर पुर जाई।", "जहाँ जन्म हरि-भक्त कहाई॥"], meaning: { hi: "अंत समय में भक्त श्री रघुवीर के धाम जाता है, और जहाँ भी जन्म ले, हरि-भक्त कहलाता है।", en: "At life's end the devotee goes to Shri Raghuvir's abode, and wherever born again is known as a devotee of Hari." } },
    { kind: chaupai, lines: ["और देवता चित्त न धरई।", "हनुमत सेइ सर्ब सुख करई॥"], meaning: { hi: "किसी और देवता का ध्यान न करके भी, केवल हनुमान जी की सेवा से सब सुख मिलते हैं।", en: "Even without turning the mind to other gods, serving Hanuman ji brings every joy." } },
    { kind: chaupai, lines: ["संकट कटै मिटै सब पीरा।", "जो सुमिरै हनुमत बलबीरा॥"], meaning: { hi: "जो बलवीर हनुमान जी का स्मरण करता है, उसके संकट कटते हैं और सब पीड़ा मिटती है।", en: "Whoever remembers mighty Hanuman finds troubles cut away and all pain erased." } },
    { kind: chaupai, lines: ["जै जै जै हनुमान गोसाईं।", "कृपा करहु गुरुदेव की नाईं॥"], meaning: { hi: "हे स्वामी हनुमान जी, आपकी जय हो, जय हो, जय हो! गुरुदेव की भाँति मुझ पर कृपा कीजिए।", en: "Victory, victory, victory to lord Hanuman! Be gracious to me as a guru is." } },
    { kind: chaupai, lines: ["जो सत बार पाठ कर कोई।", "छूटहि बंदि महा सुख होई॥"], meaning: { hi: "जो कोई इसका सौ बार पाठ करता है, वह बंधनों से छूटता है और महान सुख पाता है।", en: "Whoever recites this a hundred times is freed from bondage and gains great joy." } },
    { kind: chaupai, lines: ["जो यह पढ़ै हनुमान चालीसा।", "होय सिद्धि साखी गौरीसा॥"], meaning: { hi: "जो यह हनुमान चालीसा पढ़ता है, उसे सिद्धि मिलती है; इसके साक्षी स्वयं भगवान शंकर हैं।", en: "Whoever reads this Hanuman Chalisa attains fulfilment; Lord Shiva himself is witness." } },
    { kind: chaupai, lines: ["तुलसीदास सदा हरि चेरा।", "कीजै नाथ हृदय महँ डेरा॥"], meaning: { hi: "तुलसीदास सदा प्रभु के सेवक हैं; हे नाथ, मेरे हृदय में निवास कीजिए।", en: "Tulsidas is ever the Lord's servant; O Lord, make your home in my heart." } },
    { kind: doha, lines: ["पवन तनय संकट हरन, मंगल मूरति रूप।", "राम लखन सीता सहित, हृदय बसहु सुर भूप॥"], meaning: { hi: "हे पवनपुत्र, संकट हरने वाले, मंगलमूर्ति! हे देवताओं के राजा, श्री राम, लक्ष्मण और सीता जी सहित मेरे हृदय में बसिए।", en: "Son of the Wind, remover of troubles, embodiment of auspiciousness: king of the gods, dwell in my heart with Shri Ram, Lakshman and Sita." } },
  ],
  vidhi: [
    { hi: "स्नान के बाद स्वच्छ आसन पर बैठें, हनुमान जी का स्मरण कर संकल्प लें।", en: "After bathing, sit on a clean seat, remember Hanuman ji and make your sankalp." },
    { hi: "दीप जलाएँ; श्रद्धा अनुसार सिंदूर, पुष्प या तुलसी अर्पित करें।", en: "Light a lamp; offer sindoor, flowers or tulsi as you wish." },
    { hi: "शांत मन से पाठ करें; संकल्प के अनुसार 1, 7, 11 या 108 बार।", en: "Recite with a calm mind: 1, 7, 11 or 108 times, as per your sankalp." },
  ],
};
