/**
 * Legal notices (Plan B7; DPDP Act 2023 + DPDP Rules 2025; Consumer Protection (E-Commerce)
 * Rules 2020). ONE source for every notice, each with `version` + `updated`. Business facts are
 * never typed here: `{token}`s are filled at render time from lib/site.ts (env), so an unset
 * fact shows its visible "[… — पुष्टि बाकी]" placeholder.
 *
 * They describe the portal as it is today: no accounts, no forms, no payments, no cookies, no
 * trackers. Any feature that collects data, adds a processor or takes payment must update the
 * matching notice and bump its version in the same change.
 *
 * DRAFT: these texts need a lawyer's review before launch (docs/owner-todo.md). Not legal advice.
 */
import type { Localized, Locale } from "@/lib/i18n";
import { brand } from "@/lib/site";

type L = Localized<string>;

export type LegalSection = { heading: L; paras?: L[]; list?: L[] };
export type LegalDoc = { slug: string; title: L; summary: L; version: string; updated: string; sections: LegalSection[] };

/** Token → value for one locale (all from config). */
function tokens(locale: Locale): Record<string, string> {
  return {
    site: brand.name[locale],
    trust: brand.trust.legalName[locale],
    address: brand.contact.address[locale],
    email: brand.contact.email[locale],
    gName: brand.grievance.name[locale],
    gEmail: brand.grievance.email[locale],
    ack: String(brand.grievance.ackHours),
    days: String(brand.grievance.resolveDays),
    hosting: brand.legal.hosting[locale],
    logs: brand.legal.logRetention[locale],
    mail: brand.legal.mailRetention[locale],
    database: brand.legal.database[locale],
  };
}

/** Fills `{token}`s; an unknown token is left visible so a typo can't silently vanish. */
export function fillLegal(text: string, locale: Locale): string {
  const t = tokens(locale);
  return text.replace(/\{(\w+)\}/g, (all, key: string) => t[key] ?? all);
}

const rightsList: L[] = [
  { hi: "जानकारी पाने का अधिकार: हमारे पास आपका कौन-सा डेटा है, किस उद्देश्य से, और किसके साथ साझा हुआ।", en: "Access: what personal data we hold about you, why, and who it was shared with." },
  { hi: "सुधार, पूर्णता और अद्यतन का अधिकार।", en: "Correction, completion and updating." },
  { hi: "मिटाने का अधिकार (जहाँ कानून किसी रिकॉर्ड को रखना अनिवार्य न करे)।", en: "Erasure (except records the law requires us to keep)." },
  { hi: "सहमति वापस लेने का अधिकार, उतनी ही आसानी से जितनी आसानी से दी गई थी।", en: "Withdrawing consent, as easily as it was given." },
  { hi: "नामांकन का अधिकार: मृत्यु या अक्षमता की स्थिति में आपकी ओर से अधिकारों का प्रयोग करने हेतु किसी व्यक्ति को नामित करना।", en: "Nomination: naming someone to exercise your rights if you die or become unable to." },
  { hi: "शिकायत निवारण का अधिकार, और फिर भारत के डेटा संरक्षण बोर्ड से शिकायत का अधिकार।", en: "Grievance redressal, and then a complaint to the Data Protection Board of India." },
];

