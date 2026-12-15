import { expect, test } from "vitest";
import { daysUntil, getStatus, maskNumber, toViewDocument } from "./documents";

const now = new Date(2026, 0, 10, 23, 30);

test.each([
  [null, "No expiry"],
  ["2026-01-09", "Expired"],
  ["2026-01-10", "Expires today"],
  ["2026-01-11", "Expires in 1 day"],
  ["2026-03-11", "Expires in 60 days"],
  ["2026-03-12", "Current"],
])("status for expiry date %s is %s", (expiryDate, status) => {
  expect(getStatus(expiryDate, now)).toBe(status);
});

test("daysUntil counts calendar days", () => {
  expect(daysUntil("2026-01-20", now)).toBe(10);
  expect(daysUntil("2026-01-01", now)).toBe(-9);
});

test("maskNumber keeps the last four characters", () => {
  expect(maskNumber("AB12345678")).toBe("XXXXXX5678");
});

test("toViewDocument lists shareable fields with the server's names", () => {
  const view = toViewDocument({ number: "P1", issueDate: "2020-01-01", expiryDate: null, customFields: [{ name: "Holder", value: "A" }] });
  expect(view.fields).toEqual({ Holder: "A", "Document Number": "P1", "Issue Date": "2020-01-01", "Expiry Date": "No expiry" });
  expect(view.status).toBe("No expiry");
});
