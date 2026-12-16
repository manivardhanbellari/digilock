import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { PDFDocument, StandardFonts } from "pdf-lib";
import sharp from "sharp";

Object.assign(process.env, { NODE_ENV: "test", ENCRYPTION_KEY: "cd".repeat(32), CLIENT_ORIGIN: "http://app.test", ANTHROPIC_API_KEY: "", TRUST_PROXY: "1" });

const { createApp } = await import("../app.js");
const { outbox } = await import("../lib/mail.js");
const models = await import("../models/index.js");
const { DocumentAnalysis } = await import("../models/analysis.js");
const { verhoeffValid, verhoeffCheckDigit, checkNumber, maskNumber, fixByPattern } = await import("../lib/analysis/validators.js");
const { findDates, parseDate } = await import("../lib/analysis/dates.js");
const { extractFromText, detectType, toSuggestion, parseMrz, mrzCheck, looksLikeName } = await import("../lib/analysis/extract.js");
const { computeChecks, compareNames, insightsFor } = await import("../lib/analysis/checks.js");
const { fromAi, qualityWarnings } = await import("../lib/analysis/index.js");
const { imageQuality, setOcrOverride, shutdownOcr } = await import("../lib/analysis/ocr.js");

const TODAY = "2026-12-16";
const aadhaar = (first11) => first11 + verhoeffCheckDigit(first11);
const AADHAAR = aadhaar("23456789012"); // valid check digit
const spaced = (n) => n.replace(/(\d{4})(?=\d)/g, "$1 ");
const read = (text, options) => extractFromText(text, { today: TODAY, ...options });
const get = (result, key) => result.fields.find((f) => f.key === key)?.value;

// ---------- Validators ----------

describe("validators", () => {
  test("Verhoeff check digit for Aadhaar", () => {
    assert.ok(verhoeffValid(AADHAAR));
    assert.ok(verhoeffValid("2363")); // textbook example: 236 + check digit 3
    assert.equal(verhoeffCheckDigit("236"), "3");
    const wrong = AADHAAR.slice(0, 11) + ((Number(AADHAAR[11]) + 1) % 10);
    assert.equal(verhoeffValid(wrong), false);
    // A swap of neighbouring digits is caught
    const swapped = AADHAAR[1] + AADHAAR[0] + AADHAAR.slice(2);
    assert.equal(checkNumber("aadhaar", swapped).valid, AADHAAR[0] === AADHAAR[1]);
  });

  test("Aadhaar must be 12 digits not starting with 0 or 1", () => {
    assert.equal(checkNumber("aadhaar", spaced(AADHAAR)).valid, true);
    assert.equal(checkNumber("aadhaar", spaced(AADHAAR)).value, spaced(AADHAAR));
    const zero = aadhaar("03456789012");
    assert.equal(checkNumber("aadhaar", zero).valid, false);
    assert.equal(checkNumber("aadhaar", "2345 6789").valid, false);
  });

  test("PAN format and holder type letter", () => {
    assert.equal(checkNumber("pan", "abcpk1234f").valid, true);
    assert.equal(checkNumber("pan", "ABCPK1234F").value, "ABCPK1234F");
    assert.equal(checkNumber("pan", "ABCXK1234F").valid, false); // X is not a holder type
    assert.equal(checkNumber("pan", "ABCP1234F").valid, false);
    assert.equal(checkNumber("pan", "ABCPK12345").valid, false);
  });

  test("passport, driving licence, EPIC, vehicle and IFSC", () => {
    assert.equal(checkNumber("passport", "M1234567").valid, true);
    assert.equal(checkNumber("passport", "M0234567").valid, false);
    assert.equal(checkNumber("passport", "12345678").valid, false);
    assert.equal(checkNumber("drivingLicence", "MH12 20110012345").valid, true);
    assert.equal(checkNumber("drivingLicence", "DL-0420110149646").valid, true);
    assert.equal(checkNumber("drivingLicence", "DL-0420110149646").value, "DL04 20110149646");
    assert.equal(checkNumber("drivingLicence", "XX1220110012345").valid, false); // unknown state
    assert.equal(checkNumber("drivingLicence", "MH1220990012345").valid, false); // future year
    assert.equal(checkNumber("epic", "abc1234567").valid, true);
    assert.equal(checkNumber("epic", "AB12345678").valid, false);
    assert.equal(checkNumber("vehicle", "MH12AB1234").value, "MH 12 AB 1234");
    assert.equal(checkNumber("vehicle", "DL 3C AB 1234").valid, true); // Delhi codes include a letter
    assert.equal(checkNumber("vehicle", "ZZ 12 AB 1234").valid, false);
    assert.equal(checkNumber("vehicle", "22 BH 1234 AA").valid, true);
    assert.equal(checkNumber("ifsc", "SBIN0001234").valid, true);
  });

  test("masking keeps only the last four", () => {
    assert.equal(maskNumber("2345 6789 0124"), "XXXX XXXX 0124");
    assert.equal(maskNumber("ABCPK1234F"), "XXXXXX234F");
    assert.equal(maskNumber("12"), "12");
  });

  test("OCR character fixes follow the expected pattern", () => {
    assert.equal(fixByPattern("A8CPKI234F", "LLLLLDDDDL"), "ABCPK1234F");
    assert.equal(fixByPattern("ABCPKl23SF", "LLLLLDDDDL"), "ABCPK1235F");
    assert.equal(fixByPattern("ABC", "LLLLLDDDDL"), null);
  });
});

