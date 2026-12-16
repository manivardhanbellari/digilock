// A small, curated guide to common Indian documents and services, so the
// assistant can answer "how do I renew my passport?" without an API key.
// Processes, fees and deadlines change, so every answer ends with OFFICIAL_NOTE
// and names the official portal. Keep entries short and conservative.

export const OFFICIAL_NOTE = "Rules, fees and forms change and can differ by state, so check the official portal before you apply.";

const entry = (id, title, keywords, body) => ({ id, title, keywords, ...body });

export const KNOWLEDGE = [
  entry("passport", "Passport: new or renewal (re-issue)", /passport|पासपोर्ट|పాస్‌పోర్ట్|పాస్పోర్ట్/i, {
    summary: "Indian passports are issued by the Ministry of External Affairs through Passport Seva. A fresh or re-issue application is made online, then you visit a Passport Seva Kendra (PSK) or Post Office PSK with your originals.",
    steps: [
      "Register and log in on the **Passport Seva** portal or the mPassport Seva app.",
      "Choose *Fresh* or *Re-issue* (re-issue is for an expired or expiring passport, changed details, or a full or lost one) and fill in the form.",
      "Pay the fee online and book an appointment at a PSK or POPSK.",
      "Visit with the original documents and one self-attested photocopy set. Photos and fingerprints are taken there.",
      "Police verification follows when required, and the passport is sent by Speed Post. Track it on the portal.",
    ],
    documents: ["Proof of date of birth (birth certificate, school leaving certificate, PAN, Aadhaar or driving licence)", "Address proof (Aadhaar, bank passbook, utility bill, rent agreement)", "Photo ID", "For re-issue: your old passport (and its self-attested first and last pages)"],
    tips: ["Adult passports are usually valid for 10 years; minors' for 5 years or until 18.", "You can apply for re-issue before expiry, which is wise if you plan to travel; many countries need 6 months' validity.", "Tatkal is available for urgent cases at a higher fee.", "Name, date of birth and parents' names must match across documents."],
    portal: "Passport Seva (passportindia.gov.in)",
    checklist: "passport",
  }),
  entry("aadhaar", "Aadhaar", /aadhaa?r|adhaa?r|uidai|आधार|ఆధార్/i, {
    summary: "Aadhaar is a 12-digit identity number issued by UIDAI, linked to your fingerprints, iris and photo. Enrolment is free.",
    steps: [
      "**Enrol**: visit an Aadhaar enrolment or Aadhaar Seva Kendra with proof of identity and address (or a birth certificate for children).",
      "**Update address**: you can do this online on the **myAadhaar** portal by uploading an address proof. It uses an OTP on your registered mobile.",
      "**Update name, date of birth, gender, mobile or photo**: visit an enrolment centre. Biometric updates are always done in person.",
      "**Download**: get e-Aadhaar (a password-protected PDF) from myAadhaar, or order a PVC card online for a small fee.",
    ],
    documents: ["Proof of identity", "Proof of address", "Proof of date of birth (for date of birth updates)"],
    tips: ["Use a *masked Aadhaar* (shows only the last 4 digits) wherever the full number isn't required.", "Children need a mandatory biometric update at age 5 and again at 15.", "Lock your biometrics on myAadhaar or the mAadhaar app if you don't use them."],
    portal: "UIDAI / myAadhaar (myaadhaar.uidai.gov.in)",
  }),
  entry("pan", "PAN card", /\bpan\b|पैन|పాన్|permanent account/i, {
    summary: "PAN (Permanent Account Number) is a 10-character ID from the Income Tax Department, needed for filing taxes, bank deposits above limits, buying property and most investments.",
    steps: [
      "**Instant e-PAN (free)**: if you have Aadhaar linked to a mobile, use *Instant e-PAN* on the Income Tax e-filing portal. You get a PDF PAN in minutes.",
      "**Physical card**: apply with Form 49A (Indian citizens) through the Protean (NSDL) or UTIITSL portals, pay the fee and e-sign with Aadhaar or send documents.",
      "**Corrections or reprint**: use the *Change/Correction in PAN* form on the same portals.",
      "**Link PAN with Aadhaar** on the e-filing portal; an unlinked PAN becomes inoperative. A late fee now applies.",
    ],
    documents: ["Aadhaar (for e-PAN and e-sign)", "Proof of identity, address and date of birth for paper applications", "Photo and signature"],
    tips: ["Never hold two PANs; surrender a duplicate.", "The department is upgrading PAN services (PAN 2.0), so the portal you use may change."],
    portal: "Income Tax e-filing portal (incometax.gov.in), Protean or UTIITSL",
  }),
  entry("driving_licence", "Driving licence", /driving|licen[cs]e|\bdl\b|लाइसेंस|లైసెన్స్/i, {
    summary: "Driving licences are issued by your state's RTO through the Sarathi service on Parivahan. You first get a learner's licence, then the permanent licence after a driving test.",
    steps: [
      "**Learner's licence**: apply on **Sarathi (Parivahan)**, upload documents, pay the fee and pass the online or RTO test on road rules.",
      "**Permanent licence**: after at least 30 days (and before the learner's licence expires), book a driving test slot at the RTO.",
      "**Renewal**: apply on Sarathi before expiry. Drivers aged 40+ usually need a medical certificate (Form 1A). Late renewal may mean a fine or a re-test.",
      "**Duplicate, address change or international driving permit**: also on Sarathi.",
    ],
    documents: ["Age proof (birth certificate, 10th marksheet, passport, PAN)", "Address proof (Aadhaar, passport, utility bill)", "Passport photos", "Medical certificate Form 1A if 40 or older"],
    tips: ["Age 16 for gearless two-wheelers up to 50cc (with a parent's consent), 18 for cars and motorcycles.", "Keep the DL in DigiLocker or mParivahan; the digital copy is accepted at checks."],
    portal: "Parivahan Sarathi (sarathi.parivahan.gov.in)",
    checklist: "driving_licence",
  }),
  entry("voter_id", "Voter ID (EPIC)", /voter|epic|election card|वोटर|मतदाता|ఓటర్/i, {
    summary: "The Election Commission issues the Voter ID (EPIC) card. Indian citizens can register from 18; there are now four qualifying dates a year (1 Jan, 1 Apr, 1 Jul, 1 Oct).",
    steps: [
      "**New registration**: fill **Form 6** on the Voters' Service Portal or the Voter Helpline app.",
      "**Correction, address change or replacement card**: use **Form 8**.",
      "A booth level officer may visit to verify. Track the application with the reference number.",
      "Download **e-EPIC** (a digital voter card) once your mobile is linked.",
    ],
    documents: ["Passport photo", "Age proof (birth certificate, 10th marksheet, PAN, passport)", "Address proof (Aadhaar, utility bill, bank passbook, rent agreement)"],
    tips: ["Check your name on the electoral roll before every election."],
    portal: "Voters' Service Portal (voters.eci.gov.in)",
  }),
  entry("birth_certificate", "Birth certificate", /birth cert|birth registration|जन्म प्रमाण|జనన ధృవ/i, {
    summary: "Every birth must be registered with the local registrar (municipality or gram panchayat). Hospitals usually report births, and the birth certificate is now the main proof of date of birth for school admission, passports and more.",
    steps: [
      "Register within **21 days** of birth; it is free. The hospital usually files the report, and you add the child's name.",
      "Collect the certificate from the municipal office or download it where your state offers it online (Civil Registration System).",
      "Late registration: up to 30 days with a late fee; up to a year needs permission and an affidavit; after a year an order from a magistrate.",
      "If the name wasn't given at registration, add it later (usually within a year without extra steps).",
    ],
    documents: ["Hospital birth report or discharge summary", "Parents' ID and address proof", "Marriage certificate (sometimes asked)"],
    tips: ["Get the child's Aadhaar (Baal Aadhaar) next, using the birth certificate and a parent's Aadhaar."],
    portal: "Civil Registration System (crsorgi.gov.in) or your municipal corporation",
    checklist: "newborn",
  }),
  entry("death_certificate", "Death certificate", /death cert|death registration|मृत्यु प्रमाण|మరణ ధృవ/i, {
    summary: "A death must be registered with the local registrar within 21 days. The certificate is needed for bank, insurance, pension and property claims.",
    steps: [
      "The hospital reports a death that happens there; for a death at home, the family informs the municipal or panchayat registrar.",
      "Register within 21 days (free). Later registration needs a late fee, an affidavit or a magistrate's order.",
      "Ask for several certified copies; each bank, insurer and office keeps one.",
    ],
    documents: ["Medical certificate of cause of death (from a hospital)", "ID of the deceased", "ID and address proof of the applicant"],
    tips: [],
    portal: "Civil Registration System (crsorgi.gov.in) or your municipal corporation",
    checklist: "death_in_family",
  }),
  entry("ration_card", "Ration card", /ration|राशन|రేషన్/i, {
    summary: "Ration cards are issued by your state's food and civil supplies department, for subsidised food grains under the National Food Security Act.",
    steps: [
      "Apply on your state's food department portal or at a service centre (such as MeeSeva or a CSC).",
      "Add every family member with their Aadhaar.",
      "After verification the card is issued; you can add or remove members later.",
    ],
    documents: ["Aadhaar of all members", "Address proof", "Income certificate (for priority categories)", "Passport photo of the head of family"],
    tips: ["Under One Nation One Ration Card you can collect rations at any ration shop in India."],
    portal: "Your state's food and civil supplies portal",
  }),
  entry("puc", "PUC (pollution under control) certificate", /\bpuc\b|pollution|प्रदूषण|కాలుష్య/i, {
    summary: "Every vehicle on the road needs a valid PUC certificate, issued at authorised testing centres (often at petrol pumps).",
    steps: [
      "Visit an authorised PUC centre; the test takes a few minutes.",
      "The certificate is recorded online in the Vahan system, so you can check or reprint it on Parivahan.",
      "Renew before it expires; driving without one can mean a fine.",
    ],
    documents: ["Vehicle registration number (RC)"],
    tips: ["A new vehicle's first PUC is valid for one year; after that it is typically 6 months (it varies with the fuel and emission norms)."],
    portal: "Parivahan (parivahan.gov.in)",
  }),
  entry("vehicle_rc", "Vehicle RC and ownership transfer", /\brc\b|registration certificate|ownership transfer|transfer (of )?(my )?(car|bike|vehicle)|vahan/i, {
    summary: "The registration certificate (RC) is issued by the RTO through the Vahan system. Selling or buying a used vehicle needs an ownership transfer.",
    steps: [
      "Apply for transfer of ownership on the Vahan citizen services site (Form 29 notice and Form 30 application).",
      "Pay the fee online, then submit documents at the RTO if asked.",
      "Moving states needs a No Objection Certificate (Form 28) and re-registration within the allowed time.",
      "Transfer the insurance policy to the new owner too.",
    ],
    documents: ["Original RC", "Valid insurance and PUC", "Forms 29 and 30 signed by buyer and seller", "ID and address proof", "Loan NOC (Form 35) if it was financed"],
    tips: [],
    portal: "Vahan (vahan.parivahan.gov.in)",
    checklist: "vehicle_purchase",
  }),
  entry("abha", "ABHA health ID", /\babha\b|health id|health account|ayushman bharat digital/i, {
    summary: "ABHA (Ayushman Bharat Health Account) is a free 14-digit health ID that links your medical records across hospitals and labs that join the scheme.",
    steps: ["Create it on the ABHA portal or app using Aadhaar or your driving licence and a mobile OTP.", "Choose an ABHA address (like name@abdm).", "Share records with doctors only when you consent."],
    documents: ["Aadhaar or driving licence", "Mobile number"],
    tips: ["ABHA is different from the Ayushman Bharat PM-JAY insurance card."],
    portal: "ABHA (abha.abdm.gov.in)",
  }),
  entry("digilocker", "DigiLocker", /digi ?locker/i, {
    summary: "DigiLocker is the Government of India's app for official digital documents, such as Aadhaar, driving licence, RC and CBSE marksheets, fetched directly from the issuer.",
    steps: ["Sign up with your mobile number and Aadhaar.", "Use *Issued Documents* to fetch documents from departments.", "Share them with organisations that accept DigiLocker."],
    documents: ["Mobile number", "Aadhaar"],
    tips: ["Issued documents in DigiLocker are legally valid like the originals. DigiNest keeps your own copies, reminders and sharing in one place alongside it."],
    portal: "DigiLocker (digilocker.gov.in)",
  }),
  entry("marriage_certificate", "Marriage certificate", /marriage cert|register (my |our )?marriage|marriage registration|विवाह प्रमाण|వివాహ ధృవ/i, {
    summary: "Marriages are registered with the Sub-Registrar or Registrar of Marriages, under the Hindu Marriage Act or the Special Marriage Act. Many states let you start online.",
    steps: [
      "Apply on your state's registration portal or at the Sub-Registrar office.",
      "Under the Special Marriage Act, a 30-day notice is published first and one partner must have lived in the district for 30 days.",
      "Both partners and witnesses appear with originals on the appointment day.",
    ],
    documents: ["Age and ID proof of both partners", "Address proof", "Passport photos", "Wedding invitation or photo", "Witnesses with ID", "Divorce decree or death certificate if previously married"],
    tips: [],
    portal: "Your state's registration (IGR) department",
    checklist: "marriage",
  }),
  entry("epf", "EPF, UAN and PF transfer", /\bepf\b|\bepfo\b|\buan\b|provident fund|\bpf\b|पीएफ|పీఎఫ్/i, {
    summary: "Your Universal Account Number (UAN) follows you across jobs. EPF claims and transfers are done online on the EPFO member portal.",
    steps: [
      "Activate your UAN on the EPFO member portal and link Aadhaar, PAN and bank account (KYC).",
      "On a job change, the new employer usually links the same UAN; use *One Member – One EPF Account* to transfer old balances.",
      "Withdraw or settle with an online claim; pension (EPS) claims have their own form.",
    ],
    documents: ["UAN", "Aadhaar linked to your mobile", "Bank account with IFSC", "PAN"],
    tips: ["Add a nominee (e-nomination) so your family can claim easily."],
    portal: "EPFO member portal (unifiedportal-mem.epfindia.gov.in)",
    checklist: "job_change",
  }),
  entry("certificates", "Income, caste and residence certificates", /income certificate|caste certificate|community certificate|residence certificate|domicile|आय प्रमाण|जाति प्रमाण|కుల ధృవ|ఆదాయ ధృవ/i, {
    summary: "These are issued by the state revenue department (Tahsildar or Mandal office), usually through an online service centre.",
    steps: ["Apply on your state's e-district portal or a service centre such as MeeSeva or a CSC.", "Attach the supporting documents and pay the small fee.", "After a field check, download the certificate or collect it."],
    documents: ["Aadhaar", "Address proof", "Income proof (for income certificates)", "Parent's caste certificate or school records (for caste certificates)"],
    tips: ["Income certificates often expire after a year; renew before scholarship or admission deadlines."],
    portal: "Your state's e-district or MeeSeva portal",
  }),
  entry("personal_loan", "Personal loan", /personal loan/i, {
    summary: "Personal loans are unsecured, so lenders look closely at income and credit score.",
    steps: ["Compare interest rates and fees across banks.", "Check your credit report for errors first.", "Apply online or at the branch, and read the foreclosure terms."],
    documents: ["PAN", "Aadhaar or other ID and address proof", "Last 3 months' salary slips", "Last 6 months' bank statements", "Form 16 or ITR"],
    tips: [],
    portal: "Your bank's website",
  }),
  entry("education_loan", "Education loan", /education loan|student loan|study loan|vidya ?lakshmi/i, {
    summary: "Education loans cover tuition and living costs in India or abroad, usually with a parent as co-applicant.",
    steps: ["Get the admission letter and fee structure.", "Apply through a bank or the government's PM-Vidyalaxmi portal, which lists several banks.", "Collateral is usually needed above a certain amount; check interest subsidy schemes."],
    documents: ["Admission letter and fee schedule", "Student's and co-applicant's KYC (PAN, Aadhaar)", "Marksheets (10th, 12th, degree)", "Co-applicant's income proof", "Passport and visa for study abroad"],
    tips: [],
    portal: "PM-Vidyalaxmi portal or your bank",
    checklist: "education_abroad",
  }),
  entry("vehicle_loan", "Vehicle loan", /vehicle loan|car loan|bike loan|two.?wheeler loan|auto loan/i, {
    summary: "Vehicle loans are secured against the vehicle, which is hypothecated to the lender until you repay.",
    steps: ["Get a proforma invoice from the dealer.", "Apply with your bank or the dealer's partner lender.", "After repayment, get the NOC and Form 35 and remove the hypothecation from the RC."],
    documents: ["PAN and Aadhaar", "Address proof", "Salary slips or ITR", "Bank statements", "Proforma invoice"],
    tips: [],
    portal: "Your bank or the dealer",
    checklist: "vehicle_purchase",
  }),
];

// Questions asking how something works in general, rather than about the user's own copy
export const GENERAL_QUESTION = /\bhow (do|can|to|does|should|long)\b|\bwhat (is|are|does)\b|\bprocess\b|\bsteps?\b|\bprocedure\b|\bapply\b|\bapplication\b|\bget a\b|\bupdate\b|\bcorrect(ion)?\b|\brenew(al)?\b|\bdownload\b|\blink\b|\bchange\b|कैसे|क्या है|प्रक्रिया|ఎలా|ఏమిటి/i;

export const findTopic = (text) => KNOWLEDGE.find((item) => item.keywords.test(text)) || null;
export const topicById = (id) => KNOWLEDGE.find((item) => item.id === id) || null;

// Markdown answer for a topic
export function answerFor(item) {
  const parts = [`**${item.title}**`, item.summary, `How to do it:\n${item.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`];
  if (item.documents.length) parts.push(`Usually needed:\n${item.documents.map((d) => `- ${d}`).join("\n")}`);
  if (item.tips.length) parts.push(item.tips.map((t) => `- ${t}`).join("\n"));
  parts.push(`Official site: **${item.portal}**. _${OFFICIAL_NOTE}_`);
  return parts.join("\n\n");
}
