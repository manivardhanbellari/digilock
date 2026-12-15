import { expect, test } from "vitest";
import { getStatus } from "./documents";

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