describe("dates", () => {
  test("Indian day-first formats", () => {
    assert.equal(parseDate("15/08/1990"), "1990-08-15");
    assert.equal(parseDate("DOB: 05-01-2001"), "2001-01-05");
    assert.equal(parseDate("05.01.2001"), "2001-01-05");
    assert.equal(parseDate("15-Aug-1990"), "1990-08-15");
    assert.equal(parseDate("15 AUG 1990"), "1990-08-15");
    assert.equal(parseDate("1st September 2020"), "2020-09-01");
    assert.equal(parseDate("March 3, 2024"), "2024-03-03");
    assert.equal(parseDate("2024-03-03"), "2024-03-03");
    assert.equal(parseDate("15/08/90"), "1990-08-15");
    assert.equal(parseDate("31/02/2020"), null);
    assert.equal(parseDate("13/13/2020"), null);
    assert.deepEqual(findDates("From 01/04/2024 to 31/03/2025").map((d) => d.iso), ["2024-04-01", "2025-03-31"]);
  });
});

// ---------- Extraction from sample OCR text ----------

const PAN_SAMPLES = [
  // New format with labels
  `INCOME TAX DEPARTMENT GOVT. OF INDIA
Permanent Account Number Card
ABCPK1234F
नाम / Name
RAHUL KUMAR SHARMA
पिता का नाम / Father's Name
SURESH KUMAR SHARMA
जन्म की तारीख / Date of Birth
15/08/1990`,
  // Old format: no labels, name then father's name
  `INCOME TAX DEPARTMENT     GOVT. OF INDIA
RAHUL KUMAR SHARMA
SURESH KUMAR SHARMA
15/08/1990
Permanent Account Number
ABCPK1234F
Signature`,
  // Noisy: 8 for B, I for 1, stray symbols
  `lNCOME TAX DEPARTMENT ~ GOVT. OF INDlA
Permanent Account Number Card
A8CPKI234F
Name |
RAHUL KUMAR SHARMA
Father's Name
SURESH KUMAR SHARMA
Date of Birth
15/08/1990`,
];

test("PAN cards", () => {
  for (const [i, text] of PAN_SAMPLES.entries()) {
    const r = read(text);
    assert.equal(r.documentType, "pan", `sample ${i}`);
    assert.equal(get(r, "number"), "ABCPK1234F", `sample ${i}`);
    assert.equal(get(r, "name"), "RAHUL KUMAR SHARMA", `sample ${i}`);
    assert.equal(get(r, "dob"), "1990-08-15", `sample ${i}`);
    assert.equal(r.category, "Identity");
    assert.equal(r.title, "PAN Card");
  }
  assert.equal(get(read(PAN_SAMPLES[0]), "fatherName"), "SURESH KUMAR SHARMA");
  // The corrected number is less certain than a clean read
  const clean = read(PAN_SAMPLES[0]).fields.find((f) => f.key === "number").confidence;
  const noisy = read(PAN_SAMPLES[2]).fields.find((f) => f.key === "number").confidence;
  assert.ok(noisy < clean);
});

const AADHAAR_SAMPLES = [
  `भारत सरकार
Government of India
प्रिया नायर
Priya Ramesh Nair
जन्म तिथि/DOB: 23/04/1988
महिला / FEMALE
${spaced(AADHAAR)}
मेरा आधार, मेरी पहचान`,
  `GOVERNMENT OF INDIA
Arjun Singh
Year of Birth : 1975
पुरुष / MALE
${spaced(AADHAAR)}
VID : 9134 5678 9012 3456
Aadhaar - Aam Aadmi ka Adhikar`,
  // Noisy: O for 0 in the number, broken DOB label
  `Governmentof India
Priya Ramesh Nair
DOB :23/04/1988
FEMALE
${spaced(AADHAAR).replace(/0/g, "O")}
Unique Identification Authority of India`,
];

test("Aadhaar cards", () => {
  const [first, second, third] = AADHAAR_SAMPLES.map((t) => read(t));
  for (const r of [first, second, third]) {
    assert.equal(r.documentType, "aadhaar");
    assert.equal(get(r, "number"), spaced(AADHAAR));
    assert.equal(r.fields.find((f) => f.key === "number").valid, true);
    assert.equal(get(r, "expiryDate"), undefined);
  }
  assert.equal(get(first, "name"), "Priya Ramesh Nair");
  assert.equal(get(first, "dob"), "1988-04-23");
  assert.equal(get(first, "gender"), "Female");
  assert.equal(get(second, "name"), "Arjun Singh");
  assert.equal(get(second, "dob"), "1975");
  assert.equal(get(second, "gender"), "Male");
  assert.equal(get(third, "name"), "Priya Ramesh Nair");
  assert.equal(first.fields.find((f) => f.key === "issuer").value, "Unique Identification Authority of India");
});

