// Life-event document checklists for India, matched against a user's vault.
// Pure data plus pure functions, so the assistant can use them too:
//   import { CHECKLISTS, checklistFor, matchChecklist } from "../lib/personalization/checklists.js";
// Lists are typical requirements from bank, portal and government pages. Rules vary by state,
// office and lender, so every list carries VERIFY_NOTE and the UI shows it.
import { daysUntil } from "../dates.js";
import { documentType, isType } from "./catalog.js";

export const VERIFY_NOTE = "Typical list only. Requirements change and differ by state, office and lender, so check with the issuing office or the official website before you apply.";
export const EXPIRING_DAYS = 60;

// doc: something you keep in the vault, matched by type. step: something you do or get at the time.
const doc = (id, label, types, extra = {}) => ({ id, label, kind: "document", types, ...extra });
const step = (id, label, extra = {}) => ({ id, label, kind: "step", ...extra });

const idProof = (note = "Aadhaar, voter ID, PAN, driving licence or passport") =>
  doc("id_proof", "Photo ID proof", ["aadhaar", "voter_id", "pan", "driving_licence", "passport"], { note });
const addressProof = (note = "Aadhaar, voter ID, bank statement, utility bill or rent agreement") =>
  doc("address_proof", "Address proof", ["aadhaar", "voter_id", "passport", "utility_bill", "bank_statement", "rent_agreement"], { note });

