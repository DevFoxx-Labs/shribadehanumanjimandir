/**
 * Event sign-ups (Plan I batch 2, PRD UTSAV-13): page copy only. Every fact about an event
 * (title, time, place, seats) is entered by staff in /admin/karyakram; nothing here invents one.
 */
import type { Localized } from "@/lib/i18n";

const L = (hi: string, en: string): Localized<string> => ({ hi, en });

export const karyakramText = {
  meta: {
    title: L("सेवा व आयोजन पंजीकरण", "Volunteer & Event Sign-ups"),
    description: L(
      "मंदिर के आयोजनों में सेवा या सहभागिता के लिए निःशुल्क पंजीकरण: भंडारा सेवा, अखंड पाठ और अन्य कार्यक्रम।",
      "Free sign-ups to serve at or take part in temple programmes: bhandara seva, akhand path and more.",
    ),
  },
  lead: L(
    "निःशुल्क पंजीकरण। स्थान सीमित हैं; भर जाने पर आप प्रतीक्षा सूची में जुड़ सकते हैं और स्थान खाली होते ही अपने-आप पक्का होकर संदेश पाएँगे।",
    "Free sign-ups. Places are limited; when full you can join the waitlist, and you are confirmed automatically, with a message, as soon as a place frees up.",
  ),
  none: L("अभी कोई पंजीकरण खुला नहीं है। नए आयोजन यहाँ दिखेंगे।", "No sign-ups are open right now. New programmes will appear here."),
  kind: { volunteer: L("सेवा (स्वयंसेवक)", "Volunteer seva"), participant: L("सहभागिता", "Participation") },
  when: L("कब", "When"),
  where: L("कहाँ", "Where"),
  closes: L("पंजीकरण बंद", "Sign-ups close"),
  places: L("स्थान", "Places"),
  view: L("विवरण व पंजीकरण", "Details & sign up"),
  free: L("निःशुल्क", "Free"),
  utsavLink: L("उत्सव के बारे में", "About the festival"),
  signUp: {
    title: L("पंजीकरण", "Sign up"),
    signInLead: L("पंजीकरण के लिए मोबाइल नंबर से साइन इन करें। आपका नंबर केवल इस आयोजन की सूचना के लिए उपयोग होगा।", "Sign in with your mobile number to sign up. Your number is used only for messages about this programme."),
    name: L("आपका नाम (जो सूची में दिखेगा)", "Your name (as it should appear on the list)"),
    submit: L("पंजीकरण करें", "Sign me up"),
    submitWaitlist: L("प्रतीक्षा सूची में जुड़ें", "Join the waitlist"),
    seatsLeft: L("{n} स्थान बाकी", "{n} places left"),
    full: L("सभी स्थान भर गए", "All places are taken"),
    waitlistLeft: L("प्रतीक्षा सूची में {n} स्थान बाकी", "{n} waitlist places left"),
    noWaitlist: L("स्थान और प्रतीक्षा सूची दोनों भर गए हैं।", "Places and the waitlist are both full."),
    closed: L("इस आयोजन का पंजीकरण बंद हो चुका है।", "Sign-ups for this programme have closed."),
    confirmed: L("आपका स्थान पक्का है। जय श्री राम!", "Your place is confirmed. Jai Shri Ram!"),
    waitlisted: L("आप प्रतीक्षा सूची में हैं। स्थान खाली होते ही आप अपने-आप पक्के होंगे और संदेश मिलेगा।", "You are on the waitlist. If a place frees up you will be confirmed automatically and told."),
    already: L("आप पहले से पंजीकृत हैं।", "You have already signed up."),
    mine: L("मेरे पंजीकरण देखें", "See my sign-ups"),
    note: L("पंजीकरण निःशुल्क है; इसके लिए कोई भुगतान नहीं माँगा जाता। आयोजन से पहले आप अपना पंजीकरण रद्द कर सकते हैं।", "Signing up is free; no payment is ever asked for it. You can cancel your sign-up before the programme starts."),
  },
  account: {
    title: L("मेरे पंजीकरण", "My sign-ups"),
    description: L("सेवा व आयोजनों के आपके पंजीकरण, प्रतीक्षा सूची में आपका क्रम, और रद्द करने का विकल्प।", "Your sign-ups for seva and programmes, your place on the waitlist, and cancelling."),
    none: L("अभी कोई पंजीकरण नहीं।", "No sign-ups yet."),
    browse: L("खुले पंजीकरण देखें", "See open sign-ups"),
    status: {
      confirmed: L("पक्का", "Confirmed"),
      waitlisted: L("प्रतीक्षा सूची: क्रम {n}", "Waitlist: number {n}"),
      cancelled: L("आपने रद्द किया", "You cancelled"),
      event_cancelled: L("मंदिर ने आयोजन रद्द किया", "Cancelled by the temple"),
    },
    reason: L("कारण", "Reason"),
    cancel: L("पंजीकरण रद्द करें", "Cancel my sign-up"),
    cancelTitle: L("पंजीकरण रद्द करें?", "Cancel this sign-up?"),
    cancelBody: L("आपका स्थान प्रतीक्षा सूची के अगले व्यक्ति को मिल जाएगा। फिर से पंजीकरण करने पर आप सूची में अंत में जुड़ेंगे।", "Your place goes to the next person on the waitlist. If you sign up again you join at the end."),
    keep: L("रहने दें", "Keep it"),
    cancelled: L("पंजीकरण रद्द हुआ।", "Sign-up cancelled."),
  },
  errors: {
    signin: L("कृपया फिर से साइन इन करें।", "Please sign in again."),
    throttled: L("बहुत सारे प्रयास। कुछ देर बाद फिर करें।", "Too many tries. Please wait a little."),
    name: L("कृपया केवल अक्षरों में नाम लिखें (60 तक)।", "Please write a name in letters (up to 60)."),
    full: L("स्थान और प्रतीक्षा सूची भर गई।", "Places and the waitlist are full."),
    closed: L("पंजीकरण बंद हो चुका है।", "Sign-ups have closed."),
    limit: L("एक समय में अधिकतम 20 पंजीकरण।", "At most 20 active sign-ups at a time."),
    gone: L("यह पंजीकरण अब बदला नहीं जा सकता।", "This sign-up can no longer be changed."),
    generic: L("कुछ गलत हुआ। कृपया फिर प्रयास करें।", "Something went wrong. Please try again."),
  },
};