test("Aadhaar with a wrong check digit is flagged and masked in warnings", () => {
  const wrong = AADHAAR.slice(0, 11) + ((Number(AADHAAR[11]) + 1) % 10);
  const r = read(`Government of India\nAadhaar\nPriya Nair\nDOB: 23/04/1988\n${spaced(wrong)}`);
  const number = r.fields.find((f) => f.key === "number");
  assert.equal(number.valid, false);
  const warning = r.warnings.find((w) => w.includes("doesn't look valid"));
  assert.ok(warning);
  assert.ok(warning.includes(`XXXX XXXX ${spaced(wrong).slice(-4)}`));
  assert.ok(!warning.includes(wrong.slice(0, 8)));
});

// Builds a real passport MRZ with correct check digits
function mrzLines(number, dob, expiry, surname, given) {
  const n = number.padEnd(9, "<");
  const line1 = `P<IND${surname}<<${given.replace(/ /g, "<")}`.padEnd(44, "<");
  const body = `${n}${mrzCheck(n)}IND${dob}${mrzCheck(dob)}M${expiry}${mrzCheck(expiry)}`;
  return [line1, body.padEnd(42, "<") + "<0"];
}

test("passports, from labels and from the machine-readable zone", () => {
  const [l1, l2] = mrzLines("M1234567", "900815", "310514", "SHARMA", "RAHUL KUMAR");
  const withMrz = read(`REPUBLIC OF INDIA
Type P   Country Code IND   Passport No. M1234567
Surname
SHARMA
Given Name(s)
RAHUL KUMAR
Nationality INDIAN   Sex M   Date of Birth 15/08/1990
Place of Issue
HYDERABAD
Date of Issue 15/05/2021   Date of Expiry 14/05/2031
${l1}
${l2}`);
  assert.equal(withMrz.documentType, "passport");
  assert.equal(get(withMrz, "number"), "M1234567");
  assert.equal(get(withMrz, "name"), "RAHUL KUMAR SHARMA");
  assert.equal(get(withMrz, "dob"), "1990-08-15");
  assert.equal(get(withMrz, "expiryDate"), "2031-05-14");
  assert.equal(get(withMrz, "issueDate"), "2021-05-15");
  assert.equal(get(withMrz, "issuer"), "Passport Office, HYDERABAD");
  assert.equal(withMrz.category, "Identity");

  // Noisy MRZ: K for <, spaces; labels only partly read
  const noisy = read(`REPUBL1C OF INDIA PASSPORT
${l1.replace(/</g, "K").replace(/^PKIND/, "P<IND")}
${l2.slice(0, 20)} ${l2.slice(20)}`);
  assert.equal(noisy.documentType, "passport");
  assert.equal(get(noisy, "number"), "M1234567");
  assert.equal(get(noisy, "expiryDate"), "2031-05-14");

  const mrz = parseMrz(`${l1}\n${l2}`);
  assert.equal(mrz.confidence, 0.98);
  const broken = parseMrz(`${l1}\n${l2.replace("M1234567", "M1234568")}`);
  assert.equal(broken.numberValid, false);
});

test("expired passport is warned about", () => {
  const r = read("REPUBLIC OF INDIA PASSPORT\nPassport No. K7654321\nDate of Issue 10/02/2012\nDate of Expiry 09/02/2022");
  assert.equal(get(r, "expiryDate"), "2022-02-09");
  assert.ok(r.warnings.some((w) => w.includes("expired on 2022-02-09")));
});

const DL_SAMPLES = [
  `Indian Union Driving Licence
Issued by Government of Maharashtra
DL No : MH12 20110012345
Issue Date : 21-06-2011
Validity (NT) : 20-06-2031   Validity (TR) : NA
Name : ANIKET DESHPANDE
S/D/W of : VIJAY DESHPANDE
DOB : 02-03-1990
COV  MCWG  LMV
Licensing Authority : RTO PUNE`,
  `UNION OF INDIA
DRIVING LICENCE
DL-0420110149646
Name: MEERA KAPOOR
Date of Birth: 11/11/1985
Date of Issue: 01/02/2011  Valid Till: 31/01/2031
Class of Vehicle LMV`,
];

test("driving licences", () => {
  const [a, b] = DL_SAMPLES.map((t) => read(t));
  assert.equal(a.documentType, "drivingLicence");
  assert.equal(get(a, "number"), "MH12 20110012345");
  assert.equal(get(a, "name"), "ANIKET DESHPANDE");
  assert.equal(get(a, "fatherName"), "VIJAY DESHPANDE");
  assert.equal(get(a, "dob"), "1990-03-02");
  assert.equal(get(a, "issueDate"), "2011-06-21");
  assert.equal(get(a, "expiryDate"), "2031-06-20");
  assert.equal(get(a, "issuer"), "RTO PUNE");
  assert.match(get(a, "vehicleClasses"), /LMV/);
  assert.equal(b.documentType, "drivingLicence");
  assert.equal(get(b, "number"), "DL04 20110149646");
  assert.equal(get(b, "name"), "MEERA KAPOOR");
  assert.equal(get(b, "expiryDate"), "2031-01-31");
  assert.equal(get(b, "issuer"), "Transport Department, Delhi");
});