export const CHECKLISTS = [
  {
    slug: "passport",
    title: "Passport application",
    summary: "A fresh Indian passport (normal or Tatkal) through Passport Seva.",
    keywords: ["passport", "passport seva", "tatkal"],
    items: [
      doc("dob_proof", "Proof of date of birth", ["birth_certificate", "transfer_certificate", "pan", "aadhaar", "driving_licence", "tenth"], { note: "Birth certificate, school leaving certificate, PAN, Aadhaar or driving licence" }),
      idProof("Aadhaar, voter ID, PAN or driving licence"),
      addressProof(),
      doc("photos", "Passport-size photos", ["photos"], { optional: true, note: "Usually taken at the Passport Seva Kendra; keep a few in case" }),
      step("self_attested", "One self-attested photocopy of each document, plus originals"),
      step("details_match", "Name, date of birth and father's name match across documents"),
      step("minor", "For a minor: birth certificate, address proof and the parents' passports, if they have them", { optional: true }),
      step("tatkal", "For Tatkal: the undertaking and extra supporting proof", { optional: true }),
    ],
  },
  {
    slug: "home_loan",
    title: "Home loan",
    summary: "Documents a lender usually asks a salaried applicant for.",
    keywords: ["home loan", "housing loan", "mortgage", "loan"],
    items: [
      doc("pan", "PAN card", ["pan"], { note: "Mandatory" }),
      idProof("Aadhaar, passport, voter ID or driving licence"),
      addressProof(),
      doc("salary_slips", "Salary slips (last 2–3 months)", ["salary_slips"]),
      doc("bank_statement", "Bank statements (last 6 months)", ["bank_statement"]),
      doc("form16_itr", "Form 16 or last 2 years' ITR", ["form16_itr"]),
      doc("employment", "Employment or salary certificate", ["offer_letter", "relieving_letter"], { optional: true }),
      doc("photos", "Passport-size photos", ["photos"]),
      doc("property", "Property papers (sale deed, sale agreement or allotment letter)", ["property_papers"], { note: "Plus title and approval papers; builder-buyer agreement for under-construction property" }),
      step("nri", "NRIs: overseas bank statements and attested income proof", { optional: true }),
    ],
  },
  {
    slug: "property_purchase",
    title: "Buying property",
    summary: "Papers to collect and check when you buy a flat, house or plot.",
    keywords: ["property", "flat", "house", "plot", "real estate", "buying a home"],
    items: [
      doc("pan", "PAN card", ["pan"], { note: "Needed for registration and high-value transactions" }),
      doc("aadhaar", "Aadhaar card", ["aadhaar"]),
      doc("photos", "Passport-size photos", ["photos"]),
      doc("property", "Sale agreement / sale deed", ["property_papers"]),
      step("title_check", "Seller's title documents and encumbrance certificate (check them before you pay)"),
      step("approvals", "Approved building plan and, for a new flat, the RERA registration"),
      step("tax_receipts", "Latest property tax receipts and society NOC, if any"),
      step("registration", "Registration at the sub-registrar office and payment of stamp duty (rates vary by state)"),
      step("mutation", "Mutation / khata transfer into your name after registration"),
    ],
  },
  {
    slug: "marriage",
    title: "Marriage registration",
    summary: "Registering a marriage under the Hindu Marriage Act or Special Marriage Act.",
    keywords: ["marriage", "wedding", "marriage certificate", "spouse"],
    items: [
      doc("age_proof", "Age proof for both partners", ["birth_certificate", "tenth", "passport", "pan", "aadhaar"]),
      idProof(),
      addressProof(),
      doc("photos", "Passport-size photos of both partners", ["photos"]),
      step("application", "Application form or notice (Special Marriage Act: notice period of about 30 days)"),
      step("invitation", "Wedding invitation card (often asked for)", { optional: true }),
      step("affidavit", "Affidavit on marital status, date of birth and nationality"),
      step("witnesses", "2–3 witnesses with their ID proof"),
      step("previous", "Death certificate or divorce decree, if previously married", { optional: true }),
      step("foreign", "Foreign national: NOC or certificate of marital status from their embassy", { optional: true }),
    ],
  },
  {
    slug: "newborn",
    title: "New baby",
    summary: "What to get after a child is born, in order.",
    keywords: ["newborn", "baby", "born", "birth", "child", "son", "daughter", "baal aadhaar"],
    items: [
      step("discharge", "Hospital birth record or discharge slip"),
      doc("parents_id", "Parents' ID and address proof", ["aadhaar", "voter_id", "passport", "driving_licence"]),
      step("register", "Register the birth within 21 days (a late fee applies after that)"),
      doc("birth_certificate", "Birth certificate", ["birth_certificate"]),
      step("baal_aadhaar", "Baal Aadhaar: birth certificate or discharge slip plus one parent's Aadhaar"),
      doc("vaccination", "Vaccination record", ["vaccination_record"]),
      doc("health_insurance", "Add the baby to your health insurance", ["health_insurance"], { note: "Check your policy's newborn cover and deadline" }),
      step("passport", "Passport for the child, when needed", { optional: true }),
    ],
  },
  {
    slug: "vehicle_purchase",
    title: "Buying a vehicle",
    summary: "Registration paperwork at the RTO, and what to keep afterwards.",
    keywords: ["vehicle", "car", "bike", "scooter", "two wheeler", "rto", "registration"],
    items: [
      idProof(),
      addressProof(),
      doc("pan", "PAN card (or Form 60)", ["pan"]),
      doc("photos", "Passport-size photos", ["photos"]),
      step("forms", "Form 20 (application), Form 21 (sale certificate) and Form 22 (roadworthiness), usually handled by the dealer"),
      step("invoice", "Purchase invoice and temporary registration"),
      step("register", "Register within the time limit (commonly 30 days; check your state)"),
      step("loan", "If financed: hypothecation entry, and later the loan NOC / Form 35 to remove it", { optional: true }),
      doc("vehicle_insurance", "Vehicle insurance (third-party cover is mandatory)", ["vehicle_insurance"]),
      doc("vehicle_rc", "Registration certificate (RC)", ["vehicle_rc"]),
      doc("puc", "PUC certificate", ["puc"]),
      doc("driving_licence", "Your driving licence", ["driving_licence"]),
    ],
  },
  {
    slug: "driving_licence",
    title: "Driving licence",
    summary: "Getting a learner's and then a permanent driving licence.",
    keywords: ["driving licence", "driving license", "dl", "learner"],
    items: [
      doc("age_proof", "Age proof", ["birth_certificate", "tenth", "passport", "pan", "aadhaar"]),
      addressProof(),
      doc("photos", "Passport-size photos", ["photos"]),
      step("learner", "Learner's licence test, then wait at least 30 days before the driving test"),
      step("medical", "Medical certificate (Form 1A) if you are over 40 or applying for a transport vehicle", { optional: true }),
    ],
  },
  {
    slug: "job_change",
    title: "Changing jobs",
    summary: "What your new employer usually asks for, and what to carry over.",
    keywords: ["job", "new job", "job change", "employer", "joining", "offer letter"],
    items: [
      doc("offer_letter", "Offer / appointment letter", ["offer_letter"]),
      doc("relieving", "Relieving and experience letters", ["relieving_letter"]),
      doc("salary_slips", "Last 3 salary slips", ["salary_slips"]),
      doc("form16", "Form 16 from your previous employer", ["form16_itr"]),
      doc("uan", "UAN / PF details", ["uan_pf"], { note: "Transfer your PF through an EPFO online claim" }),
      doc("education", "Education certificates", ["degree", "twelfth", "tenth"]),
      doc("pan", "PAN card", ["pan"]),
      doc("aadhaar", "Aadhaar card", ["aadhaar"]),
      doc("bank", "Bank details (cancelled cheque or passbook)", ["bank_statement"]),
      step("health_portability", "Check whether your health insurance can be ported"),
    ],
  },
  {
    slug: "retirement",
    title: "Retirement",
    summary: "Provident fund, pension and the papers your family may need.",
    keywords: ["retirement", "retire", "pension", "epf", "pf withdrawal"],
    items: [
      doc("uan", "UAN / PF details", ["uan_pf"]),
      doc("bank", "Bank passbook or cancelled cheque", ["bank_statement"]),
      doc("aadhaar", "Aadhaar (linked to your UAN for KYC)", ["aadhaar"]),
      doc("pan", "PAN card", ["pan"]),
      step("claim_form", "EPFO claim form: composite claim form (Aadhaar or non-Aadhaar) for pension or settlement. EPFO has changed its forms, so check the current one"),
      doc("ppo", "Pension payment order (PPO), once issued", ["pension_ppo"], { optional: true }),
      doc("form16", "Form 16 / pension statements", ["form16_itr"]),
      step("investments", "NPS, PPF and other investment details"),
      step("nominees", "Review the nominees on every account and policy"),
      doc("will", "A will", ["will"], { optional: true }),
    ],
  },
  {
    slug: "education_abroad",
    title: "Studying abroad",
    summary: "Common documents for admissions and a student visa. Each country and university has its own list.",
    keywords: ["study abroad", "abroad", "student visa", "visa", "university abroad", "ms abroad"],
    items: [
      doc("passport", "Passport (valid well beyond your course)", ["passport"]),
      doc("tenth", "10th marksheet", ["tenth"]),
      doc("twelfth", "12th marksheet", ["twelfth"]),
      doc("degree", "Degree certificate and transcripts", ["degree"], { optional: true }),
      doc("bank", "Bank statements showing funds", ["bank_statement"]),
      doc("photos", "Passport-size photos", ["photos"]),
      step("tests", "Language and entrance test scores (for example IELTS/TOEFL, GRE/GMAT)"),
      step("sop_lor", "Statement of purpose and recommendation letters"),
      step("admission", "Admission letter, then the visa application for that country"),
      step("loan", "Education loan sanction letter, if any", { optional: true }),
    ],
  },
  {
    slug: "college_admission",
    title: "College admission",
    summary: "Documents most colleges in India ask for at admission.",
    keywords: ["college", "admission", "university", "counselling"],
    items: [
      doc("tenth", "10th marksheet", ["tenth"]),
      doc("twelfth", "12th marksheet", ["twelfth"]),
      doc("tc", "Transfer certificate", ["transfer_certificate"]),
      doc("aadhaar", "Aadhaar card", ["aadhaar"]),
      doc("caste", "Caste certificate (if it applies)", ["caste_certificate"], { optional: true }),
      doc("income", "Income certificate (for fee concessions or scholarships)", ["income_certificate"], { optional: true }),
      doc("photos", "Passport-size photos", ["photos"]),
    ],
  },
  {
    slug: "school_admission",
    title: "School admission for a child",
    summary: "Documents schools usually ask for.",
    keywords: ["school", "school admission", "kid", "child admission"],
    items: [
      doc("birth_certificate", "Child's birth certificate", ["birth_certificate"]),
      doc("aadhaar", "Child's Aadhaar", ["aadhaar"]),
      doc("vaccination", "Vaccination record", ["vaccination_record"]),
      addressProof(),
      doc("photos", "Passport-size photos", ["photos"]),
      doc("tc", "Transfer certificate from the previous school", ["transfer_certificate"], { optional: true }),
    ],
  },
  {
    slug: "death_in_family",
    title: "Loss of a family member",
    summary: "Claims and transfers after someone passes away. Take it one step at a time.",
    keywords: ["death", "passed away", "deceased", "succession", "legal heir", "claim"],
    items: [
      doc("death_certificate", "Death certificate (get several copies)", ["death_certificate"]),
      idProof("Claimant's ID proof"),
      addressProof("Claimant's address proof"),
      step("bank_claim", "Bank claim form and the nominee's KYC"),
      step("legal_heir", "Legal heir or succession certificate, if there is no nominee, a dispute, or a large amount (thresholds differ by bank)", { optional: true }),
      doc("insurance", "Insurance policies, for claims", ["life_insurance", "health_insurance"]),
      step("epf", "EPF and pension claims by the nominee"),
      doc("will", "The will, if there is one", ["will"], { optional: true }),
      doc("property", "Property papers, for mutation into the heirs' names", ["property_papers"], { optional: true }),
      step("close_services", "Close or transfer linked services, and surrender ID documents where the rules ask for it"),
    ],
  },
];

