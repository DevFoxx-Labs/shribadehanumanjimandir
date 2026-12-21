/**
 * Copy for the basket (/tokri), checkout, success page and consent settings (Plan D7,
 * DESIGN §4.5). Bilingual; no prices, times or contact facts here (those come from the server
 * and lib/site.ts).
 */
type L = { hi: string; en: string };

export const kindLabel: Record<"seva" | "prasad" | "daan", L> = {
  seva: { hi: "पूजा", en: "Puja" },
  prasad: { hi: "प्रसाद", en: "Prasad" },
  daan: { hi: "दान", en: "Donation" },
};

export const documentLabel: Record<"seva" | "prasad" | "daan", L> = {
  seva: { hi: "पूजा पुष्टि", en: "puja confirmation" },
  prasad: { hi: "प्रसाद बिल", en: "prasad bill" },
  daan: { hi: "दान रसीद", en: "donation receipt" },
};

export const basketText = {
  title: { hi: "सेवा टोकरी", en: "Seva basket" },
  description: { hi: "आपकी चुनी हुई पूजा, प्रसाद और दान: एक ही भुगतान में।", en: "Your chosen puja, prasad and donations, in one payment." },
  empty: { hi: "टोकरी खाली है।", en: "Your basket is empty." },
  emptyHint: { hi: "पूजा, प्रसाद या दान चुनकर यहाँ जोड़ें।", en: "Choose a puja, prasad or donation to add it here." },
  remove: { hi: "हटाएँ", en: "Remove" },
  qty: { hi: "संख्या", en: "Quantity" },
  less: { hi: "एक कम", en: "One less" },
  more: { hi: "एक और", en: "One more" },
  total: { hi: "कुल", en: "Total" },
  pricing: { hi: "मूल्य जाँचा जा रहा है…", en: "Checking prices…" },
  unavailable: { hi: "यह अब उपलब्ध नहीं है; कृपया हटाएँ।", en: "This is no longer available; please remove it." },
  youGet: { hi: "आपको मिलेंगे:", en: "You will receive:" },
  checkout: { hi: "आगे बढ़ें", en: "Continue to checkout" },
  expiredNote: { hi: "टोकरी 24 घंटे तक इसी उपकरण पर रहती है।", en: "The basket stays on this device for 24 hours." },
  chip: { hi: "टोकरी", en: "Basket" },
};