test("voter ID cards", () => {
  const a = read(`ELECTION COMMISSION OF INDIA
IDENTITY CARD
ABC1234567
Elector's Name : Lakshmi Devi
Father's Name : Ram Prasad
Gender : Female
Date of Birth : 01/01/1980`);
  assert.equal(a.documentType, "voterId");
  assert.equal(get(a, "number"), "ABC1234567");
  assert.equal(get(a, "name"), "Lakshmi Devi");
  assert.equal(get(a, "fatherName"), "Ram Prasad");
  assert.equal(get(a, "expiryDate"), undefined);
  // Noisy: O for 0 in the digits
  const b = read("भारत निर्वाचन आयोग\nELECTION COMMISSION OF INDIA\nXYZ98765O1\nName: Mohan Lal");
  assert.equal(get(b, "number"), "XYZ9876501");
});

test("vehicle registration certificates", () => {
  const r = read(`Form 23
CERTIFICATE OF REGISTRATION
Regn. No. : MH 12 AB 1234     Date of Regn. : 10-Jan-2018
Chassis No : MA3EWDE1S00123456
Engine No : K12MN1234567
Owner Name : ANIKET DESHPANDE
Maker's Name : MARUTI SUZUKI INDIA LTD
Fuel Used : PETROL
Regn. Validity : 09-Jan-2033
Registering Authority : RTO PUNE`);
  assert.equal(r.documentType, "vehicleRc");
  assert.equal(get(r, "number"), "MH 12 AB 1234");
  assert.equal(get(r, "name"), "ANIKET DESHPANDE");
  assert.equal(get(r, "chassis"), "MA3EWDE1S00123456");
  assert.equal(get(r, "engine"), "K12MN1234567");
  assert.equal(get(r, "issueDate"), "2018-01-10");
  assert.equal(get(r, "expiryDate"), "2033-01-09");
  assert.equal(r.category, "Vehicle");
  assert.equal(r.title, "Vehicle RC (MH 12 AB 1234)");
});

test("insurance policies", () => {
  const health = read(`Star Health and Allied Insurance Co. Ltd.
Family Health Optima Insurance Plan
Policy Schedule
Policy No : P/141123/01/2024/012345
Name of the Insured : Rahul Kumar Sharma
Period of Insurance : From 01/04/2024 to 31/03/2025
Sum Insured : Rs. 5,00,000
Premium : 12,345`);
  assert.equal(health.documentType, "insurance");
  assert.equal(get(health, "number"), "P/141123/01/2024/012345");
  assert.equal(get(health, "name"), "Rahul Kumar Sharma");
  assert.equal(get(health, "issueDate"), "2024-04-01");
  assert.equal(get(health, "expiryDate"), "2025-03-31");
  assert.equal(get(health, "sumInsured"), "5,00,000");
  assert.equal(health.category, "Health");
  assert.equal(health.title, "Health Insurance Policy");
  assert.match(get(health, "issuer"), /Star Health/);

  const motor = read(`ICICI Lombard General Insurance Company Limited
Private Car Package Policy
Policy Number: 3001/123456789/00/000
Insured Name: Meera Kapoor
Vehicle Registration No: DL 3C AB 1234
Policy Start Date: 15-Mar-2026   Policy End Date: 14-Mar-2027`);
  assert.equal(motor.documentType, "insurance");
  assert.equal(motor.category, "Vehicle");
  assert.equal(get(motor, "number"), "3001/123456789/00/000");
  assert.equal(get(motor, "expiryDate"), "2027-03-14");
});

test("birth and marriage certificates", () => {
  const birth = read(`GOVERNMENT OF TELANGANA
Greater Hyderabad Municipal Corporation
BIRTH CERTIFICATE
(Issued under Section 12 of the Registration of Births and Deaths Act, 1969)
Name : AARAV SHARMA
Sex : MALE
Date of Birth : 12-07-2019
Place of Birth : Rainbow Hospital, Hyderabad
Name of Mother : PRIYA SHARMA
Name of Father : RAHUL SHARMA
Registration No : 2019/GHMC/123456
Date of Registration : 20-07-2019
Date of Issue : 05-08-2019`);
  assert.equal(birth.documentType, "birthCertificate");
  assert.equal(birth.category, "Family");
  assert.equal(get(birth, "name"), "AARAV SHARMA");
  assert.equal(get(birth, "dob"), "2019-07-12");
  assert.equal(get(birth, "motherName"), "PRIYA SHARMA");
  assert.equal(get(birth, "fatherName"), "RAHUL SHARMA");
  assert.equal(get(birth, "number"), "2019/GHMC/123456");
  assert.equal(get(birth, "issueDate"), "2019-07-20");
  assert.equal(birth.title, "Birth Certificate – AARAV SHARMA");

  const marriage = read(`CERTIFICATE OF MARRIAGE
Registered under the Hindu Marriage Act, 1955
Registration No. HMR/2015/4567
Husband's Name : Rahul Kumar Sharma
Wife's Name : Priya Nair
Date of Marriage : 14 February 2015
Date of Registration : 2nd March 2015
Sub Registrar of Marriages, Hyderabad`);
  assert.equal(marriage.documentType, "marriageCertificate");
  assert.equal(get(marriage, "husband"), "Rahul Kumar Sharma");
  assert.equal(get(marriage, "wife"), "Priya Nair");
  assert.equal(get(marriage, "marriageDate"), "2015-02-14");
  assert.equal(get(marriage, "issueDate"), "2015-03-02");
  assert.equal(get(marriage, "number"), "HMR/2015/4567");
  assert.equal(marriage.title, "Marriage Certificate – Rahul & Priya");
});