const bySlug = new Map(CHECKLISTS.map((c) => [c.slug, c]));
export const getChecklist = (slug) => bySlug.get(slug) || null;

// Finds a checklist from a slug or a free-text situation ("my son was born", "home loan")
export function checklistFor(situation) {
  if (typeof situation !== "string" || !situation.trim()) return null;
  const query = situation.toLowerCase().trim();
  const exact = bySlug.get(query.replace(/[\s-]+/g, "_"));
  if (exact) return exact;
  let best = null;
  let bestScore = 0;
  for (const list of CHECKLISTS) {
    const score = [list.title.toLowerCase(), ...list.keywords].reduce(
      (sum, keyword) => sum + (new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(query) ? keyword.length : 0),
      0,
    );
    if (score > bestScore) [best, bestScore] = [list, score];
  }
  return best;
}

const docStatus = (doc, now) => {
  if (!doc.expiryDate) return "have";
  const days = daysUntil(doc.expiryDate, now);
  return days < 0 ? "expired" : days <= EXPIRING_DAYS ? "expiring" : "have";
};
const statusRank = { have: 3, expiring: 2, expired: 1 };

// Best vault document for a set of types: a valid one first, then the one that expires last
export function findDocument(types, documents, now = new Date()) {
  let best = null;
  for (const d of documents) {
    if (!types.some((t) => isType(t, d))) continue;
    const status = docStatus(d, now);
    const better = !best || statusRank[status] > statusRank[best.status] || (statusRank[status] === statusRank[best.status] && (d.expiryDate || "9999") > (best.document.expiryDate || "9999"));
    if (better) best = { document: d, status };
  }
  return best;
}

