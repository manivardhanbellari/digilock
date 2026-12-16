// Common Indian documents, matched against the titles people give their documents.
// Titles are free text, so patterns are deliberately loose; `exclude` stops near misses.
const type = (id, label, category, pattern, extra = {}) => ({ id, label, category, pattern, ...extra });

export const DOCUMENT_TYPES = [
  type("aadhaar", "Aadhaar card", "Identity", /aadhaa?r|adhaa?r|\buid\b/i, { icon: "fingerprint" }),
  type("pan", "PAN card", "Identity", /\bpan\b|permanent account/i, { icon: "credit-card" }),
  type("passport", "Passport", "Identity", /passport/i, { icon: "book", expires: true, exclude: /photo/i }),
  type("driving_licence", "Driving licence", "Vehicle", /driving|\bd\.?l\.?\b|licen[cs]e/i, { icon: "car", expires: true, exclude: /learner|trade|business|shop/i }),
  type("voter_id", "Voter ID", "Identity", /voter|\bepic\b|election/i, { icon: "vote" }),
  type("birth_certificate", "Birth certificate", "Family", /birth/i, { icon: "baby" }),
  type("ration_card", "Ration card", "Identity", /ration/i, { icon: "wheat" }),
  type("marriage_certificate", "Marriage certificate", "Family", /marriage|wedding cert/i, { icon: "heart" }),
  type("vehicle_rc", "Vehicle RC", "Vehicle", /\brc\b|registration cert|vehicle reg/i, { icon: "car-front" }),
  type("vehicle_insurance", "Vehicle insurance", "Vehicle", /(car|bike|vehicle|motor|two.?wheeler|scooter).*(insurance|policy)|(insurance|policy).*(car|bike|vehicle|motor)/i, { icon: "shield", expires: true }),
  type("puc", "PUC certificate", "Vehicle", /\bpuc\b|pollution/i, { icon: "wind", expires: true, exclude: /marks|pre.?university|\bpuc ?(i|ii|1|2)\b/i }),
  type("health_insurance", "Health insurance", "Health", /health.*(insurance|policy|card)|mediclaim|ayushman|\bcghs\b|\besic?\b/i, { icon: "heart-pulse", expires: true }),
  type("life_insurance", "Life insurance", "Finance", /life.*(insurance|policy)|\blic\b|term (plan|insurance|policy)/i, { icon: "umbrella" }),
  type("vaccination_record", "Vaccination record", "Health", /vaccin|immuni[sz]ation/i, { icon: "syringe" }),
  type("tenth", "10th marksheet", "Education", /\b10th\b|\bssc\b|\bsslc\b|class (10|x)\b|tenth|matric/i, { icon: "graduation-cap" }),
  type("twelfth", "12th marksheet", "Education", /\b12th\b|\bhsc\b|intermediate|class (12|xii)\b|twelfth|\bpuc ?(ii|2)\b/i, { icon: "graduation-cap" }),
  type("degree", "Degree certificate", "Education", /degree|\bb\.?tech|\bb\.?com\b|\bb\.?sc\b|\bm\.?tech|\bmba\b|graduat|bachelor|master|diploma|provisional/i, { icon: "graduation-cap" }),
  type("transfer_certificate", "Transfer certificate", "Education", /transfer cert|\btc\b|school leaving|leaving cert/i, { icon: "file-text" }),
  type("property_papers", "Property papers", "Property", /property|sale deed|title deed|allotment|khata|patta|encumbrance|mutation|conveyance/i, { icon: "home" }),
  type("rent_agreement", "Rent agreement", "Property", /\brent|\blease\b|tenancy/i, { icon: "key" }),
  type("utility_bill", "Utility bill", "Property", /electricity|water bill|gas bill|utility|telephone bill|broadband bill/i, { icon: "zap" }),
  type("bank_statement", "Bank statement / passbook", "Finance", /bank|statement|passbook|cancell?ed cheque/i, { icon: "landmark" }),
  type("salary_slips", "Salary slips", "Finance", /salary|pay ?slip|pay ?stub/i, { icon: "wallet" }),
  type("form16_itr", "Form 16 / ITR", "Finance", /form ?16|\bitr\b|income tax return|acknowledg/i, { icon: "receipt" }),
  type("offer_letter", "Offer / appointment letter", "Others", /offer letter|appointment letter|joining letter/i, { icon: "mail" }),
  type("relieving_letter", "Relieving / experience letter", "Others", /relieving|experience (letter|cert)|service cert/i, { icon: "file-check" }),
  type("uan_pf", "UAN / PF details", "Finance", /\buan\b|\bepf\b|\bpf\b|provident/i, { icon: "piggy-bank" }),
  type("pension_ppo", "Pension payment order (PPO)", "Finance", /\bppo\b|pension/i, { icon: "badge-indian-rupee" }),
  type("death_certificate", "Death certificate", "Family", /death/i, { icon: "file-text" }),
  type("will", "Will", "Family", /\bwill\b|testament/i, { icon: "scroll" }),
  type("caste_certificate", "Caste / community certificate", "Identity", /caste|community cert/i, { icon: "file-text" }),
  type("income_certificate", "Income certificate", "Finance", /income cert/i, { icon: "file-text" }),
  type("photos", "Passport-size photos", "Others", /photo/i, { icon: "camera" }),
];

const byId = new Map(DOCUMENT_TYPES.map((t) => [t.id, t]));
export const documentType = (id) => byId.get(id);

// The "which of these do you have?" grid in onboarding
export const HAVE_GRID = [
  "aadhaar", "pan", "passport", "driving_licence", "voter_id", "birth_certificate", "vehicle_rc", "vehicle_insurance",
  "health_insurance", "life_insurance", "tenth", "degree", "property_papers", "marriage_certificate", "ration_card", "bank_statement",
];

export const LIFE_STAGES = [
  { id: "student", label: "Student" },
  { id: "working", label: "Working (salaried)" },
  { id: "self_employed", label: "Self-employed / business" },
  { id: "homemaker", label: "Homemaker" },
  { id: "retired", label: "Retired" },
];

// Goals map to the checklist with the same slug
export const GOALS = [
  { id: "passport", label: "Passport application" },
  { id: "home_loan", label: "Home loan" },
  { id: "property_purchase", label: "Buying property" },
  { id: "marriage", label: "Marriage registration" },
  { id: "newborn", label: "New baby" },
  { id: "vehicle_purchase", label: "Buying a vehicle" },
  { id: "driving_licence", label: "Driving licence" },
  { id: "job_change", label: "Changing jobs" },
  { id: "retirement", label: "Retirement" },
  { id: "education_abroad", label: "Studying abroad" },
  { id: "college_admission", label: "College admission" },
  { id: "school_admission", label: "School admission for a child" },
  { id: "death_in_family", label: "Loss of a family member" },
];

export const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand",
  "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", "Rajasthan",
  "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry",
];

export const LEAD_TIMES = [7, 15, 30, 60, 90];

// Whether a document's title looks like this type
export function isType(typeId, doc) {
  const t = byId.get(typeId);
  if (!t || typeof doc?.title !== "string") return false;
  return t.pattern.test(doc.title) && !(t.exclude && t.exclude.test(doc.title));
}