test("marksheets and degrees", () => {
  const cbse = read(`CENTRAL BOARD OF SECONDARY EDUCATION
SECONDARY SCHOOL EXAMINATION, 2016
MARKS STATEMENT CUM CERTIFICATE
This is to certify that RAHUL KUMAR SHARMA
Roll No. 1234567
Mother's Name SUNITA SHARMA
Father's Name SURESH KUMAR SHARMA
Date of Birth 15/08/1990
RESULT PASS
Dated : 28-05-2016`);
  assert.equal(cbse.documentType, "marksheet");
  assert.equal(cbse.category, "Education");
  assert.equal(get(cbse, "number"), "1234567");
  assert.equal(get(cbse, "name"), "RAHUL KUMAR SHARMA");
  assert.equal(get(cbse, "issueDate"), "2016-05-28");
  assert.equal(cbse.title, "Class 10 Marksheet");

  const degree = read(`JAWAHARLAL NEHRU TECHNOLOGICAL UNIVERSITY HYDERABAD
Consolidated Grade Sheet
Bachelor of Technology
Name of the Candidate : PRIYA NAIR
Enrolment No : 12345A0501
CGPA 8.4`);
  assert.equal(degree.documentType, "marksheet");
  assert.equal(get(degree, "number"), "12345A0501");
  assert.equal(get(degree, "name"), "PRIYA NAIR");
  assert.equal(degree.title, "Bachelor of Technology Marksheet");
  assert.match(get(degree, "issuer"), /UNIVERSITY/);
});

test("bank statements and utility bills", () => {
  const bank = read(`HDFC BANK LIMITED
Statement of Account
Account Name : RAHUL KUMAR SHARMA
Account No : 50100123456789
IFSC : HDFC0001234
Statement Period : From 01/04/2024 To 30/06/2024
Opening Balance 12,000.00   Closing Balance 15,500.00`);
  assert.equal(bank.documentType, "bankStatement");
  assert.equal(bank.category, "Finance");
  assert.equal(get(bank, "number"), "50100123456789");
  assert.equal(get(bank, "ifsc"), "HDFC0001234");
  assert.equal(get(bank, "period"), "2024-04-01 to 2024-06-30");
  assert.equal(get(bank, "issuer"), "HDFC Bank");
  assert.equal(bank.title, "HDFC Bank Statement");

  const bill = read(`TELANGANA STATE SOUTHERN POWER DISTRIBUTION COMPANY LIMITED
Electricity Bill
Consumer Name : PRIYA NAIR
Service No : 1234567890
Bill Date : 05/11/2026
Due Date : 20/11/2026
Units Consumed : 210
Amount Payable : Rs. 1,450.00`);
  assert.equal(bill.documentType, "utilityBill");
  assert.equal(bill.category, "Property");
  assert.equal(get(bill, "number"), "1234567890");
  assert.equal(get(bill, "issueDate"), "2026-11-05");
  assert.equal(get(bill, "dueDate"), "2026-11-20");
  assert.equal(get(bill, "expiryDate"), undefined);
  assert.equal(get(bill, "amount"), "1,450.00");
  assert.equal(bill.title, "Electricity Bill");
});

test("unknown text is 'other' and empty text warns", () => {
  const other = read("Lorem ipsum dolor sit amet\nShopping list: milk, eggs");
  assert.equal(other.documentType, "other");
  assert.equal(other.category, "Others");
  const empty = read("   ");
  assert.ok(empty.warnings.some((w) => w.includes("Very little text")));
  assert.equal(detectType("").id, "other");
});

test("names are told apart from headings", () => {
  assert.ok(looksLikeName("RAHUL KUMAR SHARMA"));
  assert.ok(!looksLikeName("GOVERNMENT OF INDIA"));
  assert.ok(!looksLikeName("15/08/1990"));
});

test("suggestion for the form", () => {
  const s = toSuggestion(read(PAN_SAMPLES[0]), "local");
  assert.equal(s.title, "PAN Card");
  assert.equal(s.category, "Identity");
  assert.equal(s.number, "ABCPK1234F");
  assert.equal(s.engine, "local");
  assert.equal(s.documentType, "pan");
  assert.equal(s.issueDate, null);
  assert.ok(s.customFields.some((f) => f.name === "Name" && f.value === "RAHUL KUMAR SHARMA" && f.confidence > 0.5));
  assert.ok(!s.customFields.some((f) => ["Document Number", "Issue Date", "Expiry Date"].includes(f.name)));
  assert.ok(s.confidence.overall > 0.7);
  assert.ok(Array.isArray(s.warnings));
});