export const legalDocs: LegalDoc[] = [
  {
    slug: "privacy",
    title: { hi: "गोपनीयता सूचना", en: "Privacy Notice" },
    summary: {
      hi: "पेज पढ़ने के लिए यह पोर्टल कोई व्यक्तिगत डेटा नहीं माँगता, कोई कुकी नहीं लगाता और कोई ट्रैकर नहीं चलाता। भुगतान करते समय केवल उतना माँगा जाता है जितना सेवा पूरी करने को ज़रूरी है।",
      en: "Reading the portal needs no personal data, sets no cookies and runs no trackers. When you check out, we ask only for what is needed to complete the service.",
    },
    version: "1.2",
    updated: "2026-12-20",
    sections: [
      {
        heading: { hi: "हम कौन हैं", en: "Who we are" },
        paras: [
          { hi: "यह सूचना {site} पोर्टल पर लागू है। डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 के अंतर्गत डेटा न्यासी (Data Fiduciary): {trust}, {address}। संपर्क: {email}।", en: "This notice covers the {site} portal. Data Fiduciary under the Digital Personal Data Protection Act, 2023: {trust}, {address}. Contact: {email}." },
        ],
      },
      {
        heading: { hi: "हम क्या एकत्र करते हैं", en: "What we collect" },
        paras: [
          { hi: "पोर्टल पर कोई खाता, फ़ॉर्म, भुगतान या ट्रैकर नहीं है। आप बिना कोई जानकारी दिए सभी पेज पढ़ सकते हैं।", en: "The portal has no accounts, forms, payments or trackers. You can read every page without giving us anything." },
        ],
        list: [
          { hi: "सर्वर लॉग: जब आपका ब्राउज़र कोई पेज माँगता है, होस्टिंग सर्वर तकनीकी रूप से आपका IP पता, ब्राउज़र का प्रकार, माँगा गया पता और समय दर्ज करता है। उद्देश्य: सेवा चलाना, सुरक्षा और दुरुपयोग रोकना (वैध उपयोग)। अवधि: {logs}।", en: "Server logs: when your browser requests a page, the hosting server records your IP address, browser type, the address requested and the time. Purpose: running the service, security and abuse prevention (legitimate use). Kept for: {logs}." },
          { hi: "ईमेल: यदि आप हमें या शिकायत अधिकारी को ईमेल करते हैं, तो आपका नाम, ईमेल पता और संदेश केवल उत्तर देने और मामले के निपटारे के लिए उपयोग होता है। अवधि: {mail}।", en: "Email: if you write to us or the Grievance Officer, your name, email address and message are used only to reply and resolve the matter. Kept for: {mail}." },
          { hi: "मोबाइल नंबर और साइन-इन कोड (केवल भुगतान/चेकआउट के समय): आपका मोबाइल नंबर आपका भक्त-खाता बनाता है। एक-बार का कोड हमारे पास केवल बदले हुए (हैश) रूप में रहता है और 30 दिन में मिटा दिया जाता है। उद्देश्य: साइन-इन और आपकी सेवा/ऑर्डर के बारे में संपर्क (सहमति)। अवधि: खाता रहने तक।", en: "Mobile number and sign-in codes (only when you check out): your mobile number creates your devotee account. The one-time code is stored only in scrambled (hashed) form and deleted after 30 days. Purpose: sign-in and contacting you about your service or order (consent). Kept for: as long as the account exists." },
          { hi: "चेकआउट विवरण: ईमेल (वैकल्पिक), पता (केवल डिलीवरी या 80G रसीद के लिए), आपने क्या चुना और कितना भुगतान किया, और भुगतान का संदर्भ। उद्देश्य: पूजा, प्रसाद या रसीद पूरी करना और कानूनन ज़रूरी हिसाब रखना। अधूरे (बिना भुगतान) चेकआउट समाप्त होने के 24 घंटे बाद मिटा दिए जाते हैं; भुगतान हुए रिकॉर्ड कानूनी अवधि तक रखे जाते हैं।", en: "Checkout details: email (optional), address (only for a delivery or an 80G receipt), what you chose and paid, and the payment reference. Purpose: completing the puja, prasad or receipt and keeping the accounts the law requires. Unpaid checkouts are deleted 24 hours after they expire; paid records are kept for the statutory period." },
          { hi: "सहमति रिकॉर्ड: आपने क्या स्वीकारा, कब, किस सूचना-संस्करण पर, ब्राउज़र का नाम और छोटा किया गया IP। उद्देश्य: यह प्रमाण कि सहमति ली गई (कानूनी दायित्व)। अवधि: अनुपालन दिखाने के लिए जितना ज़रूरी हो।", en: "Consent records: what you agreed to, when, to which notice version, the browser name and a shortened IP. Purpose: proof that consent was given (legal obligation). Kept for: as long as needed to show compliance." },
          { hi: "मंदिर स्टाफ़ खाते (केवल स्टाफ़, आगंतुक नहीं): सूचना, समय और फ़ोटो प्रकाशित करने वाले कुछ स्टाफ़ सदस्यों का नाम, ईमेल, भूमिका, पासवर्ड का हैश (मूल पासवर्ड नहीं), दो-चरणीय सत्यापन की एन्क्रिप्टेड कुंजी, साइन-इन सत्र (छोटा किया गया IP और ब्राउज़र का नाम), और उनके हर बदलाव का ऑडिट लॉग। उद्देश्य: एडमिन को सुरक्षित रखना और यह प्रमाण कि किसने क्या बदला (वैध उपयोग)। अवधि: खाता रहने तक; ऑडिट लॉग पोर्टल के जीवनकाल तक।", en: "Temple staff accounts (staff only, not visitors): for the few staff who publish notices, timings and photos we keep name, email, role, a password hash (never the password), an encrypted two-step sign-in key, sign-in sessions (shortened IP and browser name) and an audit log of every change they make. Purpose: keeping the admin secure and proving who changed what (legitimate use). Kept for: the life of the account; the audit log for the life of the portal." },
        ],
      },
      {
        heading: { hi: "कुकी और ट्रैकर", en: "Cookies and trackers" },
        paras: [
          { hi: "हम कोई कुकी, विज्ञापन, एनालिटिक्स या तृतीय-पक्ष स्क्रिप्ट उपयोग नहीं करते। विवरण कुकी नीति में है।", en: "We use no cookies, ads, analytics or third-party scripts. Details are in the Cookie Policy." },
        ],
      },
      {
        heading: { hi: "किसके साथ साझा होता है", en: "Who it is shared with" },
        list: [
          { hi: "होस्टिंग प्रदाता (डेटा प्रसंस्करणकर्ता): {hosting}। यह केवल हमारे निर्देश पर पोर्टल चलाने के लिए डेटा संसाधित करता है।", en: "Hosting provider (data processor): {hosting}. It processes data only on our instructions, to run the portal." },
          { hi: "डेटाबेस प्रदाता (डेटा प्रसंस्करणकर्ता): {database}। इसमें केवल स्टाफ़ खाते, ऑडिट लॉग और प्रकाशित सूचनाएँ रहती हैं। आगंतुकों का कोई डेटा इसमें नहीं है।", en: "Database provider (data processor): {database}. It holds only staff accounts, the audit log and published notices; no visitor data." },
          { hi: "फ़ोटो भंडारण: Cloudflare R2 (प्रसंस्करणकर्ता) में केवल श्रृंगार फ़ोटो रहती हैं, जिनसे स्थान आदि की मेटाडेटा हटा दी जाती है। आपका ब्राउज़र इससे सीधे नहीं जुड़ता; फ़ोटो इसी पोर्टल से आती हैं।", en: "Photo storage: Cloudflare R2 (processor) holds only the shringar photos, with location and other metadata removed. Your browser never connects to it; photos are served by this portal." },
          { hi: "भुगतान गेटवे: Razorpay Software Pvt. Ltd. (प्रसंस्करणकर्ता)। भुगतान उनके पेज पर होता है; कार्ड, UPI या बैंक विवरण हम कभी नहीं देखते। उन्हें आपका मोबाइल, (दिया हो तो) ईमेल और राशि मिलती है।", en: "Payment gateway: Razorpay Software Pvt. Ltd. (processor). You pay on their screen; we never see card, UPI or bank details. They receive your mobile, email (if given) and the amount." },
          { hi: "SMS: MSG91 (Walkover Web Solutions Pvt. Ltd., प्रसंस्करणकर्ता) साइन-इन कोड भेजता है; उसे केवल आपका मोबाइल नंबर और कोड मिलता है।", en: "SMS: MSG91 (Walkover Web Solutions Pvt. Ltd., processor) sends the sign-in code; it receives only your mobile number and the code." },
          { hi: "हम आपका डेटा बेचते नहीं, और विज्ञापन के लिए किसी को नहीं देते। कानूनन माँगे जाने पर ही सरकारी प्राधिकरण को दिया जा सकता है।", en: "We never sell your data or give it to anyone for advertising. It may be disclosed to a public authority only where the law requires." },
        ],
      },
      {
        heading: { hi: "आपकी सहमतियाँ", en: "Your consents" },
        paras: [{ hi: "WhatsApp सूचनाएँ जैसी वैकल्पिक सहमति हमेशा बंद से शुरू होती है। साइन इन करके \"आपकी सहमतियाँ\" पेज (/khata/sahmati) पर आप अपना पूरा सहमति-इतिहास देख सकते हैं और वैकल्पिक सहमति उतनी ही आसानी से बंद कर सकते हैं जितनी आसानी से दी थी; बदलाव तुरंत लागू होता है।", en: "Optional consent, such as WhatsApp updates, always starts off. Signed in, the \"Your consents\" page (/en/khata/sahmati) shows your full consent history and lets you switch optional consent off as easily as you gave it; the change applies at once." }],
      },
      {
        heading: { hi: "भारत के बाहर स्थानांतरण", en: "Transfer outside India" },
        paras: [
          { hi: "यदि होस्टिंग, डेटाबेस या फ़ोटो सर्वर भारत के बाहर है तो वहाँ का डेटा वहीं संसाधित होता है; ऐसा केवल उन देशों में होगा जिन पर केंद्र सरकार ने रोक नहीं लगाई है।", en: "If the hosting, database or photo servers are outside India, their data is processed there; only in countries the Central Government has not restricted." },
        ],
      },
      { heading: { hi: "आपके अधिकार", en: "Your rights" }, list: rightsList, paras: [{ hi: "अधिकारों का प्रयोग निःशुल्क है: शिकायत अधिकारी ({gName}, {gEmail}) को ईमेल करें। हम पहचान की पुष्टि कर सकते हैं, {ack} घंटे में प्राप्ति की सूचना देंगे और {days} दिनों में उत्तर देंगे।", en: "Using your rights is free: email the Grievance Officer ({gName}, {gEmail}). We may verify your identity, acknowledge within {ack} hours and reply within {days} days." }] },
      {
        heading: { hi: "बच्चे", en: "Children" },
        paras: [
          { hi: "पोर्टल बच्चों से कोई डेटा नहीं माँगता और किसी की ट्रैकिंग या व्यवहार-निगरानी नहीं करता।", en: "The portal asks children for no data and tracks or profiles no one." },
        ],
      },
      {
        heading: { hi: "सुरक्षा और डेटा उल्लंघन", en: "Security and breaches" },
        paras: [
          { hi: "पोर्टल केवल HTTPS पर चलता है और सुरक्षा हेडर उपयोग करता है। डेटा उल्लंघन की स्थिति में हम DPDP नियमों के अनुसार डेटा संरक्षण बोर्ड और प्रभावित व्यक्तियों को बिना देरी सूचित करेंगे।", en: "The portal runs on HTTPS only, with security headers. In a personal data breach we will inform the Data Protection Board and the affected people without delay, as the DPDP Rules require." },
        ],
      },
      {
        heading: { hi: "इस सूचना में बदलाव", en: "Changes to this notice" },
        paras: [
          { hi: "हर बदलाव पर संस्करण और तिथि बदली जाती है। खाते, दान या पूजा बुकिंग जैसी नई सेवा शुरू होने से पहले यह सूचना अद्यतन होगी और जहाँ ज़रूरी हो, आपकी सहमति अलग से ली जाएगी।", en: "Every change updates the version and date. Before a new service such as accounts, donations or puja booking starts, this notice will be updated and, where required, your consent asked for separately." },
        ],
      },
    ],
  },
  {
    slug: "terms",
    title: { hi: "उपयोग की शर्तें", en: "Terms of Use" },
    summary: { hi: "इस पोर्टल के उपयोग की सरल शर्तें।", en: "The simple terms for using this portal." },
    version: "1.1",
    updated: "2026-12-20",
    sections: [
      { heading: { hi: "पोर्टल", en: "The portal" }, paras: [{ hi: "{site} पोर्टल {trust} द्वारा संचालित है। इसका उपयोग करके आप इन शर्तों को स्वीकार करते हैं।", en: "The {site} portal is run by {trust}. By using it you accept these terms." }] },
      {
        heading: { hi: "जानकारी की सटीकता", en: "Accuracy" },
        list: [
          { hi: "दर्शन व आरती का समय पर्व, मेले या विशेष परिस्थितियों में बदल सकता है; यात्रा से पहले दर्शन पृष्ठ देखें।", en: "Darshan and aarti times can change on festivals, during the mela or in special circumstances; check the Darshan page before you travel." },
          { hi: "\"पुष्टि बाकी\" चिह्नित तथ्य अभी मंदिर कार्यालय से पुष्ट नहीं हैं।", en: "Facts marked \"to be confirmed\" are not yet confirmed by the temple office." },
          { hi: "\"प्रतिनिधि चित्र\" चिह्नित चित्र कलाकृति हैं, मंदिर की वास्तविक तस्वीरें नहीं।", en: "Pictures marked \"representative image\" are artwork, not real photos of the temple." },
        ],
      },
      { heading: { hi: "सेवाएँ और भुगतान", en: "Services and payments" }, paras: [{ hi: "जब ट्रस्ट यहाँ पूजा बुकिंग, दान या प्रसाद शुरू करे: मूल्य ट्रस्ट तय करता है और चेकआउट पेज पर सर्वर द्वारा पुष्ट होता है; भुगतान Razorpay संसाधित करता है; बुकिंग या ऑर्डर तभी बनता है जब गेटवे हमें भुगतान की पुष्टि भेजे। रद्दीकरण और रिफ़ंड: रिफ़ंड व रद्दीकरण नीति में। तब तक यहाँ कोई भुगतान नहीं लिया जाता।", en: "When the trust opens puja booking, donations or prasad here: prices are set by the trust and confirmed by our server on the checkout page; Razorpay processes the payment; a booking or order exists only once the gateway confirms the payment to us. Cancellation and refunds: see the Refund & Cancellation Policy. Until then, no payment is taken here." }] },
      { heading: { hi: "सामग्री का उपयोग", en: "Using the content" }, paras: [{ hi: "पाठ, लेख और चित्र व्यक्तिगत, भक्ति और गैर-व्यावसायिक उपयोग के लिए हैं। पारंपरिक पाठ (जैसे हनुमान चालीसा) सार्वजनिक धरोहर हैं; अर्थ, लेख और डिज़ाइन पोर्टल के हैं।", en: "Texts, articles and images are for personal, devotional and non-commercial use. Traditional texts (such as the Hanuman Chalisa) belong to everyone; the meanings, articles and design belong to the portal." }] },
      { heading: { hi: "उचित आचरण", en: "Fair use" }, list: [{ hi: "पोर्टल को नुकसान पहुँचाने, उस पर हमला करने या उसकी नकल कर मंदिर के नाम पर धोखा देने का प्रयास न करें।", en: "Do not try to harm or attack the portal, or copy it to deceive people in the temple's name." }] },
      { heading: { hi: "बाहरी लिंक", en: "External links" }, paras: [{ hi: "नक्शे या व्हाट्सऐप जैसे बाहरी लिंक उन सेवाओं की अपनी शर्तों और गोपनीयता नीति के अधीन हैं।", en: "External links such as maps or WhatsApp are governed by those services' own terms and privacy policies." }] },
      { heading: { hi: "लागू कानून", en: "Governing law" }, paras: [{ hi: "ये शर्तें भारत के कानूनों के अधीन हैं। शिकायत के लिए पहले शिकायत अधिकारी ({gEmail}) से संपर्क करें।", en: "These terms are governed by the laws of India. For any complaint, first contact the Grievance Officer ({gEmail})." }] },
    ],
  },
  {
    slug: "cookies",
    title: { hi: "कुकी नीति", en: "Cookie Policy" },
    summary: { hi: "सार्वजनिक पेज कोई कुकी नहीं लगाते। आपके उपकरण पर केवल वही सहेजा जाता है जो नीचे लिखा है।", en: "Public pages set no cookies. Only what is listed below is ever stored on your device." },
    version: "1.2",
    updated: "2026-12-20",
    sections: [
      { heading: { hi: "कुकी", en: "Cookies" }, paras: [{ hi: "कोई नहीं। सार्वजनिक पेज न कुकी लगाते हैं, न एनालिटिक्स, विज्ञापन या तृतीय-पक्ष स्क्रिप्ट लोड करते हैं। इसलिए कुकी बैनर की आवश्यकता नहीं है।", en: "None. Public pages set no cookies and load no analytics, ads or third-party scripts, so there is no cookie banner." }, { hi: "स्टाफ़ एडमिन (/admin, केवल मंदिर स्टाफ़): साइन-इन पर एक सत्र कुकी rd_staff (__Host-rd_staff) लगती है। श्रेणी: अनिवार्य (साइन-इन के लिए); HttpOnly, Secure, SameSite=Strict; अवधि: अधिकतम 12 घंटे, 30 मिनट निष्क्रियता पर समाप्त, साइन-आउट पर हटती है। सार्वजनिक पेज इसे नहीं पढ़ते।", en: "Staff admin (/admin, temple staff only): signing in sets one session cookie, rd_staff (__Host-rd_staff). Category: strictly necessary (to stay signed in); HttpOnly, Secure, SameSite=Strict; lasts at most 12 hours, ends after 30 minutes idle and is deleted on sign-out. Public pages never read it." }, { hi: "चेकआउट (/tokri, केवल जब आप मोबाइल से साइन इन करें): एक सत्र कुकी rd_devotee (__Host-rd_devotee)। श्रेणी: अनिवार्य; HttpOnly, Secure, SameSite=Lax; अवधि: अधिकतम 30 दिन, 7 दिन उपयोग न होने पर समाप्त, साइन-आउट पर हटती है।", en: "Checkout (/tokri, only when you sign in with your mobile): one session cookie, rd_devotee (__Host-rd_devotee). Category: strictly necessary; HttpOnly, Secure, SameSite=Lax; lasts at most 30 days, ends after 7 days unused, deleted on sign-out." }, { hi: "भुगतान: \"भुगतान करें\" दबाने पर ही Razorpay का भुगतान-पेज खुलता है; वह धोखाधड़ी रोकने के लिए अपनी अनिवार्य कुकी लगा सकता है (Razorpay की नीति के अनुसार)। यह किसी और पेज पर नहीं खुलता।", en: "Payment: Razorpay's payment screen opens only when you press Pay; it may set its own strictly necessary cookies for fraud prevention (under Razorpay's policy). It never loads on any other page." }] },
      {
        heading: { hi: "ब्राउज़र स्टोरेज", en: "Browser storage" },
        list: [
          { hi: "rd-text-size (localStorage): आपके द्वारा चुना गया अक्षर-आकार। केवल तब सहेजा जाता है जब आप A+ / A− दबाते हैं; कभी सर्वर पर नहीं भेजा जाता; श्रेणी: कार्यात्मक (आपके अनुरोध पर); अवधि: जब तक आप ब्राउज़र डेटा न मिटाएँ या आकार सामान्य न करें।", en: "rd-text-size (localStorage): the text size you chose. Saved only when you press A+ / A−; never sent to the server; category: functional (at your request); kept until you clear browser data or reset the size." },
          { hi: "rd-basket (localStorage): सेवा टोकरी में आपने जो चुना (कोई मूल्य या व्यक्तिगत डेटा नहीं)। केवल कुछ जोड़ने पर सहेजा जाता है; मूल्य दिखाने के लिए ही सर्वर को भेजा जाता है; श्रेणी: कार्यात्मक (आपके अनुरोध पर); अवधि: 24 घंटे, या भुगतान होने पर हट जाता है।", en: "rd-basket (localStorage): what you put in the Seva basket (no prices, no personal data). Saved only when you add something; sent to our server only to show prices; category: functional (at your request); kept for 24 hours, or removed once you have paid." },
        ],
        paras: [{ hi: "पाठ-गिनती, रात्रि मोड और पाठ का आकार केवल उसी पेज पर रहते हैं और कुछ सहेजा नहीं जाता।", en: "The path counter, night mode and reader size live on the page only; nothing is saved." }],
      },
      { heading: { hi: "बदलाव", en: "Changes" }, paras: [{ hi: "यदि कभी एनालिटिक्स या कोई अन्य ट्रैकर जोड़ा गया, तो वह केवल आपकी स्पष्ट सहमति के बाद चलेगा (\"सभी अस्वीकार\" और \"सभी स्वीकार\" समान रूप से), और यहाँ हर कुकी सूचीबद्ध होगी।", en: "If analytics or any tracker is ever added, it will run only after your clear consent (with \"Reject all\" as prominent as \"Accept all\"), and every cookie will be listed here." }] },
    ],
  },
  {
    slug: "refund",
    title: { hi: "रिफ़ंड व रद्दीकरण नीति", en: "Refund & Cancellation Policy" },
    summary: { hi: "जब तक ट्रस्ट भुगतान शुरू न करे, कोई भुगतान नहीं लिया जाता। भुगतान शुरू होने पर कुछ स्थितियों में रिफ़ंड अपने-आप होता है।", en: "Until the trust opens payments, none are taken. Once they open, some refunds happen automatically." },
    version: "1.1",
    updated: "2026-12-20",
    sections: [
      { heading: { hi: "वर्तमान स्थिति", en: "Today" }, paras: [{ hi: "पोर्टल पर अभी पूजा बुकिंग, दान या प्रसाद के लिए कोई भुगतान नहीं लिया जाता। यदि किसी ने इस पोर्टल के नाम पर आपसे भुगतान माँगा है, तो वह हमारी ओर से नहीं है; शिकायत अधिकारी को सूचित करें।", en: "The portal takes no payment for puja booking, donations or prasad yet. If anyone asked you to pay in this portal's name, it was not us; please tell the Grievance Officer." }] },
      {
        heading: { hi: "अपने-आप होने वाले रिफ़ंड", en: "Automatic refunds" },
        list: [
          { hi: "भुगतान के बीच कोई पूजा-स्लॉट या प्रसाद भर गया: केवल उसी चीज़ की पूरी राशि लौटाई जाती है, बाकी टोकरी पूरी होती है।", en: "A puja slot or prasad sold out while you were paying: the full amount of that item alone is refunded; the rest of the basket goes ahead." },
          { hi: "एक ही टोकरी का दोबारा भुगतान, या ऐसा भुगतान जो किसी टोकरी से मेल न खाए: पूरी राशि लौटाई जाती है।", en: "A second payment for the same basket, or a payment that matches no basket: refunded in full." },
          { hi: "पैसे कटे पर पुष्टि नहीं मिली: भुगतान या तो पुष्ट होता है या अपने-आप लौट जाता है।", en: "Money debited but no confirmation: the payment is either confirmed or refunded automatically." },
          { hi: "रिफ़ंड उसी माध्यम (UPI, कार्ड, बैंक) में जाता है जिससे भुगतान हुआ। गेटवे इसे तुरंत शुरू करता है; खाते में दिखने का समय आपका बैंक तय करता है।", en: "Refunds go back to the method you paid with (UPI, card, bank). The gateway starts them at once; your bank decides when they show in your account." },
        ],
      },
      { heading: { hi: "सेवाएँ शुरू होने पर", en: "When services start" }, paras: [{ hi: "भुगतान शुरू होने से पहले यह नीति नए संस्करण में पूजा शुल्क, प्रसाद और दान के लिए अलग-अलग रद्दीकरण व रिफ़ंड नियमों के साथ प्रकाशित होगी। पूजा शुल्क और प्रसाद दान नहीं हैं।", en: "Before payments start, a new version of this policy will set out separate cancellation and refund rules for puja fees, prasad and donations. Puja fees and prasad are not donations." }] },
      { heading: { hi: "शिपिंग", en: "Shipping" }, paras: [{ hi: "अभी प्रसाद या कोई वस्तु डाक से नहीं भेजी जाती। प्रसाद सेवा शुरू होने पर शिपिंग नीति अलग से प्रकाशित होगी।", en: "No prasad or goods are shipped yet. A shipping policy will be published when a prasad service starts." }] },
    ],
  },
  {
    slug: "grievance",
    title: { hi: "शिकायत निवारण", en: "Grievance Redressal" },
    summary: { hi: "पोर्टल या आपके डेटा से जुड़ी शिकायत कैसे करें, और हम कितने समय में उत्तर देंगे।", en: "How to raise a complaint about the portal or your data, and how soon we reply." },
    version: "1.0",
    updated: "2026-12-20",
    sections: [
      { heading: { hi: "शिकायत अधिकारी", en: "Grievance Officer" }, list: [{ hi: "नाम: {gName}", en: "Name: {gName}" }, { hi: "ईमेल: {gEmail}", en: "Email: {gEmail}" }, { hi: "पता: {trust}, {address}", en: "Address: {trust}, {address}" }] },
      { heading: { hi: "शिकायत कैसे करें", en: "How to complain" }, list: [{ hi: "ऊपर दिए ईमेल पर लिखें: आपकी शिकायत, संबंधित पेज और (यदि डेटा से जुड़ी हो) आपसे संपर्क का तरीका।", en: "Email the address above with your complaint, the page concerned and (for data requests) how to reach you." }, { hi: "शिकायत निःशुल्क है। डेटा अनुरोध पर हम आपकी पहचान की पुष्टि कर सकते हैं।", en: "It is free of charge. For data requests we may verify your identity." }] },
      { heading: { hi: "समय-सीमा", en: "Timelines" }, list: [{ hi: "{ack} घंटे में प्राप्ति की सूचना।", en: "Acknowledgement within {ack} hours." }, { hi: "{days} दिनों में समाधान या कारण सहित उत्तर।", en: "Resolution, or a reasoned reply, within {days} days." }] },
      { heading: { hi: "आगे की शिकायत", en: "Escalation" }, paras: [{ hi: "उत्तर से संतुष्ट न होने पर आप डिजिटल व्यक्तिगत डेटा संरक्षण अधिनियम, 2023 के अंतर्गत भारत के डेटा संरक्षण बोर्ड में शिकायत कर सकते हैं।", en: "If you are not satisfied, you may complain to the Data Protection Board of India under the Digital Personal Data Protection Act, 2023." }] },
    ],
  },
];

export function legalBySlug(slug: string): LegalDoc | undefined {
  return legalDocs.find((d) => d.slug === slug);
}

export const legalPage = {
  title: { hi: "नीतियाँ व नियम", en: "Policies" },
  lead: { hi: "गोपनीयता, शर्तें, कुकी, रिफ़ंड और शिकायत निवारण, एक जगह।", en: "Privacy, terms, cookies, refunds and grievance redressal, in one place." },
  version: { hi: "संस्करण", en: "Version" },
  updated: { hi: "अंतिम अद्यतन", en: "Last updated" },
  draft: {
    hi: "यह मसौदा है और कानूनी समीक्षा के बाद अंतिम होगा।",
    en: "This is a draft and will be final after legal review.",
  },
  others: { hi: "अन्य नीतियाँ", en: "Other policies" },
};
