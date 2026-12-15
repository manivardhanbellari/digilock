// Turns a spoken or typed command in English, Hindi or Telugu into an action
const rules = [
  [/(elder|simple) mode|बुज़ुर्ग|बुजुर्ग|एल्डर|పెద్దల|ఎల్డర్/i, (text) => ({ elder: !/\boff\b|disable|बंद|ఆఫ్|ఆపు/i.test(text), say: "elder" })],
  [/who (has )?(accessed|opened|seen|viewed)|history|किसने|इतिहास|ఎవరు|చరిత్ర/i, () => ({ to: "/history", say: "history" })],
  [/add .*document|upload|नया दस्तावेज़|दस्तावेज़ जोड़|పత్రం జోడించ|పత్రాన్ని జోడించ/i, () => ({ to: "/documents/add", say: "add" })],
  [/life event|जीवन घटना|జీవిత సంఘటన/i, () => ({ to: "/life-events/add", say: "open" })],
  [/emergency|आपात|అత్యవసర/i, () => ({ to: "/emergency", say: "open" })],
  [/checklist|missing|चेकलिस्ट|చెక్‌లిస్ట్|చెక్ లిస్ట్/i, () => ({ to: "/checklists", say: "open" })],
];
const general = [
  [/reminder|रिमाइंडर|याद|రిమైండర్|గుర్తు/i, () => ({ to: "/reminders", say: "reminders" })],
  [/family|परिवार|కుటుంబ/i, () => ({ to: "/family", say: "open" })],
  [/request|consent|अनुरोध|सहमति|అభ్యర్థన|సమ్మతి/i, () => ({ to: "/consents", say: "open" })],
  [/setting|सेटिंग|సెట్టింగ్/i, () => ({ to: "/settings", say: "open" })],
  [/document|दस्तावेज़|పత్రా/i, () => ({ to: "/documents", say: "open" })],
];
const expiring = /expir|समाप्त|एक्सपायर|గడువు/i;
const share = /\bshare\b|\bsend\b|साझा|शेयर|పంచ|షేర్/i;

// Names people say for documents that are usually saved with English titles
const aliases = [
  [/आधार|ఆధార్/, "aadhaar"], [/पैन|పాన్/, "pan"], [/पासपोर्ट|పాస్‌పోర్ట్|పాస్ పోర్ట్|పాస్పోర్ట్/, "passport"], [/लाइसेंस|లైసెన్స్/, "licence license"],
  [/जन्म|జనన|పుట్టిన/, "birth"], [/डिग्री|డిగ్రీ/, "degree"], [/बीमा|బీమా|ఇన్సూరెన్స్/, "insurance"],
];
const ignored = new Set(["card", "my", "the", "document", "certificate", "show", "open", "share", "record"]);
const words = (text) => text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];

function findDocument(text, documents) {
  const spoken = new Set([...words(text), ...aliases.filter(([pattern]) => pattern.test(text)).flatMap(([, names]) => names.split(" "))]);
  const score = (doc) => words(doc.title).filter((word) => !ignored.has(word) && spoken.has(word)).length;
  const best = documents.map((doc) => [doc, score(doc)]).sort((a, b) => b[1] - a[1])[0];
  return best?.[1] > 0 ? best[0] : null;
}

export function parseCommand(text, documents) {
  const run = (list) => list.find(([pattern]) => pattern.test(text))?.[1](text);
  const direct = run(rules);
  if (direct) return direct;
  const document = findDocument(text, documents);
  if (share.test(text)) return document ? { to: `/share/${document.id}`, say: "share", title: document.title } : { to: "/documents", say: "chooseShare" };
  if (document) return { to: `/documents/${document.id}`, say: "document", title: document.title };
  if (expiring.test(text)) {
    const soon = documents.filter((doc) => doc.status.startsWith("Expires"));
    return { to: "/documents?expiry=soon", say: "expiring", count: soon.length };
  }
  return run(general) || { say: "unknown" };
}

const replies = {
  en: { elder: "Elder mode changed.", history: "Here is who opened your documents.", add: "Add your document here.", open: "Opening it now.", reminders: "Here are your reminders.", share: "Choose what to share from {title}.", chooseShare: "Choose a document to share.", document: "Opening {title}.", expiring: "{count} documents expire within 60 days.", unknown: "Sorry, I didn't understand. Try: show my passport." },
  hi: { elder: "एल्डर मोड बदल दिया गया.", history: "आपके दस्तावेज़ किसने खोले, यह यहाँ है.", add: "यहाँ अपना दस्तावेज़ जोड़ें.", open: "खोल रहे हैं.", reminders: "ये आपके रिमाइंडर हैं.", share: "{title} से क्या साझा करना है, चुनें.", chooseShare: "साझा करने के लिए दस्तावेज़ चुनें.", document: "{title} खोल रहे हैं.", expiring: "{count} दस्तावेज़ 60 दिनों में समाप्त होंगे.", unknown: "माफ़ कीजिए, समझ नहीं आया. कहें: मेरा पासपोर्ट दिखाओ." },
  te: { elder: "ఎల్డర్ మోడ్ మార్చబడింది.", history: "మీ పత్రాలను ఎవరు తెరిచారో ఇక్కడ ఉంది.", add: "మీ పత్రాన్ని ఇక్కడ జోడించండి.", open: "తెరుస్తున్నాను.", reminders: "ఇవి మీ రిమైండర్లు.", share: "{title} నుండి ఏమి పంచుకోవాలో ఎంచుకోండి.", chooseShare: "పంచుకోవడానికి పత్రాన్ని ఎంచుకోండి.", document: "{title} తెరుస్తున్నాను.", expiring: "{count} పత్రాల గడువు 60 రోజుల్లో ముగుస్తుంది.", unknown: "క్షమించండి, అర్థం కాలేదు. ఇలా అడగండి: నా పాస్‌పోర్ట్ చూపించు." },
};
export const replyText = (result, language) => (replies[language] || replies.en)[result.say].replace(/\{(\w+)\}/g, (_, key) => result[key]);