test("AI answers are validated like local ones", () => {
  const r = fromAi({
    documentType: "pan", title: "PAN Card", category: "Identity",
    fields: [
      { key: "number", label: "PAN", value: "ABCXK1234F", certainty: "high" },
      { key: "name", label: "Name", value: "RAHUL SHARMA", certainty: "high" },
      { key: "dob", label: "DOB", value: "15 Aug 1990", certainty: "medium" },
      { key: "issueDate", label: "Issue", value: "not printed", certainty: "low" },
      { key: "other", label: "Signature", value: "present", certainty: "low" },
    ],
  }, { today: TODAY });
  const number = r.fields.find((f) => f.key === "number");
  assert.equal(number.valid, false);
  assert.ok(number.confidence <= 0.4);
  assert.equal(get(r, "dob"), "1990-08-15");
  assert.equal(get(r, "issueDate"), undefined);
  assert.ok(r.warnings.some((w) => w.includes("doesn't look valid")));
  assert.equal(fromAi({ documentType: "nonsense", title: null, category: "Bad", fields: [] }).documentType, "other");
});

// ---------- Checks ----------

test("names compare allowing initials", () => {
  assert.equal(compareNames("RAHUL KUMAR SHARMA", "Rahul Kumar Sharma"), "same");
  assert.equal(compareNames("RAHUL K SHARMA", "RAHUL KUMAR SHARMA"), "similar");
  assert.equal(compareNames("RAHUL SHARMA", "RAHUL KUMAR SHARMA"), "similar");
  assert.equal(compareNames("SHARMA RAHUL", "RAHUL SHARMA"), "similar");
  assert.equal(compareNames("PRIYA NAIR", "RAHUL SHARMA"), "different");
});

test("checks compare the form, the scan and other documents", () => {
  const analysis = read(PAN_SAMPLES[0]);
  const document = { id: "1", title: "PAN", category: "Finance", number: "ABCPK1234G", issueDate: "2010-01-01", expiryDate: null, customFields: [] };
  const aadhaarAnalysis = { ...read(AADHAAR_SAMPLES[0]), fields: [{ key: "name", value: "RAHUL SHARMA" }, { key: "dob", value: "1990-08-16" }] };
  aadhaarAnalysis.documentType = "aadhaar";
  const others = [
    { id: "2", title: "Aadhaar Card", number: AADHAAR, customFields: [], analysis: aadhaarAnalysis },
    { id: "3", title: "Old PAN", number: "ABCPK1234F", customFields: [], analysis: null },
  ];
  const checks = computeChecks({ document, analysis, others, today: TODAY });
  const ids = checks.map((c) => c.id);
  assert.ok(ids.includes("number-mismatch"));
  assert.ok(ids.includes("number-format")); // saved ABCPK1234G is still a valid PAN
  assert.ok(ids.includes("duplicate-3"));
  assert.ok(ids.includes("name-2"));
  assert.equal(checks.find((c) => c.id === "name-2").severity, "info"); // RAHUL SHARMA vs RAHUL KUMAR SHARMA
  assert.ok(ids.includes("dob-2"));
  assert.ok(ids.includes("category"));
  const mismatch = checks.find((c) => c.id === "number-mismatch");
  assert.ok(!mismatch.detail.includes("ABCPK1"));
  // Most serious first
  const order = ["danger", "warning", "info", "success"];
  assert.deepEqual([...checks].sort((a, b) => order.indexOf(a.severity) - order.indexOf(b.severity)), checks);
});

test("expiry checks and insights", () => {
  const analysis = read(DL_SAMPLES[0]);
  const soon = computeChecks({ document: { number: "MH12 20110012345", category: "Identity", expiryDate: "2027-01-10", customFields: [] }, analysis, today: TODAY });
  assert.equal(soon.find((c) => c.id === "expiry").severity, "warning");
  assert.ok(soon.some((c) => c.id === "number-match"));
  const gone = computeChecks({ document: { number: "x", category: "Identity", expiryDate: "2026-01-01", customFields: [] }, analysis, today: TODAY });
  assert.equal(gone.find((c) => c.id === "expiry").severity, "danger");
  const insights = insightsFor({ document: { expiryDate: "2031-06-20" }, analysis, today: TODAY });
  assert.ok(insights.some((i) => i.title.includes("Driving Licence")));
  assert.ok(insights.some((i) => i.title.startsWith("Valid for about 4 years")));
});

test("image quality warnings", () => {
  assert.equal(qualityWarnings({ width: 2000, height: 1200, sharpness: 300, brightness: 180 }).length, 0);
  assert.equal(qualityWarnings({ width: 300, height: 200, sharpness: 5, brightness: 30 }).length, 3);
});

// ---------- API ----------