export const checkoutText = {
  title: { hi: "भुगतान", en: "Checkout" },
  description: { hi: "मोबाइल से पुष्टि करें और सुरक्षित भुगतान करें।", en: "Confirm your mobile number and pay securely." },
  phoneLabel: { hi: "मोबाइल नंबर", en: "Mobile number" },
  phoneHint: { hi: "10 अंकों का भारतीय मोबाइल नंबर; इस पर एक कोड SMS से आएगा।", en: "A 10-digit Indian mobile number; we will send a code to it by SMS." },
  sendCode: { hi: "कोड भेजें", en: "Send code" },
  agreeNotice: { hi: "आगे बढ़कर आप {terms} और {privacy} से सहमत होते हैं।", en: "By continuing you agree to the {terms} and the {privacy}." },
  terms: { hi: "उपयोग की शर्तों", en: "Terms" },
  privacy: { hi: "गोपनीयता सूचना", en: "Privacy Notice" },
  codeLabel: { hi: "6 अंकों का कोड", en: "6-digit code" },
  codeSentTo: { hi: "कोड भेजा गया:", en: "Code sent to" },
  verify: { hi: "पुष्टि करें", en: "Verify" },
  resend: { hi: "कोड फिर भेजें", en: "Resend code" },
  resendIn: { hi: "फिर भेजें ({s} सेकंड में)", en: "Resend in {s} s" },
  changePhone: { hi: "नंबर बदलें", en: "Change number" },
  signedInAs: { hi: "मोबाइल:", en: "Mobile:" },
  signOut: { hi: "साइन आउट", en: "Sign out" },
  emailLabel: { hi: "ईमेल (वैकल्पिक, रसीद के लिए)", en: "Email (optional, for receipts)" },
  addressTitle: { hi: "पता", en: "Address" },
  addressWhy: { hi: "डिलीवरी या 80G रसीद के लिए ही माँगा जाता है।", en: "Asked only for a delivery or an 80G receipt." },
  addr: {
    name: { hi: "नाम", en: "Name" },
    line1: { hi: "मकान, गली", en: "House, street" },
    line2: { hi: "क्षेत्र (वैकल्पिक)", en: "Area (optional)" },
    city: { hi: "शहर", en: "City" },
    state: { hi: "राज्य", en: "State" },
    pincode: { hi: "पिन कोड", en: "PIN code" },
  },
  noticeTitle: { hi: "आपकी जानकारी का उपयोग", en: "How your details are used" },
  notice: {
    hi: "आपका मोबाइल, ईमेल और (ज़रूरत हो तो) पता केवल यह भुगतान, पूजा/प्रसाद/रसीद और उनसे जुड़े संदेश पूरे करने के लिए उपयोग होगा। भुगतान Razorpay संसाधित करता है; हम कार्ड या UPI विवरण नहीं देखते। रखने की अवधि, आपके अधिकार और शिकायत अधिकारी: गोपनीयता सूचना में।",
    en: "Your mobile, email and (if needed) address are used only to complete this payment, the puja, prasad or receipt, and messages about them. Razorpay processes the payment; we never see card or UPI details. Retention, your rights and the Grievance Officer: see the Privacy Notice.",
  },
  whatsappOptIn: { hi: "हाँ, मुझे WhatsApp पर आरती और उत्सव की सूचनाएँ भेजें (वैकल्पिक; कभी भी बंद करें)।", en: "Yes, send me aarti and festival updates on WhatsApp (optional; switch off any time)." },
  pay: { hi: "सुरक्षित भुगतान करें", en: "Pay securely" },
  payAmount: { hi: "{amount} का भुगतान करें", en: "Pay {amount}" },
  secure: { hi: "सुरक्षित भुगतान: Razorpay · UPI, कार्ड, नेटबैंकिंग", en: "Secure payment: Razorpay · UPI, cards, netbanking" },
  opening: { hi: "भुगतान खुल रहा है…", en: "Opening payment…" },
  closed: { hi: "भुगतान पूरा नहीं हुआ। आपकी टोकरी सुरक्षित है; फिर से कोशिश करें।", en: "Payment not completed. Your basket is safe; please try again." },
  debited: { hi: "पैसे कटे पर पुष्टि नहीं मिली? वे 24 घंटे में अपने-आप सुधर जाएँगे या लौट आएँगे।", en: "Money debited but no confirmation? It is settled or refunded automatically within 24 hours." },
  backToBasket: { hi: "टोकरी पर लौटें", en: "Back to basket" },
  emptyBasket: { hi: "टोकरी खाली है।", en: "Your basket is empty." },
};

export const safalText = {
  title: { hi: "भुगतान की स्थिति", en: "Payment status" },
  paid: { hi: "भुगतान सफल: धन्यवाद! जय श्री राम।", en: "Payment received. Thank you! Jai Shri Ram." },
  waiting: { hi: "भुगतान की पुष्टि हो रही है… यह पेज अपने-आप अद्यतन होगा।", en: "Confirming your payment… this page updates by itself." },
  waitingLong: { hi: "पुष्टि में देर हो रही है। पैसे कटे हैं तो चिंता न करें: पुष्टि या वापसी अपने-आप होगी।", en: "Confirmation is taking longer. If money was debited, don't worry: it is confirmed or refunded automatically." },
  expired: { hi: "यह भुगतान-सत्र समाप्त हो गया। टोकरी से फिर कोशिश करें।", en: "This checkout has expired. Please try again from the basket." },
  lineStatus: {
    pending: { hi: "प्रतीक्षा में", en: "Pending" },
    confirmed: { hi: "पुष्ट", en: "Confirmed" },
    refund_pending: { hi: "उपलब्ध नहीं रहा: राशि वापस की जा रही है", en: "No longer available: being refunded" },
    refunded: { hi: "राशि वापस की गई", en: "Refunded" },
  } as Record<"pending" | "confirmed" | "refund_pending" | "refunded", L>,
  documentsNext: { hi: "रसीद और पुष्टि आपके ईमेल/WhatsApp पर भेजी जाएँगी।", en: "Receipts and confirmations will be sent to your email / WhatsApp." },
  reference: { hi: "संदर्भ", en: "Reference" },
  consents: { hi: "आपकी सहमतियाँ", en: "Your consents" },
};

