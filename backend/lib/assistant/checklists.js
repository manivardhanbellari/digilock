// Thin adapter over the shared life-event checklists (lib/personalization/checklists.js),
// plus the words that tell the local engine which situation someone means.
import { CHECKLISTS, checklistFor as findChecklist, getChecklist, matchChecklist } from "../personalization/checklists.js";

export const SITUATIONS = CHECKLISTS.map((list) => list.slug);

// English, Hindi and Telugu phrases for each situation, checked in order
const SITUATION_WORDS = [
  ["death_in_family", /passed away|\bdied\b|death of|demise|lost my (father|mother|husband|wife|dad|mom|mum|parent)|मृत्यु|देहांत|निधन|गुज़र गए|మరణ|చనిపోయ/i],
  ["newborn", /new ?born|baby|(son|daughter|child) (was|is) born|gave birth|birth of (my|our)|बच्चा|बच्ची|शिशु|जन्म हुआ|పాప|బాబు|బిడ్డ|శిశువు/i],
  ["home_loan", /home loan|housing loan|mortgage|होम लोन|गृह ऋण|హోమ్ లోన్|గృహ రుణ/i],
  ["marriage", /marriage|married|wedding|शादी|विवाह|పెళ్లి|వివాహ/i],
  ["vehicle_purchase", /(buy|buying|bought|purchas\w*|new) (a |my )?(new )?(car|bike|scooter|vehicle|two.?wheeler)|vehicle purchase|गाड़ी खरीद|वाहन|కారు కొన|వాహన/i],
  ["job_change", /job change|chang\w* (my )?jobs?|new job|switch\w* jobs?|joining a new|नौकरी बदल|नई नौकरी|ఉద్యోగం మార|కొత్త ఉద్యోగ/i],
  ["retirement", /retir\w*|pension|सेवानिवृत्त|रिटायर|పదవీ విరమణ|రిటైర్/i],
  ["passport", /(apply\w*|application|appointment|book\w*|get(ting)?|new|fresh|renew\w*|need|require\w*|missing)\b.{0,40}passport|passport.{0,30}(application|appointment|apply|seva|tatkal)|पासपोर्ट (बनवा|के लिए)|పాస్‌పోర్ట్ (కోసం|దరఖాస్తు)/i],
  ["driving_licence", /(apply\w*|get(ting)?|need|new).{0,20}(driving )?licen[cs]e|ड्राइविंग लाइसेंस बनवा/i],
  ["property_purchase", /(buy|buying|purchas\w*).{0,20}(property|flat|house|plot|land|apartment)|प्रॉपर्टी|ज़मीन|ఇల్లు కొన|స్థలం/i],
  ["education_abroad", /study(ing)? abroad|foreign universit|विदेश में पढ़|విదేశాల్లో చదువ/i],
  ["college_admission", /college admission|university admission|admission (to|in) (a )?college|कॉलेज|కాలేజీ/i],
  ["school_admission", /school admission|admission (to|in) (a )?school|स्कूल|స్కూల్/i],
].filter(([slug]) => SITUATIONS.includes(slug));

export function detectSituation(text) {
  return SITUATION_WORDS.find(([, pattern]) => pattern.test(text))?.[0] || null;
}

// The checklist with each item marked against the given documents
export function checklistFor(situation, documents) {
  const list = getChecklist(situation) || findChecklist(situation);
  return list ? matchChecklist(list, documents) : null;
}