let mongo, server, base;
before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri("analysis"));
  await Promise.all([...Object.values(models), DocumentAnalysis].filter((m) => m.init).map((m) => m.init()));
  server = await new Promise((resolve) => { const s = createApp().listen(0, () => resolve(s)); });
  base = `http://localhost:${server.address().port}/api`;
});
after(async () => {
  setOcrOverride(null);
  await shutdownOcr();
  server.close();
  await mongoose.disconnect();
  await mongo.stop();
});

let clients = 0;
function client() {
  let cookie = "";
  const ip = `10.1.0.${++clients}`;
  return async (method, path, body) => {
    const form = body instanceof FormData;
    const res = await fetch(base + path, {
      method,
      headers: { "X-Requested-With": "DigiNest", "X-Forwarded-For": ip, Cookie: cookie, ...(body && !form && { "Content-Type": "application/json" }) },
      body: form ? body : body && JSON.stringify(body),
    });
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0];
    const text = await res.text();
    return { status: res.status, body: text && res.headers.get("content-type")?.includes("json") ? JSON.parse(text) : null };
  };
}

async function newUser(name) {
  const api = client();
  const email = `${name}@test.com`;
  assert.equal((await api("POST", "/auth/register", { name, email, password: "password-1" })).status, 201);
  const token = outbox.findLast((m) => m.to === email).text.match(/#(\S+)/)[1];
  assert.equal((await api("POST", "/auth/verify-email", { token })).status, 204);
  return api;
}

const svgText = (lines) => `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${120 + lines.length * 56}">
<rect width="100%" height="100%" fill="#eef3fb"/>
${lines.map((line, i) => `<text x="40" y="${80 + i * 56}" font-family="Arial" font-size="${i === 0 ? 30 : 28}" font-weight="${i === 0 ? "bold" : "normal"}">${line}</text>`).join("\n")}
</svg>`;
const renderPng = (lines) => sharp(Buffer.from(svgText(lines))).png().toBuffer();

function fileForm(file, name = "scan.png", values) {
  const form = new FormData();
  for (const [key, value] of Object.entries(values || {})) form.set(key, value);
  form.set("file", new Blob([file]), name);
  return form;
}

function detailsForm(values) {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) form.set(key, value);
  return form;
}

