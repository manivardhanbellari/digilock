import { expect, test } from "vitest";
import { checkItems, checklists } from "../data/checklists";
import { maskNumber } from "../services/documents";
import { parseCommand, replyText } from "./commands";

const documents = [
  { id: "1", title: "Passport", status: "Expires in 10 days" },
  { id: "2", title: "PAN Card", status: "No expiry" },
  { id: "3", title: "Driving Licence", status: "Expired" },
];

test.each([
  ["Show my passport", "/documents/1"],
  ["मेरा पासपोर्ट दिखाओ", "/documents/1"],
  ["నా పాస్‌పోర్ట్ చూపించు", "/documents/1"],
  ["share my PAN card", "/share/2"],
  ["मेरा पैन साझा करो", "/share/2"],
  ["open my driving license", "/documents/3"],
  ["Who accessed my PAN?", "/history"],
  ["what expires this month", "/documents?expiry=soon"],
  ["show my reminders", "/reminders"],
  ["నా రిమైండర్లు చూపించు", "/reminders"],
  ["add a document", "/documents/add"],
])("%s opens %s", (text, to) => expect(parseCommand(text, documents).to).toBe(to));

test("elder mode, unknown commands and replies", () => {
  expect(parseCommand("turn on elder mode", []).elder).toBe(true);
  expect(parseCommand("turn elder mode off", []).elder).toBe(false);
  expect(parseCommand("blah", documents).say).toBe("unknown");
  expect(replyText(parseCommand("what expires", documents), "en")).toContain("1 documents");
});

test("numbers are masked except the last four", () => {
  expect(maskNumber("1234-5678-4382")).toBe("XXXX-XXXX-4382");
  expect(maskNumber("M123")).toBe("XXXX"); // too short to show any of it
});

test("checklists report ready, expired and missing", () => {
  const licence = { id: "9", title: "Learner's Licence", status: "Expired" };
  const states = checkItems(checklists.find((list) => list.id === "licence").items, [{ title: "Aadhaar Card", status: "No expiry" }, licence]).map((item) => item.state);
  expect(states).toEqual(["Ready", "Missing", "Ready", "Expired"]);
});
