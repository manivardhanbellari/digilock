// Typical requirements. Offices differ, so the page tells people to check the official list.
const need = (label, pattern) => ({ label, pattern });
const aadhaar = need("Aadhaar Card", /aadhaar|aadhar/i);
const pan = need("PAN Card", /\bpan\b/i);
const birth = need("Birth Certificate", /birth/i);
const tenth = need("10th Marksheet", /\b10th\b|\bssc\b|class (10|x)\b|tenth/i);
const twelfth = need("12th Marksheet", /\b12th\b|\bhsc\b|intermediate|class (12|xii)\b|twelfth/i);
const address = need("Address proof", /address|utility|electricity|water bill|rent|aadhaar|aadhar|voter/i);
const bank = need("Bank statement", /bank|statement|passbook/i);
const income = need("Income proof", /income|salary|pay ?slip|form ?16|\bitr\b/i);

export const checklists = [
  { id: "passport", title: "Passport application", items: [aadhaar, birth, address, tenth] },
  { id: "college", title: "College admission", items: [tenth, twelfth, need("Transfer Certificate", /transfer|\btc\b/i), aadhaar, need("Caste Certificate (if it applies)", /caste|community/i), income] },
  { id: "loan", title: "Home loan", items: [aadhaar, pan, income, bank, need("Property papers", /property|sale deed|title deed/i)] },
  { id: "licence", title: "Driving licence", items: [aadhaar, birth, address, need("Learner's licence", /learner/i)] },
  { id: "job", title: "New job", items: [aadhaar, pan, need("Degree Certificate", /degree|b\.?tech|graduation|bachelor/i), need("Experience Letter", /experience|relieving/i), bank] },
  { id: "school", title: "School admission for a child", items: [birth, need("Child's Aadhaar Card", /aadhaar|aadhar/i), need("Vaccination Record", /vaccin|immuni[sz]ation/i), address] },
];

// Finds the best matching document for each item: a current one before an expired one
export function checkItems(items, documents) {
  return items.map((item) => {
    const matches = documents.filter((doc) => item.pattern.test(doc.title));
    const document = matches.find((doc) => doc.status !== "Expired") || matches[0] || null;
    return { label: item.label, document, state: !document ? "Missing" : document.status === "Expired" ? "Expired" : "Ready" };
  });
}
