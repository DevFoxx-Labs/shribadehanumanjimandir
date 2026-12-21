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

/** `untilPayments`: true only while no money module is on (hidden automatically once one is). */
export type LegalSection = { heading: L; paras?: L[]; list?: L[]; untilPayments?: boolean };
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
    fssai: brand.trust.fssai ?? (locale === "hi" ? "[FSSAI लाइसेंस संख्या — पुष्टि बाकी]" : "[FSSAI licence number — to be confirmed]"),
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
    version: "1.9",
    updated: "2026-12-22",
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
          { hi: "पोर्टल पर कोई ट्रैकर नहीं है, और आप बिना कोई जानकारी दिए सभी पेज पढ़ सकते हैं। व्यक्तिगत जानकारी केवल तब ली जाती है जब आप स्वयं पूजा बुक करें या भुगतान करें, और केवल उतनी जितनी नीचे लिखी है।", en: "The portal has no trackers, and you can read every page without giving us anything. Personal data is collected only when you yourself book a puja or pay, and only what is listed below." },
        ],
        list: [
          { hi: "सर्वर लॉग: जब आपका ब्राउज़र कोई पेज माँगता है, होस्टिंग सर्वर तकनीकी रूप से आपका IP पता, ब्राउज़र का प्रकार, माँगा गया पता और समय दर्ज करता है। उद्देश्य: सेवा चलाना, सुरक्षा और दुरुपयोग रोकना (वैध उपयोग)। अवधि: {logs}।", en: "Server logs: when your browser requests a page, the hosting server records your IP address, browser type, the address requested and the time. Purpose: running the service, security and abuse prevention (legitimate use). Kept for: {logs}." },
          { hi: "ईमेल: यदि आप हमें या शिकायत अधिकारी को ईमेल करते हैं, तो आपका नाम, ईमेल पता और संदेश केवल उत्तर देने और मामले के निपटारे के लिए उपयोग होता है। अवधि: {mail}।", en: "Email: if you write to us or the Grievance Officer, your name, email address and message are used only to reply and resolve the matter. Kept for: {mail}." },
          { hi: "मोबाइल नंबर और साइन-इन कोड (केवल भुगतान/चेकआउट के समय): आपका मोबाइल नंबर आपका भक्त-खाता बनाता है। एक-बार का कोड हमारे पास केवल बदले हुए (हैश) रूप में रहता है और 30 दिन में मिटा दिया जाता है। उद्देश्य: साइन-इन और आपकी सेवा/ऑर्डर के बारे में संपर्क (सहमति)। अवधि: खाता रहने तक।", en: "Mobile number and sign-in codes (only when you check out): your mobile number creates your devotee account. The one-time code is stored only in scrambled (hashed) form and deleted after 30 days. Purpose: sign-in and contacting you about your service or order (consent). Kept for: as long as the account exists." },
          { hi: "चेकआउट विवरण: ईमेल (वैकल्पिक), पता (केवल डिलीवरी या 80G रसीद के लिए), आपने क्या चुना और कितना भुगतान किया, और भुगतान का संदर्भ। उद्देश्य: पूजा, प्रसाद या रसीद पूरी करना और कानूनन ज़रूरी हिसाब रखना। अधूरे (बिना भुगतान) चेकआउट समाप्त होने के 24 घंटे बाद मिटा दिए जाते हैं; भुगतान हुए रिकॉर्ड कानूनी अवधि तक रखे जाते हैं।", en: "Checkout details: email (optional), address (only for a delivery or an 80G receipt), what you chose and paid, and the payment reference. Purpose: completing the puja, prasad or receipt and keeping the accounts the law requires. Unpaid checkouts are deleted 24 hours after they expire; paid records are kept for the statutory period." },
          { hi: "पूजा बुकिंग (संकल्प): भक्त का नाम, परिवार के अधिकतम 5 नाम, गोत्र (वैकल्पिक), मनोकामना (वैकल्पिक), WhatsApp नंबर, चुनी हुई पूजा, तिथि, बुकिंग कोड और बुकिंग का इतिहास। उद्देश्य: पुजारी द्वारा संकल्प में नाम पढ़ना, पुष्टि भेजना और पूजा का प्रमाण भेजना (आपकी माँगी सेवा पूरी करना)। परिवार के किसी सदस्य (बच्चों सहित) का नाम उनकी या अभिभावक की सहमति से ही लिखें। अवधि: नाम, गोत्र, मनोकामना और WhatsApp नंबर प्रमाण भेजने के 90 दिन बाद (या रद्द होने के 90 दिन बाद) मिटा दिए जाते हैं; राशि, तिथि और स्थिति हिसाब के लिए रहती है।", en: "Puja booking (sankalp): the devotee's name, up to 5 family names, gotra (optional), prayer (optional), WhatsApp number, the chosen puja, date, booking code and the booking's history. Purpose: the pujari reading the names in the sankalp, sending the confirmation and the proof of the puja (completing the service you asked for). Add a family member (including a child) only with their or their guardian's consent. Kept for: names, gotra, prayer and WhatsApp number are deleted 90 days after the proof is sent (or 90 days after a cancellation); the amount, date and status stay for the accounts." },
          { hi: "पूजा का प्रमाण: पूजा का फ़ोटो या वीडियो, जो मंदिर स्टाफ़ बनाता है। आपको एक निजी लिंक मिलता है जो 7 दिन चलता है; अपनी बुकिंग से 90 दिन तक नया लिंक ले सकते हैं। 90 दिन बाद फ़ाइल मिटा दी जाती है।", en: "Proof of the puja: a photo or video made by temple staff. You get a private link valid for 7 days, and can get a fresh one from your bookings for 90 days. The file is deleted after 90 days." },
          { hi: "दान: उद्देश्य, राशि, आपका नाम (या \"गुप्त दान\"), किसके नाम से दान (वैकल्पिक), भारतीय स्रोत की आपकी घोषणा, रसीद संख्या और भुगतान का संदर्भ। 80G रसीद माँगने पर ही: आपका PAN (हमारे डेटाबेस में एन्क्रिप्टेड; रसीद पर केवल अंतिम 4 अक्षर) और पता। उद्देश्य: रसीद देना, ट्रस्ट का हिसाब, और 80G दान का विवरण आयकर विभाग को देना (कानूनी दायित्व)। अवधि: रसीदें वित्तीय रिकॉर्ड हैं; आयकर कानून ट्रस्ट के हिसाब के लिए जितनी अवधि माँगता है उतनी रखी जाती हैं, फिर मिटाई जाती हैं।", en: "Donations: purpose, amount, your name (or \"anonymous\"), the name you donate in (optional), your declaration of an Indian source, the receipt number and the payment reference. Only if you ask for an 80G receipt: your PAN (encrypted in our database; only its last 4 characters on the receipt) and address. Purpose: issuing the receipt, the trust's accounts, and reporting 80G donations to the Income Tax Department (legal obligation). Kept for: receipts are financial records, kept for the period the Income-tax law requires for the trust's accounts, then deleted." },
          { hi: "प्रसाद ऑर्डर: क्या और कितना मँगाया, डिलीवरी या काउंटर से लेना, डिलीवरी का पता और पिनकोड, ऑर्डर कोड, कूरियर व ट्रैकिंग संख्या, ऑर्डर का इतिहास, और बिल (बिल ऑफ़ सप्लाई या टैक्स इनवॉइस) पर आपका नाम, पता और राज्य। उपहार भेजने पर: पाने वाले का नाम, फ़ोन, पता और आपका संदेश; उनकी जानकारी उनकी सहमति से ही दें। उद्देश्य: प्रसाद पहुँचाना या काउंटर पर देना और GST कानून के अनुसार बिल रखना (आपकी माँगी सेवा और कानूनी दायित्व)। अवधि: उपहार संदेश पहुँचने या रद्द होने पर मिटा दिया जाता है; पता ऑर्डर के साथ और बिल GST कानून जितनी अवधि माँगे उतना रखा जाता है।", en: "Prasad orders: what you ordered and how many, delivery or counter pickup, the delivery address and pincode, the order code, the courier and tracking number, the order's history, and your name, address and state on the bill (bill of supply or tax invoice). For a gift: the recipient's name, phone, address and your message; give their details only with their consent. Purpose: delivering the prasad or handing it over at the counter and keeping bills as GST law requires (the service you asked for, and a legal obligation). Kept for: the gift message is erased once the order is delivered or cancelled; the address stays with the order and bills are kept for the period GST law requires." },
          { hi: "सहमति रिकॉर्ड: आपने क्या स्वीकारा, कब, किस सूचना-संस्करण पर, ब्राउज़र का नाम और छोटा किया गया IP। उद्देश्य: यह प्रमाण कि सहमति ली गई (कानूनी दायित्व)। अवधि: अनुपालन दिखाने के लिए जितना ज़रूरी हो।", en: "Consent records: what you agreed to, when, to which notice version, the browser name and a shortened IP. Purpose: proof that consent was given (legal obligation). Kept for: as long as needed to show compliance." },
          { hi: "आरती रिमाइंडर (केवल यदि आप चालू करें): आपने कौन-सी आरती चुनी; पुश सूचना के लिए आपके ब्राउज़र का पुश-पता और उसकी एन्क्रिप्शन कुंजियाँ (इसमें नाम या नंबर नहीं होता); ईमेल रिमाइंडर के लिए आपका ईमेल। उद्देश्य: आरती से 15 मिनट पहले सूचना (सहमति, हर तरीका अलग)। अवधि: जब तक आप बंद न करें; जो ब्राउज़र 180 दिन उपयोग न हो या बार-बार विफल हो, उसका पता अपने-आप मिट जाता है।", en: "Aarti reminders (only if you turn them on): which aartis you chose; for push, your browser's push address and its encryption keys (no name or number in it); for email, your email. Purpose: a notice 15 minutes before the aarti (consent, separately per channel). Kept until you switch it off; a browser unused for 180 days or failing repeatedly is removed automatically." },
          { hi: "पाठ संकल्प (केवल यदि आप खाते में संकल्प लें): कौन-सा पाठ, कितने पाठ का संकल्प, अब तक की गिनती और तिथियाँ। उद्देश्य: हर उपकरण पर आपकी गिनती दिखाना (आपके अनुरोध पर सेवा)। अवधि: जब तक आप संकल्प न हटाएँ या खाता न मिटाएँ।", en: "Path sankalps (only if you take one in your account): which text, how many readings you resolved, the count so far and the dates. Purpose: showing your count on every device (a service you ask for). Kept until you remove the sankalp or delete your account." },
          { hi: "राम नाम लेखन: पूरे हुए पन्नों की कुल गिनती (सबकी मिलाकर, बिना नाम के), और साइन इन होने पर आपके खाते के पन्नों की गिनती। आप जो लिखते हैं वह भेजा या सहेजा नहीं जाता। बॉट रोकने के लिए ब्राउज़र एक छोटी गणना हल करता है; उसका एक-बार का टोकन एक दिन रखा जाता है ताकि दोबारा न गिना जाए। अवधि: खाते की गिनती खाता मिटाने तक; टोकन 1 दिन।", en: "Ram naam lekhan: the total of completed pages (everyone's together, with no names) and, when you are signed in, your account's page count. What you write is never sent or stored. To stop bots, your browser solves a small puzzle; its one-time token is kept for one day so a page is not counted twice. Kept for: the account count until you delete your account; tokens 1 day." },
          { hi: "सेवा व आयोजन पंजीकरण (केवल यदि आप पंजीकरण करें): कौन-सा आयोजन, आपके द्वारा दिया गया नाम, स्थिति (पक्का, प्रतीक्षा सूची, रद्द) और समय; सूचना के लिए आपके खाते का मोबाइल नंबर और (यदि जोड़ा हो) ईमेल। उद्देश्य: आपका स्थान रखना, प्रतीक्षा सूची चलाना और आयोजन से जुड़ी सूचना भेजना (आपके अनुरोध पर सेवा)। मंदिर स्टाफ़ को सूची में नाम और छिपा हुआ (आंशिक) मोबाइल नंबर दिखता है। संदेश Resend (ईमेल) और AiSensy (WhatsApp) से जाते हैं। अवधि: आयोजन के 90 दिन बाद हटाया जाता है; खाता मिटाने पर तुरंत।", en: "Volunteer and event sign-ups (only if you sign up): which event, the name you gave, the status (confirmed, waitlist, cancelled) and times; your account's mobile number and email (if added) for messages. Purpose: keeping your place, running the waitlist and sending messages about the event (a service you ask for). Temple staff see the name and a masked mobile number on the list. Messages go through Resend (email) and AiSensy (WhatsApp). Kept until 90 days after the event; deleted at once if you delete your account." },
          { hi: "फ़ॉर्म 10BE (केवल 80G रसीद वाले दान पर): ट्रस्ट द्वारा फ़ॉर्म 10BD दाखिल करने के बाद आयकर पोर्टल आपका फ़ॉर्म 10BE बनाता है, जिसमें आपका नाम, PAN, पता और दान की राशि होती है। मंदिर का लेखा स्टाफ़ उसकी PDF आपके खाते में जोड़ता है ताकि आप उसे साइन इन करके डाउनलोड कर सकें; जोड़ते समय प्रमाणपत्र के PAN के अंतिम 4 अक्षर आपकी रसीदों से मिलाए जाते हैं। यह फ़ाइल हमारे डेटाबेस में रहती है और किसी संदेश में नहीं भेजी जाती (संदेश में केवल वित्त वर्ष और खाते का लिंक होता है)। उद्देश्य: कानूनी दायित्व पूरा करना और आपको प्रमाणपत्र देना। अवधि: जब तक आप खाता न मिटाएँ; खाता मिटाने पर यह प्रति हटा दी जाती है (मूल प्रति आयकर पोर्टल पर रहती है)।", en: "Form 10BE (only for donations with an 80G receipt): after the trust files Form 10BD, the income-tax portal generates your Form 10BE, which shows your name, PAN, address and the amount. The temple's accounts staff attach that PDF to your account so you can download it when signed in; before it is attached, the last 4 characters of the PAN on the certificate are matched against your receipts. The file is kept in our database and is never sent in a message (messages carry only the financial year and a link to your account). Purpose: meeting a legal obligation and giving you your certificate. Kept until you delete your account; deleting it removes this copy (the original stays on the income-tax portal)." },
          { hi: "दान का सार्वजनिक हिसाब: पोर्टल पर दिखने वाले कोषवार और मासिक योग जारी रसीदों से अपने-आप बनते हैं। उनमें कोई नाम या अकेला दान नहीं होता, और 5 से कम दान वाला कोई कोष या महीना अलग से नहीं दिखाया जाता। यह व्यक्तिगत डेटा नहीं है।", en: "Public donation figures: the totals by fund and by month on the portal are built automatically from issued receipts. They contain no names and no single gifts, and no fund or month with fewer than 5 gifts is shown on its own. This is not personal data." },
          { hi: "दुरुपयोग की सीमा: साइन-इन, OTP, राम नाम और खाते की क्रियाओं पर गिनती की सीमा के लिए छोटा किया गया IP या खाता-पहचान एक छोटी अवधि के लिए रखी जाती है। उद्देश्य: सुरक्षा (वैध उपयोग)। अवधि: अधिकतम 2 दिन।", en: "Abuse limits: for rate limits on sign-in, OTP, Ram naam and account actions, a shortened IP or the account id is kept for a short window. Purpose: security (legitimate use). Kept for: at most 2 days." },
          { hi: "खाते का नाम और ईमेल (वैकल्पिक): \"मेरा डेटा\" पेज पर आप इन्हें स्वयं जोड़ या सुधार सकते हैं। उद्देश्य: रसीद व सूचनाएँ। अवधि: खाता रहने तक।", en: "Account name and email (optional): you can add or correct them yourself on the \"My data\" page. Purpose: receipts and messages. Kept while the account exists." },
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
          { hi: "डेटाबेस प्रदाता (डेटा प्रसंस्करणकर्ता): {database}। इसमें स्टाफ़ खाते, ऑडिट लॉग, प्रकाशित सूचनाएँ, और (भुगतान शुरू होने पर) भक्त-खाते, सहमति रिकॉर्ड, चेकआउट, पूजा बुकिंग, दान रसीदें, प्रसाद ऑर्डर और बिल रहते हैं।", en: "Database provider (data processor): {database}. It holds staff accounts, the audit log, published notices and, once payments start, devotee accounts, consent records, checkouts, puja bookings, donation receipts, prasad orders and bills." },
          { hi: "फ़ाइल भंडारण: Cloudflare R2 (प्रसंस्करणकर्ता) में श्रृंगार फ़ोटो (स्थान आदि की मेटाडेटा हटाकर) और पूजा के प्रमाण (फ़ोटो/वीडियो, निजी, 90 दिन) रहते हैं। आपका ब्राउज़र इससे सीधे नहीं जुड़ता; फ़ाइलें इसी पोर्टल से आती हैं।", en: "File storage: Cloudflare R2 (processor) holds the shringar photos (location and other metadata removed) and the proofs of pujas (photos/videos, private, 90 days). Your browser never connects to it; files are served by this portal." },
          { hi: "ईमेल: Resend (Resend Inc., प्रसंस्करणकर्ता) बुकिंग की पुष्टि, बदलाव, रिफ़ंड, प्रमाण का लिंक और दान रसीद का लिंक ईमेल से भेजता है; उसे केवल आपका ईमेल पता (यदि दिया हो), नाम, पूजा या दान का उद्देश्य, राशि, तिथि और बुकिंग कोड या रसीद संख्या मिलती है। PAN और पता कभी नहीं।", en: "Email: Resend (Resend Inc., processor) sends booking confirmations, changes, refunds, the proof link and the donation receipt link by email; it receives only your email address (if given), the name, the puja or donation purpose, amount, date and booking code or receipt number. Never your PAN or address." },
          { hi: "WhatsApp: AiSensy (प्रसंस्करणकर्ता, Meta के WhatsApp Business प्लेटफ़ॉर्म के माध्यम से) बुकिंग के वही संदेश WhatsApp पर भेजता है; उसे आपका WhatsApp नंबर, भक्त का नाम, पूजा, तिथि, बुकिंग कोड और प्रमाण का लिंक मिलता है। गोत्र, मनोकामना और परिवार के नाम किसी संदेश में नहीं जाते।", en: "WhatsApp: AiSensy (processor, through Meta's WhatsApp Business platform) sends the same booking messages on WhatsApp; it receives your WhatsApp number, the devotee's name, the puja, date, booking code and the proof link. Gotra, prayer and family names are never put in a message." },
          { hi: "दान रसीद WhatsApp पर: AiSensy आपके साइन-इन मोबाइल नंबर पर रसीद का लिंक भेजता है; उसे नाम (गुप्त दान में नहीं), राशि, उद्देश्य, रसीद संख्या और लिंक मिलता है।", en: "Donation receipt on WhatsApp: AiSensy sends the receipt link to your sign-in mobile number; it receives the name (not for an anonymous gift), amount, purpose, receipt number and the link." },
          { hi: "प्रसाद: डिलीवरी के लिए पाने वाले का नाम, फ़ोन और पता उस कूरियर को दिया जाता है जिससे मंदिर प्रसाद भेजता है (कूरियर का नाम ट्रैकिंग के साथ आपको बताया जाता है)। प्रसाद के संदेश (ऑर्डर, भेजा गया, पहुँचा, काउंटर पर तैयार, रद्द, रिफ़ंड) Resend और AiSensy से जाते हैं; उनमें प्रसाद का नाम, ऑर्डर कोड, ट्रैकिंग और बिल का लिंक होता है, पता या उपहार संदेश कभी नहीं।", en: "Prasad: for a delivery, the recipient's name, phone and address go to the courier the temple ships with (you are told the courier's name with the tracking number). Prasad messages (placed, dispatched, delivered, ready at the counter, cancelled, refunded) go through Resend and AiSensy; they carry the prasad name, order code, tracking and the bill link, never the address or the gift message." },
          { hi: "आयकर विभाग: 80G रसीद वाले दान का विवरण (नाम, PAN, पता, राशि) ट्रस्ट कानून के अनुसार आयकर विभाग को देता है (फ़ॉर्म 10BD)। यह कानूनी दायित्व है।", en: "Income Tax Department: for donations with an 80G receipt, the trust reports the name, PAN, address and amount to the Income Tax Department as the law requires (Form 10BD). This is a legal obligation." },
          { hi: "भुगतान गेटवे: Razorpay Software Pvt. Ltd. (प्रसंस्करणकर्ता)। भुगतान उनके पेज पर होता है; कार्ड, UPI या बैंक विवरण हम कभी नहीं देखते। उन्हें आपका मोबाइल, (दिया हो तो) ईमेल और राशि मिलती है।", en: "Payment gateway: Razorpay Software Pvt. Ltd. (processor). You pay on their screen; we never see card, UPI or bank details. They receive your mobile, email (if given) and the amount." },
          { hi: "SMS: MSG91 (Walkover Web Solutions Pvt. Ltd., प्रसंस्करणकर्ता) साइन-इन कोड भेजता है; उसे केवल आपका मोबाइल नंबर और कोड मिलता है।", en: "SMS: MSG91 (Walkover Web Solutions Pvt. Ltd., processor) sends the sign-in code; it receives only your mobile number and the code." },
          { hi: "पुश सूचना: यदि आप ब्राउज़र में आरती रिमाइंडर चालू करें, तो सूचना आपके ब्राउज़र की पुश सेवा से जाती है (Chrome/Edge/Android में Google Firebase Cloud Messaging, Firefox में Mozilla, Safari/iPhone में Apple, Windows में Microsoft)। उसे केवल एन्क्रिप्टेड संदेश (आरती का नाम और समय) मिलता है, आपका नाम या नंबर नहीं।", en: "Push notices: if you turn on aarti reminders in a browser, the notice goes through your browser's push service (Google Firebase Cloud Messaging for Chrome/Edge/Android, Mozilla for Firefox, Apple for Safari/iPhone, Microsoft for Windows). It receives only the encrypted message (the aarti's name and time), never your name or number." },
          { hi: "लाइव दर्शन: /live पेज पर \"लाइव देखें\" दबाने पर ही YouTube (Google LLC) का प्लेयर youtube-nocookie.com से लोड होता है; उसके बाद YouTube अपनी गोपनीयता नीति के अनुसार डेटा (जैसे IP पता) संसाधित करता है। दबाने से पहले YouTube से कुछ लोड नहीं होता।", en: "Live darshan: YouTube's (Google LLC) player loads from youtube-nocookie.com only when you press \"Watch live\" on /live; from then on YouTube processes data (such as your IP address) under its own privacy policy. Nothing loads from YouTube before you press it." },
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
          { hi: "यदि होस्टिंग, डेटाबेस या फ़ाइल सर्वर, या ईमेल (Resend) और WhatsApp (Meta) की सेवाएँ भारत के बाहर हैं तो वह डेटा वहीं संसाधित होता है; ऐसा केवल उन देशों में होगा जिन पर केंद्र सरकार ने रोक नहीं लगाई है।", en: "If the hosting, database or file servers, or the email (Resend) and WhatsApp (Meta) services, are outside India, that data is processed there; only in countries the Central Government has not restricted." },
        ],
      },
      { heading: { hi: "आपके अधिकार", en: "Your rights" }, list: rightsList, paras: [{ hi: "अधिकारों का प्रयोग निःशुल्क है: शिकायत अधिकारी ({gName}, {gEmail}) को ईमेल करें। हम पहचान की पुष्टि कर सकते हैं, {ack} घंटे में प्राप्ति की सूचना देंगे और {days} दिनों में उत्तर देंगे।", en: "Using your rights is free: email the Grievance Officer ({gName}, {gEmail}). We may verify your identity, acknowledge within {ack} hours and reply within {days} days." }] },
      {
        heading: { hi: "खाते में अपने अधिकार", en: "Your rights in your account" },
        list: [
          { hi: "देखना: \"मेरा डेटा\" (/khata/data) पर पढ़ने योग्य सारांश (PDF) या पूरी फ़ाइल (JSON) डाउनलोड करें: हमारे पास क्या है, किस काम के लिए, किसे दिया गया।", en: "Access: on \"My data\" (/khata/data), download a readable summary (PDF) or the full file (JSON): what we hold, what for, and who it went to." },
          { hi: "सुधार: नाम और ईमेल वहीं बदलें। मोबाइल नंबर बदलने के लिए शिकायत अधिकारी को लिखें (नए नंबर की पुष्टि ज़रूरी)।", en: "Correction: change your name and email there. To change the mobile number, write to the Grievance Officer (the new number must be verified)." },
          { hi: "मिटाना: \"खाता हटाएँ\" से मोबाइल, ईमेल, नाम, सहेजे पते, संकल्प के नाम, डिलीवरी पते, उपहार संदेश, रिमाइंडर और सत्र मिटते हैं। दान रसीदें, प्रसाद बिल और भुगतान के रिकॉर्ड कानून (आयकर व GST) के अनुसार जारी रूप में रखे जाते हैं; सहमति-इतिहास प्रमाण के रूप में रहता है। चल रही पूजा या ऑर्डर पूरा होने के बाद ही खाता हटता है।", en: "Erasure: \"Delete account\" erases your mobile, email, name, saved addresses, sankalp names, delivery addresses, gift messages, reminders and sessions. Donation receipts, prasad bills and payment records are kept as issued, as the law (income tax and GST) requires; the consent history stays as proof. An account can be deleted once any puja or order in progress has finished." },
          { hi: "सहमति वापस लेना: \"सहमतियाँ\" और \"रिमाइंडर\" पेज पर, तुरंत प्रभावी। नामांकन या अन्य अनुरोध: शिकायत अधिकारी को लिखें।", en: "Withdrawing consent: on the \"Consents\" and \"Reminders\" pages, effective at once. Nomination or any other request: write to the Grievance Officer." },
        ],
      },
      {
        heading: { hi: "बच्चे", en: "Children" },
        paras: [
          { hi: "पोर्टल बच्चों से कोई डेटा नहीं माँगता और किसी की ट्रैकिंग या व्यवहार-निगरानी नहीं करता। भक्त-खाता और भुगतान केवल 18 वर्ष या अधिक आयु के लिए हैं। संकल्प में परिवार के बच्चे का नाम माता-पिता या अभिभावक ही लिखें; वह नाम केवल पूजा के संकल्प में पढ़ने के लिए है और 90 दिन बाद मिटा दिया जाता है।", en: "The portal asks children for no data and tracks or profiles no one. Devotee accounts and payments are for people aged 18 or over. A child's name in a sankalp is added only by a parent or guardian; it is used only to be read in the puja's sankalp and is deleted after 90 days." },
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
    version: "1.6",
    updated: "2026-12-22",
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
      {
        heading: { hi: "ऑनलाइन पूजा बुकिंग", en: "Online puja booking" },
        list: [
          { hi: "हर पूजा के पेज पर लिखा है कि क्या होता है, कौन करता है, कहाँ, कब, प्रमाण कैसे आएगा और रद्द करने का नियम; ये भुगतान से पहले दिखते हैं और आपकी बुकिंग पर वही नियम लागू रहता है।", en: "Each puja's page says what is done, who performs it, where, when, how the proof arrives and the cancellation rule; you see these before paying, and that rule stays with your booking." },
          { hi: "पूजा श्रद्धा का अर्पण है। किसी फल, मनोकामना-पूर्ति या परिणाम की गारंटी नहीं दी जाती।", en: "A puja is an offering of devotion. No result, fulfilment of a wish or outcome is promised." },
          { hi: "पूजा शुल्क दान नहीं है और उस पर 80G छूट नहीं मिलती।", en: "A puja fee is not a donation and carries no 80G deduction." },
          { hi: "संकल्प में सही नाम लिखना आपकी ज़िम्मेदारी है; किसी और का नाम उसकी (या बच्चे के अभिभावक की) सहमति से ही लिखें। अनुचित या अपमानजनक पाठ वाली बुकिंग मंदिर पूरी राशि लौटाकर रद्द कर सकता है।", en: "Writing correct names in the sankalp is your responsibility; add someone else's name only with their (or a child's guardian's) consent. The temple may cancel a booking with improper or offensive text, refunding it in full." },
          { hi: "मंदिर बंद होने, ग्रहण या अन्य कारण से पूजा न हो सके तो मंदिर तिथि बदलने का प्रस्ताव देगा या पूरी राशि लौटाएगा।", en: "If the puja can't take place (temple closure, an eclipse or another reason), the temple will offer another date or refund in full." },
        ],
      },
      {
        heading: { hi: "ऑनलाइन प्रसाद", en: "Online prasad" },
        list: [
          { hi: "हर प्रसाद के पेज पर वज़न, सामग्री, उपयोग की अवधि और मंदिर का FSSAI लाइसेंस ({fssai}) भुगतान से पहले दिखते हैं। \"गर्भगृह में अर्पित\" जैसी बात तभी लिखी जाती है जब वह सत्य हो।", en: "Each prasad's page shows the weight, ingredients, shelf life and the temple's FSSAI licence ({fssai}) before you pay. A line such as \"offered in the sanctum\" appears only when it is true." },
          { hi: "प्रसाद डिलीवरी से (केवल उन पिनकोड पर जहाँ मंदिर भेजता है, अनुमानित दिनों के साथ) या मंदिर के काउंटर से QR दिखाकर लिया जा सकता है। डिलीवरी शुल्क चेकआउट पर अलग पंक्ति में दिखता है।", en: "Prasad is delivered (only to pincodes the temple ships to, with an estimated number of days) or collected at the temple counter by showing a QR. The delivery fee is shown as its own line at checkout." },
          { hi: "उपहार में भेजने पर पाने वाले का सही नाम, फ़ोन और पता देना आपकी ज़िम्मेदारी है, और वह उनकी सहमति से ही दें।", en: "When you send prasad as a gift, giving the recipient's correct name, phone and address is your responsibility, and only with their consent." },
          { hi: "प्रसाद दान नहीं है और उस पर 80G छूट नहीं मिलती। हर ऑर्डर का बिल (बिल ऑफ़ सप्लाई या टैक्स इनवॉइस) अलग बनता है।", en: "Prasad is not a donation and carries no 80G deduction. Each order gets its own bill (bill of supply or tax invoice)." },
          { hi: "वापसी, बदलना और शिपिंग: रिफ़ंड व रद्दीकरण नीति और शिपिंग नीति में।", en: "Returns, replacements and shipping: see the Refund & Cancellation Policy and the Shipping Policy." },
        ],
      },
      {
        heading: { hi: "ऑनलाइन दान", en: "Online donations" },
        list: [
          { hi: "दान स्वेच्छा से है; इसके बदले कोई वस्तु, सेवा या परिणाम नहीं दिया जाता। पूजा शुल्क और प्रसाद दान नहीं हैं।", en: "A donation is voluntary; nothing, no service and no outcome is given in return. Puja fees and prasad are not donations." },
          { hi: "इस पोर्टल पर विदेशी योगदान स्वीकार नहीं किया जाता: केवल भारतीय नागरिक अपने धन से, भारतीय स्रोत से, भारतीय रुपये में दान कर सकते हैं। आप दान से पहले इसकी घोषणा करते हैं। विदेशी कार्ड या स्रोत से आया भुगतान अपने-आप लौटा दिया जाता है और उसकी रसीद नहीं बनती।", en: "This portal does not accept foreign contributions: only citizens of India may donate, from their own funds, from an Indian source, in Indian rupees. You declare this before donating. A payment from a foreign card or source is refunded automatically and gets no receipt." },
          { hi: "हर दान की रसीद तुरंत बनती है, वित्त वर्ष में क्रमांक के साथ। 80G पाठ केवल तभी छपता है जब ट्रस्ट के पास वैध 80G पंजीकरण हो और आपने 80G रसीद माँगी हो; गुप्त दान पर 80G रसीद नहीं बनती। PAN और नाम सही देना आपकी ज़िम्मेदारी है।", en: "Every donation gets a receipt at once, numbered within the financial year. 80G text is printed only when the trust holds a valid 80G registration and you asked for an 80G receipt; an anonymous donation gets no 80G receipt. Giving your correct PAN and name is your responsibility." },
          { hi: "रसीद में गलती हो तो ट्रस्ट उसे रद्द (विपरीत प्रविष्टि) कर नई जानकारी के अनुसार निर्णय ले सकता है; रसीद-क्रमांक कभी दोबारा उपयोग नहीं होता।", en: "If a receipt is wrong, the trust may cancel it (a reversing entry) and decide on the corrected details; a receipt number is never reused." },
        ],
      },
      {
        heading: { hi: "लाइव दर्शन और रिमाइंडर", en: "Live darshan and reminders" },
        list: [
          { hi: "लाइव प्रसारण मंदिर की अनुमति से YouTube पर होता है; वह कभी भी रुक या बदल सकता है और उसकी कोई गारंटी नहीं है। उसे रिकॉर्ड कर व्यावसायिक उपयोग न करें।", en: "The live stream runs on YouTube with the temple's permission; it may stop or change at any time and is not guaranteed. Do not record it for commercial use." },
          { hi: "आरती रिमाइंडर एक सुविधा है: मंदिर का समय बदलने, नेटवर्क या ब्राउज़र के कारण कोई रिमाइंडर देर से या न पहुँचे, यह संभव है।", en: "Aarti reminders are a convenience: a reminder may arrive late or not at all because of a timing change, the network or the browser." },
        ],
      },
      {
        heading: { hi: "सेवा व आयोजन पंजीकरण", en: "Volunteer and event sign-ups" },
        list: [
          { hi: "पंजीकरण निःशुल्क है और इसके लिए कभी भुगतान नहीं माँगा जाता। स्थान सीमित हैं और पहले आओ, पहले पाओ के क्रम में दिए जाते हैं।", en: "Signing up is free and no payment is ever asked for it. Places are limited and given in the order people sign up." },
          { hi: "स्थान भर जाने पर आप प्रतीक्षा सूची में जुड़ सकते हैं (यदि खुली हो)। किसी के रद्द करने या स्थान बढ़ने पर सूची में सबसे पहले वाला व्यक्ति अपने-आप पक्का होता है और उसे संदेश जाता है।", en: "When places are full you can join the waitlist (if there is one). When someone cancels or places are added, the first person on the waitlist is confirmed automatically and told." },
          { hi: "आयोजन शुरू होने से पहले आप \"मेरे पंजीकरण\" में अपना पंजीकरण रद्द कर सकते हैं। मंदिर पक्के हो चुके लोगों से कम स्थान कभी नहीं करता; यदि मंदिर आयोजन रद्द करता है, तो सभी को कारण के साथ सूचना दी जाती है।", en: "You can cancel your sign-up in \"My sign-ups\" before the event starts. The temple never reduces places below those already confirmed; if it cancels an event, everyone is told with the reason." },
          { hi: "आयोजन स्थल पर मंदिर और स्थानीय प्रशासन के निर्देश मानें।", en: "Follow the temple's and the local administration's instructions at the event." },
        ],
      },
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
    version: "1.7",
    updated: "2026-12-22",
    sections: [
      { heading: { hi: "कुकी", en: "Cookies" }, paras: [{ hi: "कोई नहीं। सार्वजनिक पेज न कुकी लगाते हैं, न एनालिटिक्स, विज्ञापन या तृतीय-पक्ष स्क्रिप्ट लोड करते हैं। इसलिए कुकी बैनर की आवश्यकता नहीं है।", en: "None. Public pages set no cookies and load no analytics, ads or third-party scripts, so there is no cookie banner." }, { hi: "स्टाफ़ एडमिन (/admin, केवल मंदिर स्टाफ़): साइन-इन पर एक सत्र कुकी rd_staff (__Host-rd_staff) लगती है। श्रेणी: अनिवार्य (साइन-इन के लिए); HttpOnly, Secure, SameSite=Strict; अवधि: अधिकतम 12 घंटे, 30 मिनट निष्क्रियता पर समाप्त, साइन-आउट पर हटती है। सार्वजनिक पेज इसे नहीं पढ़ते।", en: "Staff admin (/admin, temple staff only): signing in sets one session cookie, rd_staff (__Host-rd_staff). Category: strictly necessary (to stay signed in); HttpOnly, Secure, SameSite=Strict; lasts at most 12 hours, ends after 30 minutes idle and is deleted on sign-out. Public pages never read it." }, { hi: "चेकआउट (/tokri, केवल जब आप मोबाइल से साइन इन करें): एक सत्र कुकी rd_devotee (__Host-rd_devotee)। श्रेणी: अनिवार्य; HttpOnly, Secure, SameSite=Lax; अवधि: अधिकतम 30 दिन, 7 दिन उपयोग न होने पर समाप्त, साइन-आउट पर हटती है।", en: "Checkout (/tokri, only when you sign in with your mobile): one session cookie, rd_devotee (__Host-rd_devotee). Category: strictly necessary; HttpOnly, Secure, SameSite=Lax; lasts at most 30 days, ends after 7 days unused, deleted on sign-out." }, { hi: "भुगतान: \"भुगतान करें\" दबाने पर ही Razorpay का भुगतान-पेज खुलता है; वह धोखाधड़ी रोकने के लिए अपनी अनिवार्य कुकी लगा सकता है (Razorpay की नीति के अनुसार)। यह किसी और पेज पर नहीं खुलता।", en: "Payment: Razorpay's payment screen opens only when you press Pay; it may set its own strictly necessary cookies for fraud prevention (under Razorpay's policy). It never loads on any other page." }, { hi: "लाइव दर्शन (/live): \"लाइव देखें\" दबाने पर ही YouTube का प्लेयर youtube-nocookie.com से लोड होता है; YouTube तब अपनी नीति के अनुसार स्टोरेज उपयोग कर सकता है। दबाने से पहले कुछ लोड नहीं होता।", en: "Live darshan (/live): YouTube's player loads from youtube-nocookie.com only when you press \"Watch live\"; YouTube may then use storage under its own policy. Nothing loads before you press it." }] },
      {
        heading: { hi: "ब्राउज़र स्टोरेज", en: "Browser storage" },
        list: [
          { hi: "rd-text-size (localStorage): आपके द्वारा चुना गया अक्षर-आकार। केवल तब सहेजा जाता है जब आप A+ / A− दबाते हैं; कभी सर्वर पर नहीं भेजा जाता; श्रेणी: कार्यात्मक (आपके अनुरोध पर); अवधि: जब तक आप ब्राउज़र डेटा न मिटाएँ या आकार सामान्य न करें।", en: "rd-text-size (localStorage): the text size you chose. Saved only when you press A+ / A−; never sent to the server; category: functional (at your request); kept until you clear browser data or reset the size." },
          { hi: "सर्विस वर्कर /sw.js और पुश सदस्यता: केवल जब आप \"रिमाइंडर\" पेज पर पुश सूचना चालू करें या पाठ \"बिना इंटरनेट के लिए सहेजें\"। यह सूचना दिखाता है और सहेजे पाठ खोलता है; कुछ ट्रैक नहीं करता। श्रेणी: कार्यात्मक (आपके अनुरोध पर); अवधि: जब तक आप \"बंद करें\"/\"सहेजे पाठ हटाएँ\" न दबाएँ या ब्राउज़र की साइट-सेटिंग से हटाएँ।", en: "Service worker /sw.js and push subscription: only when you turn on push on the \"Reminders\" page or press \"Save for offline\" on the path pages. It shows the notice and opens saved texts; it tracks nothing. Category: functional (at your request); lasts until you press \"Turn off\" / \"Remove saved texts\" or remove it in the browser's site settings." },
          { hi: "rd-offline-v1 (Cache Storage): केवल \"बिना इंटरनेट के लिए सहेजें\" दबाने पर। इसमें पाठ के सार्वजनिक पेज (चालीसा, आरती आदि), ऑफ़लाइन पेज और उनकी फ़ाइलें (स्टाइल, स्क्रिप्ट, फ़ॉन्ट) रहती हैं; खाता, टोकरी, भुगतान, एडमिन या कोई व्यक्तिगत पेज कभी नहीं। श्रेणी: कार्यात्मक (आपके अनुरोध पर); अवधि: जब तक आप \"सहेजे पाठ हटाएँ\" न दबाएँ या ब्राउज़र डेटा न मिटाएँ।", en: "rd-offline-v1 (Cache Storage): only after you press \"Save for offline\". It holds the public path pages (Chalisa, aarti and others), the offline page and their files (styles, scripts, fonts); never account, basket, payment, admin or any personal page. Category: functional (at your request); kept until you press \"Remove saved texts\" or clear browser data." },
          { hi: "rd-basket (localStorage): सेवा टोकरी में आपने जो चुना (कोई मूल्य नहीं)। पूजा जोड़ने पर इसमें उस पूजा का संकल्प (तिथि, नाम, परिवार के नाम, गोत्र, मनोकामना, WhatsApp नंबर) भी रहता है, केवल इसी उपकरण पर, ताकि भुगतान के समय भेजा जा सके। केवल कुछ जोड़ने पर सहेजा जाता है; मूल्य दिखाने और भुगतान के लिए ही सर्वर को भेजा जाता है; श्रेणी: कार्यात्मक (आपके अनुरोध पर); अवधि: 24 घंटे, या भुगतान होने या हटाने पर हट जाता है। दान जोड़ने पर इसमें आपकी चुनी राशि, नाम (या गुप्त दान), किसके नाम से, और केवल 80G रसीद माँगने पर आपका PAN भी रहता है, केवल इसी उपकरण पर। प्रसाद जोड़ने पर डिलीवरी या काउंटर का चुनाव, और उपहार में भेजने पर पाने वाले का नाम, फ़ोन, पता और संदेश भी रहता है, केवल इसी उपकरण पर। साझा उपकरण पर भुगतान के बाद ब्राउज़र डेटा मिटा दें।", en: "rd-basket (localStorage): what you put in the Seva basket (no prices). When you add a puja, it also holds that puja's sankalp (date, name, family names, gotra, prayer, WhatsApp number), on this device only, so it can be sent at checkout. Saved only when you add something; sent to our server only to show prices and to pay; category: functional (at your request); kept for 24 hours, or removed once you have paid or remove it. For a donation it holds the amount you chose, your name (or anonymous), the dedication name and, only if you asked for an 80G receipt, your PAN, on this device only. For prasad it holds delivery or pickup and, for a gift, the recipient's name, phone, address and message, on this device only. On a shared device, clear browser data after paying." },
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
    version: "1.4",
    updated: "2026-12-20",
    sections: [
      { heading: { hi: "वर्तमान स्थिति", en: "Today" }, untilPayments: true, paras: [{ hi: "पोर्टल पर अभी पूजा बुकिंग, दान या प्रसाद के लिए कोई भुगतान नहीं लिया जाता। यदि किसी ने इस पोर्टल के नाम पर आपसे भुगतान माँगा है, तो वह हमारी ओर से नहीं है; शिकायत अधिकारी को सूचित करें।", en: "The portal takes no payment for puja booking, donations or prasad yet. If anyone asked you to pay in this portal's name, it was not us; please tell the Grievance Officer." }] },
      {
        heading: { hi: "अपने-आप होने वाले रिफ़ंड", en: "Automatic refunds" },
        list: [
          { hi: "भुगतान के बीच कोई पूजा-स्लॉट या प्रसाद भर गया: केवल उसी चीज़ की पूरी राशि लौटाई जाती है, बाकी टोकरी पूरी होती है।", en: "A puja slot or prasad sold out while you were paying: the full amount of that item alone is refunded; the rest of the basket goes ahead." },
          { hi: "एक ही टोकरी का दोबारा भुगतान, या ऐसा भुगतान जो किसी टोकरी से मेल न खाए: पूरी राशि लौटाई जाती है।", en: "A second payment for the same basket, or a payment that matches no basket: refunded in full." },
          { hi: "पैसे कटे पर पुष्टि नहीं मिली: भुगतान या तो पुष्ट होता है या अपने-आप लौट जाता है।", en: "Money debited but no confirmation: the payment is either confirmed or refunded automatically." },
          { hi: "रिफ़ंड उसी माध्यम (UPI, कार्ड, बैंक) में जाता है जिससे भुगतान हुआ। गेटवे इसे तुरंत शुरू करता है; खाते में दिखने का समय आपका बैंक तय करता है।", en: "Refunds go back to the method you paid with (UPI, card, bank). The gateway starts them at once; your bank decides when they show in your account." },
        ],
      },
      {
        heading: { hi: "पूजा बुकिंग: रद्द करना और तिथि बदलना", en: "Puja booking: cancelling and changing the date" },
        list: [
          { hi: "हर पूजा का अपना नियम है, जो उसके पेज पर भुगतान से पहले दिखता है: पूजा से कितने घंटे पहले तक आप स्वयं रद्द कर सकते हैं और कितने प्रतिशत राशि लौटेगी। आपकी बुकिंग पर वही नियम लागू रहता है जो भुगतान के समय दिखा था।", en: "Each puja has its own rule, shown on its page before you pay: until how many hours before the puja you can cancel yourself, and what percentage is refunded. Your booking keeps the rule shown when you paid." },
          { hi: "उस समय तक \"मेरी पूजा बुकिंग\" (/khata/seva) से एक बार तिथि बदल सकते हैं, यदि नई तिथि खाली हो।", en: "Until then you can change the date once from \"My puja bookings\" (/en/khata/seva), if the new date has room." },
          { hi: "उसके बाद, या दूसरी बार बदलने के लिए, मंदिर कार्यालय से संपर्क करें; कार्यालय कारण देखकर निर्णय लेता है।", en: "After that, or to change again, contact the temple office; the office decides case by case." },
          { hi: "पूजा हो जाने के बाद राशि नहीं लौटती। मंदिर की ओर से पूजा न हो सके तो पूरी राशि लौटती है या दूसरी तिथि दी जाती है।", en: "Once the puja has been performed, it is not refundable. If the temple can't perform it, you get a full refund or another date." },
          { hi: "पूजा शुल्क दान नहीं है।", en: "A puja fee is not a donation." },
        ],
      },
      {
        heading: { hi: "दान", en: "Donations" },
        list: [
          { hi: "दान स्वेच्छा से दिया जाता है और सामान्यतः लौटाया नहीं जाता।", en: "A donation is given voluntarily and is normally not refunded." },
          { hi: "अपने-आप पूरी राशि लौटती है: एक ही टोकरी का दोबारा भुगतान, ऐसा भुगतान जो किसी टोकरी से मेल न खाए, या विदेशी कार्ड/स्रोत से आया भुगतान (ऐसे भुगतान की रसीद नहीं बनती)।", en: "Refunded in full automatically: a second payment for the same basket, a payment that matches no basket, or a payment from a foreign card or source (no receipt is issued for it)." },
          { hi: "गलत राशि या गलती से दिए दान के लिए जल्द से जल्द शिकायत अधिकारी ({gEmail}) को लिखें। ट्रस्ट कारण देखकर निर्णय लेता है; लौटाने पर राशि उसी माध्यम में जाती है और रसीद रद्द (विपरीत प्रविष्टि) हो जाती है।", en: "For a wrong amount or a donation made by mistake, write to the Grievance Officer ({gEmail}) as soon as possible. The trust decides case by case; a refund goes back to the method you paid with, and the receipt is cancelled (a reversing entry)." },
        ],
      },
      {
        heading: { hi: "प्रसाद", en: "Prasad" },
        list: [
          { hi: "प्रसाद खाद्य वस्तु है, इसलिए लौटाया (रिटर्न) नहीं जाता।", en: "Prasad is food, so it cannot be returned." },
          { hi: "टूटा, खराब या गलत प्रसाद मिला: मिलने के 48 घंटे के भीतर फ़ोटो के साथ शिकायत अधिकारी ({gEmail}) या मंदिर कार्यालय को ऑर्डर कोड बताते हुए लिखें। जाँच के बाद मंदिर नया प्रसाद भेजेगा या उस वस्तु की पूरी राशि लौटाएगा।", en: "Damaged, spoiled or wrong prasad: within 48 hours of receiving it, write to the Grievance Officer ({gEmail}) or the temple office with photos and the order code. After checking, the temple will send a replacement or refund that item in full." },
          { hi: "भेजे जाने से पहले (या काउंटर से लेने से पहले) मंदिर कार्यालय ऑर्डर रद्द कर सकता है; तब पूरी राशि लौटती है। भेजे जाने के बाद रद्द नहीं होता।", en: "Before dispatch (or before collection at the counter) the temple office can cancel an order; the full amount is then refunded. Once dispatched, it cannot be cancelled." },
          { hi: "भुगतान के बीच प्रसाद समाप्त हो गया तो उसकी पूरी राशि अपने-आप लौटती है; यदि कोई डिलीवरी बाकी न रहे तो डिलीवरी शुल्क भी।", en: "If a prasad sells out while you pay, its full amount is refunded automatically, and the delivery fee too if nothing is left to deliver." },
          { hi: "प्रसाद दान नहीं है।", en: "Prasad is not a donation." },
        ],
      },
      { heading: { hi: "शिपिंग", en: "Shipping" }, paras: [{ hi: "प्रसाद की डिलीवरी, समय और शुल्क: शिपिंग नीति में।", en: "Prasad delivery, timing and fees: see the Shipping Policy." }] },
    ],
  },
  {
    slug: "shipping",
    title: { hi: "शिपिंग नीति", en: "Shipping Policy" },
    summary: { hi: "प्रसाद कहाँ, कितने दिन में और किस शुल्क पर पहुँचता है, और काउंटर से कैसे लें।", en: "Where prasad is delivered, how long it takes, what it costs, and how to collect it at the counter." },
    version: "1.0",
    updated: "2026-12-20",
    sections: [
      { heading: { hi: "वर्तमान स्थिति", en: "Today" }, untilPayments: true, paras: [{ hi: "अभी प्रसाद ऑनलाइन नहीं बिकता और कोई वस्तु डाक से नहीं भेजी जाती।", en: "Prasad is not sold online yet and nothing is shipped." }] },
      {
        heading: { hi: "डिलीवरी कहाँ", en: "Where we deliver" },
        list: [
          { hi: "केवल भारत में, और केवल उन पिनकोड पर जिन्हें मंदिर कार्यालय ने चुना है। प्रसाद के पेज पर अपना पिनकोड डालकर देखें; वहीं अनुमानित दिन दिखते हैं।", en: "Within India only, and only to the pincodes the temple office has chosen. Enter your pincode on the prasad's page to check; the estimated days are shown there." },
          { hi: "जो पिनकोड सूची में नहीं, वहाँ ऑर्डर नहीं लिया जाता; ऐसे में काउंटर से लेना चुन सकते हैं।", en: "Orders to a pincode not on the list are not accepted; you can choose counter pickup instead." },
        ],
      },
      {
        heading: { hi: "समय और ट्रैकिंग", en: "Time and tracking" },
        list: [
          { hi: "दिखाए गए दिन अनुमान हैं, गारंटी नहीं; पर्व, मेले या मौसम में देर हो सकती है।", en: "The days shown are an estimate, not a guarantee; festivals, the mela or weather can cause delays." },
          { hi: "भेजते समय आपको कूरियर का नाम और ट्रैकिंग संख्या ईमेल/WhatsApp पर और \"मेरे प्रसाद ऑर्डर\" (/khata/prasad) में मिलती है।", en: "When it is sent, you get the courier's name and tracking number by email/WhatsApp and in \"My prasad orders\" (/en/khata/prasad)." },
        ],
      },
      { heading: { hi: "शुल्क", en: "Fees" }, paras: [{ hi: "डिलीवरी शुल्क मंदिर कार्यालय तय करता है और चेकआउट पर अलग पंक्ति में दिखता है; हर अलग पते के लिए एक शुल्क। एक तय राशि से ऊपर डिलीवरी निःशुल्क हो सकती है; वह भी चेकआउट पर दिखता है।", en: "The delivery fee is set by the temple office and shown as its own line at checkout; one fee per separate address. Delivery may be free above a set amount; that too is shown at checkout." }] },
      {
        heading: { hi: "मंदिर के काउंटर से लेना", en: "Collecting at the temple counter" },
        list: [
          { hi: "\"मेरे प्रसाद ऑर्डर\" में तैयार होने का संदेश आने के बाद, वहाँ दिखा QR (या ऑर्डर कोड) काउंटर पर दिखाएँ। काउंटर का स्थान प्रसाद के पेज पर लिखा है।", en: "After the ready message, show the QR (or the order code) from \"My prasad orders\" at the counter. Where the counter is, is written on the prasad's page." },
          { hi: "QR किसी और को देकर आप उन्हें प्रसाद लेने भेज सकते हैं; QR निजी रखें।", en: "You can send someone else to collect by giving them the QR; keep the QR private otherwise." },
        ],
      },
      { heading: { hi: "उपहार", en: "Gifts" }, paras: [{ hi: "किसी और के नाम और पते पर संदेश के साथ प्रसाद भेज सकते हैं। बिल आपके नाम पर बनता है और आपको भेजा जाता है। संदेश पहुँचने के बाद मिटा दिया जाता है।", en: "You can send prasad to someone else's name and address with a message. The bill is in your name and sent to you. The message is erased after delivery." }] },
      { heading: { hi: "खाद्य सुरक्षा", en: "Food safety" }, paras: [{ hi: "प्रसाद {trust} द्वारा FSSAI लाइसेंस/पंजीकरण {fssai} के अंतर्गत बनाया और भेजा जाता है। मिलने पर उपयोग की अवधि के भीतर ग्रहण करें। टूटा या खराब प्रसाद: रिफ़ंड व रद्दीकरण नीति देखें।", en: "Prasad is prepared and sent by {trust} under FSSAI licence/registration {fssai}. Consume it within its shelf life. Damaged or spoiled prasad: see the Refund & Cancellation Policy." }] },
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
