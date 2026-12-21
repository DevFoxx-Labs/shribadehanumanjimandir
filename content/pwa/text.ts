/** Plan I (PWA): "save for offline", install, the offline page, and the sankalp link on path pages. */
export const offlineText = {
  card: {
    title: { hi: "बिना इंटरनेट के पाठ", en: "Read without internet" },
    lead: {
      hi: "चालीसा, आरती और पाठ इस फ़ोन में सहेजें, ताकि मंदिर परिसर या यात्रा में नेटवर्क न हो तब भी पढ़ सकें।",
      en: "Keep the Chalisa, aarti and other texts on this phone, to read them at the temple or on the way when there is no network.",
    },
    save: { hi: "बिना इंटरनेट के लिए सहेजें", en: "Save for offline" },
    saving: { hi: "सहेजा जा रहा है…", en: "Saving…" },
    saved: { hi: "पाठ इस फ़ोन में सहेजे गए हैं। नेटवर्क न होने पर भी खुलेंगे।", en: "The texts are saved on this phone. They open even without a network." },
    partial: { hi: "कुछ पाठ सहेजे नहीं जा सके। नेटवर्क मिलने पर फिर दबाएँ।", en: "Some texts could not be saved. Press again when you have a network." },
    remove: { hi: "सहेजे पाठ हटाएँ", en: "Remove saved texts" },
    removed: { hi: "सहेजे पाठ हटा दिए गए।", en: "Saved texts removed." },
    unsupported: { hi: "यह ब्राउज़र पाठ सहेजने की सुविधा नहीं देता।", en: "This browser can't keep texts for offline reading." },
    failed: { hi: "सहेजा नहीं जा सका। कृपया फिर प्रयास करें।", en: "Couldn't save. Please try again." },
    privacy: {
      hi: "केवल सार्वजनिक पाठ और पेज की फ़ाइलें इस फ़ोन में रहती हैं; आपकी कोई जानकारी नहीं। हटाने पर सब मिट जाता है।",
      en: "Only the public texts and page files stay on this phone, nothing about you. Removing deletes all of it.",
    },
  },
  install: {
    button: { hi: "होम स्क्रीन पर जोड़ें", en: "Add to home screen" },
    ios: {
      hi: "iPhone पर: Safari में शेयर बटन दबाएँ, फिर “Add to Home Screen” चुनें।",
      en: "On iPhone: tap the Share button in Safari, then choose “Add to Home Screen”.",
    },
  },
  sankalp: {
    title: { hi: "संकल्प खाते में रखें", en: "Keep a sankalp in your account" },
    lead: {
      hi: "11, 21 या 108 पाठ का संकल्प लें; गिनती हर फ़ोन पर आपके खाते में रहेगी।",
      en: "Take a sankalp of 11, 21 or 108 readings; the count stays in your account on every phone.",
    },
    link: { hi: "मेरा पाठ संकल्प", en: "My path sankalp" },
  },
  page: {
    title: { hi: "इंटरनेट नहीं है", en: "You are offline" },
    lead: {
      hi: "यह पेज अभी इंटरनेट के बिना नहीं खुल सकता। सहेजे गए पाठ नीचे से खोलें।",
      en: "This page can't open without the internet right now. Open your saved texts below.",
    },
    texts: { hi: "सहेजे पाठ", en: "Saved texts" },
    money: {
      hi: "दान, पूजा बुकिंग, प्रसाद और खाता इंटरनेट के बिना नहीं चलते; ऑफ़लाइन कोई भुगतान नहीं होता।",
      en: "Donations, puja booking, prasad and your account need the internet; no payment happens offline.",
    },
  },
} as const;