export const sahmatiText = {
  title: { hi: "आपकी सहमतियाँ", en: "Your consents" },
  description: { hi: "आपने क्या स्वीकारा, कब और किस सूचना-संस्करण पर; वैकल्पिक सहमति यहीं बदलें।", en: "What you agreed to, when and to which notice version; change optional consent here." },
  optional: { hi: "वैकल्पिक", en: "Optional" },
  whatsapp: { hi: "WhatsApp पर आरती और उत्सव की सूचनाएँ", en: "Aarti and festival updates on WhatsApp" },
  on: { hi: "चालू", en: "On" },
  off: { hi: "बंद", en: "Off" },
  turnOn: { hi: "चालू करें", en: "Turn on" },
  turnOff: { hi: "बंद करें", en: "Turn off" },
  saved: { hi: "सहेजा गया", en: "Saved" },
  history: { hi: "इतिहास", en: "History" },
  required: { hi: "खाता और भुगतान के लिए आवश्यक सहमति खाता बंद करने पर ही समाप्त होती है। खाता बंद करने, अपना डेटा पाने या सुधारने के लिए शिकायत अधिकारी को लिखें।", en: "Consent needed for the account and payments ends only when the account is closed. To close the account, get a copy of your data or correct it, write to the Grievance Officer." },
  purpose: { account: { hi: "खाता", en: "Account" }, checkout: { hi: "भुगतान प्रक्रिया", en: "Checkout processing" }, whatsapp_updates: { hi: "WhatsApp सूचनाएँ", en: "WhatsApp updates" }, aarti_push: { hi: "आरती रिमाइंडर (ब्राउज़र सूचना)", en: "Aarti reminders (browser notification)" }, aarti_email: { hi: "आरती रिमाइंडर (ईमेल)", en: "Aarti reminders (email)" } } as Record<string, L>,
  status: { granted: { hi: "दी", en: "Given" }, denied: { hi: "नहीं दी", en: "Not given" }, withdrawn: { hi: "वापस ली", en: "Withdrawn" } } as Record<string, L>,
  method: {
    signup_notice: { hi: "साइन-इन सूचना", en: "sign-in notice" },
    checkout_notice: { hi: "भुगतान सूचना", en: "checkout notice" },
    checkbox: { hi: "चेकबॉक्स", en: "checkbox" },
    preferences: { hi: "यह पेज", en: "this page" },
  } as Record<string, L>,
  signInFirst: { hi: "अपनी सहमतियाँ देखने के लिए मोबाइल से साइन इन करें।", en: "Sign in with your mobile to see your consents." },
};

export const errorText = {
  invalid_phone: { hi: "कृपया 10 अंकों का सही भारतीय मोबाइल नंबर लिखें।", en: "Please enter a valid 10-digit Indian mobile number." },
  throttled: { hi: "बहुत अधिक प्रयास। कृपया {s} सेकंड बाद फिर कोशिश करें।", en: "Too many attempts. Please try again in {s} seconds." },
  send_failed: { hi: "कोड नहीं भेजा जा सका। थोड़ी देर बाद फिर कोशिश करें।", en: "We couldn't send the code. Please try again shortly." },
  invalid: { hi: "कोड सही नहीं है या समाप्त हो गया।", en: "That code is wrong or has expired." },
  sold_out: { hi: "\"{item}\" अभी-अभी भर गया। कृपया इसे हटाकर फिर कोशिश करें।", en: "\"{item}\" has just sold out. Please remove it and try again." },
  unavailable: { hi: "टोकरी की कोई चीज़ अब उपलब्ध नहीं है।", en: "Something in your basket is no longer available." },
  address: { hi: "कृपया पूरा पता और सही पिन कोड लिखें।", en: "Please enter the full address and a valid PIN code." },
  pincode: { hi: "इस पिन कोड पर अभी प्रसाद की डिलीवरी नहीं होती। प्रसाद को काउंटर से लेना चुनें या दूसरा पता दें।", en: "We don't deliver prasad to this PIN code yet. Choose counter pickup for the prasad, or another address." },
  email: { hi: "ईमेल सही नहीं लगता।", en: "That email doesn't look right." },
  expired: { hi: "समय समाप्त हो गया; कृपया फिर से भुगतान शुरू करें।", en: "This took too long; please start the payment again." },
  signin: { hi: "कृपया पहले मोबाइल से पुष्टि करें।", en: "Please confirm your mobile number first." },
  generic: { hi: "कुछ गड़बड़ हुई। कृपया फिर कोशिश करें।", en: "Something went wrong. Please try again." },
};

export const fill = (text: string, vars: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all));