const uploadAction = (item) => {
  const type = documentType(item.types[0]);
  return { label: "Upload", to: `/documents/add?category=${encodeURIComponent(type?.category || "Others")}&title=${encodeURIComponent(type?.label || item.label)}` };
};

/**
 * Compares a checklist with a user's documents ({ id|_id, title, category, expiryDate }).
 * `said` is the list of document type ids the user said they have (from their profile).
 * Each document item gets state have | expiring | expired | missing; steps get state "step".
 */
export function matchChecklist(checklist, documents = [], { now = new Date(), said = [] } = {}) {
  const items = checklist.items.map((item) => {
    const base = { id: item.id, label: item.label, kind: item.kind, optional: Boolean(item.optional), note: item.note || null };
    if (item.kind === "step") return { ...base, state: "step", document: null, action: null };
    const found = findDocument(item.types, documents, now);
    if (!found) {
      return { ...base, state: "missing", document: null, saidHave: item.types.some((t) => said.includes(t)), action: uploadAction(item) };
    }
    const { document: d, status } = found;
    const id = String(d.id ?? d._id);
    return {
      ...base,
      state: status,
      document: { id, title: d.title, expiryDate: d.expiryDate || null },
      action: status === "have"
        ? { label: "Open", to: `/documents/${id}` }
        : { label: "Remind me", to: `/reminders?new=1&title=${encodeURIComponent(`Renew ${d.title}`)}` },
    };
  });
  const counted = items.filter((i) => i.kind === "document" && !i.optional);
  const ready = counted.filter((i) => i.state === "have" || i.state === "expiring").length;
  return {
    slug: checklist.slug,
    title: checklist.title,
    summary: checklist.summary,
    items,
    progress: { ready, total: counted.length, percent: counted.length ? Math.round((ready / counted.length) * 100) : 100 },
    missing: counted.filter((i) => i.state === "missing").map((i) => i.label),
    verifyNote: VERIFY_NOTE,
  };
}
