/**
 * Donation copy (Plan F, PRD DAAN-10…13, DESIGN §4.3), Hindi + English. The amount chips are
 * the PRD's (DAAN-10); none is pre-selected. Purposes come from staff (database), never here.
 * 80G lines render only when the trust has 80G on (lib/site.ts has80G); puja fees and prasad
 * never get them.
 */
export const DAAN_AMOUNTS = [101, 251, 501, 1100, 2100, 5100] as const;

const L = (hi: string, en: string) => ({ hi, en });

export const daanText = {
  meta: {
    title: L("दान करें", "Donate"),
    description: L("मंदिर की सेवा में ऑनलाइन दान करें: उद्देश्य चुनें, राशि चुनें और तुरंत रसीद पाएँ।", "Donate online to the temple's seva: choose a purpose and an amount, and get a receipt at once."),
  },
  hero: {
    title: L("सेवा में सहयोग करें", "Support the temple's seva"),
    lead: L("उद्देश्य और राशि चुनें। भुगतान के तुरंत बाद रसीद मिलती है।", "Choose a purpose and an amount. Your receipt comes right after you pay."),
  },
  purpose: L("दान का उद्देश्य", "Purpose of the donation"),
  where: L("आपका दान कहाँ जाता है", "Where your donation goes"),
  none: L("अभी कोई उद्देश्य खुला नहीं है। कृपया बाद में देखें।", "No purpose is open for donations right now. Please check back later."),
  amount: L("राशि चुनें", "Choose an amount"),
  other: L("अन्य राशि", "Other amount"),
  otherLabel: L("राशि (₹)", "Amount (₹)"),
  limits: L("₹{min} से ₹{max} तक", "From ₹{min} to ₹{max}"),
  you: L("आपकी जानकारी", "Your details"),
  name: L("नाम (रसीद पर छपेगा)", "Name (printed on the receipt)"),
  anonymous: L("गुप्त दान (रसीद पर नाम नहीं)", "Anonymous (no name on the receipt)"),
  dedicate: L("किसी के नाम से दान करें", "Donate in someone's name"),
  dedication: L("किसके नाम से", "In the name of"),
  dedicationPh: L("जैसे: स्व. श्री … की स्मृति में", "e.g. in memory of Late Shri …"),
  want80G: L("80G रसीद चाहिए", "I want an 80G receipt"),
  pan: L("आपका PAN", "Your PAN"),
  panHint: L("80G रसीद के लिए आवश्यक। पता भुगतान के चरण में पूछा जाएगा।", "Needed for an 80G receipt. Your address is asked at the payment step."),
  no80GAnon: L("गुप्त दान पर 80G रसीद नहीं बनती।", "An anonymous donation can't get an 80G receipt."),
  declaration: L(
    "मैं घोषणा करता/करती हूँ कि मैं भारत का नागरिक हूँ और यह दान मेरे अपने धन से, भारतीय स्रोत से है।",
    "I declare that I am a citizen of India and that this donation is from my own funds, from an Indian source.",
  ),
  notice: L(
    "आपका नाम, PAN (यदि दिया) और पता केवल रसीद, लेखा और कानूनी रिकॉर्ड के लिए रखे जाते हैं। विवरण: {privacy}।",
    "Your name, PAN (if given) and address are kept only for the receipt, accounts and legal records. Details: {privacy}.",
  ),
  privacy: L("गोपनीयता नीति", "Privacy Notice"),
  pay: L("{amount} दान करें", "Donate {amount}"),
  payEmpty: L("दान करें", "Donate"),
  addToBasket: L("टोकरी में जोड़ें", "Add to basket"),
  added: L("टोकरी में जोड़ दिया गया।", "Added to the basket."),
  viewBasket: L("टोकरी देखें", "View basket"),
  trust: {
    receivedBy: L("दान प्राप्तकर्ता", "Received by"),
    reg: L("पंजीकरण सं.", "Registration no."),
    eightyG: L("इस ट्रस्ट को आयकर अधिनियम की धारा 80G का पंजीकरण प्राप्त है; 80G रसीद चुनने पर ही बनती है।", "This trust is registered under section 80G of the Income-tax Act; an 80G receipt is issued only when you ask for one."),
    noForeign: L("विदेशी योगदान स्वीकार नहीं किया जाता: केवल भारतीय स्रोत से, भारतीय रुपये में।", "Foreign contributions are not accepted: Indian sources only, in Indian rupees."),
    noReturn: L("दान के बदले कोई वस्तु या सेवा नहीं दी जाती। पूजा शुल्क और प्रसाद दान नहीं हैं।", "Nothing is given in return for a donation. Puja fees and prasad are not donations."),
  },
  errors: {
    purpose: L("उद्देश्य चुनें", "Choose a purpose"),
    amount: L("राशि चुनें या लिखें", "Choose or enter an amount"),
    range: L("राशि ₹{min} से ₹{max} के बीच हो", "The amount must be between ₹{min} and ₹{max}"),
    name: L("नाम लिखें (केवल अक्षर)", "Enter your name (letters only)"),
    dedication: L("नाम केवल अक्षरों में लिखें", "Use letters only"),
    pan: L("PAN सही लिखें (जैसे ABCDE1234F)", "Enter a valid PAN (like ABCDE1234F)"),
    declaration: L("आगे बढ़ने के लिए घोषणा स्वीकार करें", "Please accept the declaration to continue"),
    unavailable: L("यह दान अभी नहीं हो सकता। पृष्ठ फिर से खोलें।", "This donation can't be made right now. Please reload the page."),
    throttled: L("बहुत अधिक प्रयास। कुछ देर बाद फिर कोशिश करें।", "Too many tries. Please try again in a while."),
  },
  account: {
    title: L("मेरी दान रसीदें", "My donation receipts"),
    description: L("आपके सभी दान और उनकी रसीदें।", "All your donations and their receipts."),
    empty: L("अभी कोई दान नहीं।", "No donations yet."),
    signIn: L("अपनी रसीदें देखने के लिए मोबाइल से साइन इन करें:", "Sign in with your mobile to see your receipts:"),
    download: L("रसीद (PDF)", "Receipt (PDF)"),
    cancelled: L("रद्द", "Cancelled"),
    eightyG: L("80G", "80G"),
    anonymous: L("गुप्त दान", "Anonymous"),
    tenbe: {
      title: L("फ़ॉर्म 10BE (80G प्रमाणपत्र)", "Form 10BE (80G certificate)"),
      lead: L(
        "Form 10BE आयकर पोर्टल पर बनता है, जब ट्रस्ट वर्ष के 80G दानों का Form 10BD दाखिल कर देता है। तैयार होते ही यह यहाँ दिखेगा और आपको संदेश मिलेगा।",
        "Form 10BE is generated on the income-tax portal once the trust has filed Form 10BD for the year's 80G gifts. It appears here, and you are told, as soon as it is ready.",
      ),
      year: L("वित्त वर्ष", "Financial year"),
      ready: L("तैयार", "Ready"),
      pending: L("अभी तैयार नहीं", "Not ready yet"),
      download: L("10BE (PDF)", "10BE (PDF)"),
    },
  },
  safal: L("दान रसीद", "Donation receipt"),
  receiptGone: L("यह रसीद-लिंक अब मान्य नहीं है। अपने खाते से नई रसीद डाउनलोड करें।", "This receipt link is no longer valid. Download a fresh one from your account."),
} as const;
