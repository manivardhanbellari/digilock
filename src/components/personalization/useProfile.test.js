import { describe, expect, it } from "vitest";
import { householdPhrase } from "./useProfile";

const profile = (household = {}, forWhom = "me") => ({ forWhom, household: { spouse: false, children: [], parents: false, dependents: 0, ...household } });

describe("householdPhrase", () => {
  it("describes who the vault looks after", () => {
    expect(householdPhrase(null)).toBe("you");
    expect(householdPhrase(profile())).toBe("you");
    expect(householdPhrase(profile({}, "family"))).toBe("you and your family");
    expect(householdPhrase(profile({ spouse: true }))).toBe("you and your spouse");
    expect(householdPhrase(profile({ children: [{ birthYear: 2020 }] }))).toBe("you and your child");
    expect(householdPhrase(profile({ children: [{ birthYear: 2020 }, { birthYear: 2022 }] }))).toBe("you and your 2 children");
    expect(householdPhrase(profile({ spouse: true, children: [{ birthYear: 2020 }, { birthYear: 2022 }] }))).toBe("you, your spouse and your 2 children");
    expect(householdPhrase(profile({ spouse: true, parents: true, children: [{ birthYear: 2020 }] }))).toBe("you and your family");
  });
});