async function waitForAnalysis(api, id) {
  for (let i = 0; i < 100; i += 1) {
    const { body } = await api("GET", `/documents/${id}/analysis`);
    if (body.analysis.status !== "pending") return body.analysis;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error("analysis did not finish");
}

test("extract reads a real PAN image with local OCR (end to end)", { timeout: 120_000 }, async () => {
  const api = await newUser("ocr");
  const png = await renderPng(["INCOME TAX DEPARTMENT     GOVT. OF INDIA", "Permanent Account Number Card", "ABCPK1234F", "Name", "RAHUL KUMAR SHARMA", "Father's Name", "SURESH KUMAR SHARMA", "Date of Birth", "15/08/1990"]);
  const { status, body } = await api("POST", "/documents/extract", fileForm(png));
  assert.equal(status, 200);
  const s = body.suggestion;
  assert.equal(s.engine, "local");
  assert.equal(s.documentType, "pan");
  assert.equal(s.number, "ABCPK1234F");
  assert.equal(s.title, "PAN Card");
  assert.ok(s.customFields.some((f) => f.value === "RAHUL KUMAR SHARMA"));
  assert.ok(s.customFields.some((f) => f.value === "1990-08-15"));
  // No consent needed and AI is not used without a key, even when asked
  const asked = await api("POST", "/documents/extract", fileForm(png, "scan.png", { consent: "true" }));
  assert.equal(asked.body.suggestion.engine, "local");
});

test("extract handles a PDF without a text layer, and one with text", async () => {
  const api = await newUser("pdfs");
  const blank = await PDFDocument.create();
  blank.addPage([300, 300]);
  const empty = await api("POST", "/documents/extract", fileForm(Buffer.from(await blank.save()), "scan.pdf"));
  assert.equal(empty.status, 200);
  assert.ok(empty.body.suggestion.warnings.some((w) => w.includes("no text layer")));

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const page = pdf.addPage([600, 400]);
  ["ELECTION COMMISSION OF INDIA", "IDENTITY CARD", "ABC1234567", "Elector's Name : Lakshmi Devi"].forEach((line, i) => page.drawText(line, { x: 40, y: 340 - i * 30, size: 16, font }));
  const typed = await api("POST", "/documents/extract", fileForm(Buffer.from(await pdf.save()), "voter.pdf"));
  assert.equal(typed.body.suggestion.documentType, "voterId");
  assert.equal(typed.body.suggestion.number, "ABC1234567");

  assert.equal((await api("POST", "/documents/extract", new FormData())).status, 400);
});

test("stored analysis: runs after saving, masks numbers, finds problems and re-runs", async () => {
  const api = await newUser("stored");
  const stranger = await newUser("stranger");
  let text = AADHAAR_SAMPLES[0];
  setOcrOverride(() => ({ text, confidence: 92 }));
  const png = await renderPng(["placeholder"]);
  const wrongNumber = aadhaar("98765432101");
  const form = fileForm(png, "aadhaar.png", { title: "Aadhaar", category: "Identity", number: spaced(wrongNumber), issueDate: "2015-01-01", customFields: "[]" });
  const created = await api("POST", "/documents", form);
  assert.equal(created.status, 201);
  const id = created.body.document.id;

  const analysis = await waitForAnalysis(api, id);
  assert.equal(analysis.status, "done");
  assert.equal(analysis.engine, "local");
  assert.equal(analysis.documentType, "aadhaar");
  const number = analysis.fields.find((f) => f.key === "number");
  assert.equal(number.value, `XXXX XXXX ${AADHAAR.slice(-4)}`);
  assert.equal(number.saved, `XXXX XXXX ${wrongNumber.slice(-4)}`);
  assert.equal(number.matches, false);
  assert.ok(!JSON.stringify(analysis).includes(AADHAAR.slice(0, 8)));
  assert.ok(analysis.checks.some((c) => c.id === "number-mismatch" && c.severity === "warning"));
  assert.ok(analysis.insights.length > 0);

  // Stored encrypted
  const record = await DocumentAnalysis.findOne({ documentId: id });
  assert.ok(!record.secret.includes("Priya"));

  // Other users can't see it
  assert.equal((await stranger("GET", `/documents/${id}/analysis`)).status, 404);
  assert.equal((await stranger("POST", `/documents/${id}/analysis`)).status, 404);

  // A second document with the same number is a duplicate
  const second = await api("POST", "/documents", fileForm(png, "copy.png", { title: "Aadhaar copy", category: "Identity", number: spaced(AADHAAR), issueDate: "2016-01-01", customFields: "[]" }));
  const dup = await waitForAnalysis(api, second.body.document.id);
  assert.ok(dup.checks.some((c) => c.id === `duplicate-${id}`));
  assert.ok(dup.checks.some((c) => c.id === "number-match"));

  // Re-run after the scan changes
  text = AADHAAR_SAMPLES[0].replace(spaced(AADHAAR), spaced(wrongNumber));
  const rerun = await api("POST", `/documents/${id}/analysis`, {});
  assert.equal(rerun.status, 202);
  assert.equal(rerun.body.analysis.status, "pending");
  const again = await waitForAnalysis(api, id);
  assert.equal(again.fields.find((f) => f.key === "number").matches, true);

  // Failures are reported, not thrown
  setOcrOverride(() => { throw new Error("boom"); });
  await api("POST", `/documents/${id}/analysis`, {});
  const failed = await waitForAnalysis(api, id);
  assert.equal(failed.status, "failed");
  assert.ok(failed.error);

  // Documents without a file have none; deleting removes the analysis
  setOcrOverride(() => ({ text, confidence: 92 }));
  const plain = await api("POST", "/documents", detailsForm({ title: "Note", category: "Others", number: "1", issueDate: "2020-01-01" }));
  assert.equal((await api("GET", `/documents/${plain.body.document.id}/analysis`)).body.analysis.status, "none");
  assert.equal((await api("POST", `/documents/${plain.body.document.id}/analysis`, {})).status, 400);
  assert.equal((await api("DELETE", `/documents/${second.body.document.id}`)).status, 204);
  assert.equal(await DocumentAnalysis.countDocuments({ documentId: second.body.document.id }), 0);
});

test("replacing the file starts a new analysis", async () => {
  const api = await newUser("replace");
  setOcrOverride(() => ({ text: PAN_SAMPLES[0], confidence: 90 }));
  const png = await renderPng(["one"]);
  const values = { title: "PAN", category: "Identity", number: "ABCPK1234F", issueDate: "2015-01-01", customFields: "[]" };
  const { body } = await api("POST", "/documents", fileForm(png, "pan.png", values));
  const first = await waitForAnalysis(api, body.document.id);
  assert.equal(first.documentType, "pan");

  setOcrOverride(() => ({ text: DL_SAMPLES[1], confidence: 90 }));
  assert.equal((await api("PUT", `/documents/${body.document.id}`, fileForm(await renderPng(["two"]), "dl.png", values))).status, 200);
  const second = await waitForAnalysis(api, body.document.id);
  assert.equal(second.documentType, "drivingLicence");

  // Changing only the details keeps the analysis and updates the checks
  await api("PUT", `/documents/${body.document.id}`, detailsForm({ ...values, number: "DL04 20110149646" }));
  const third = await waitForAnalysis(api, body.document.id);
  assert.equal(third.analysedAt, second.analysedAt);
  assert.ok(third.checks.some((c) => c.id === "number-match"));
});

test("image quality is measured with sharp", async () => {
  const png = await renderPng(["INCOME TAX DEPARTMENT", "ABCPK1234F", "RAHUL KUMAR SHARMA"]);
  const sharpImage = await imageQuality(png);
  const blurry = await imageQuality(await sharp(png).blur(6).toBuffer());
  assert.ok(sharpImage.sharpness > blurry.sharpness);
  assert.ok(blurry.sharpness < 40, `blurry sharpness ${blurry.sharpness}`);
  assert.ok(sharpImage.sharpness >= 40, `sharp sharpness ${sharpImage.sharpness}`);
});
