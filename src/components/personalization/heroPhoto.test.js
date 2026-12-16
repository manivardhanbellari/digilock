import { describe, expect, it } from "vitest";
import { heroPhoto } from "./heroPhoto";

const now = new Date("2026-06-01");
const profile = (patch) => ({ lifeStage: "", forWhom: "me", household: { spouse: false, parents: false, children: [] }, ...patch });

describe("heroPhoto", () => {
  it("matches an active plan first", () => {
    expect(heroPhoto({ profile: profile({ lifeStage: "retired" }), goalSlug: "marriage", now }).name).toBe("wedding");
  });
  it("uses the household, then the life stage", () => {
    expect(heroPhoto({ profile: profile({ household: { children: [{ birthYear: 2026 }] } }), now }).name).toBe("newborn");
    expect(heroPhoto({ profile: profile({ lifeStage: "retired" }), now }).name).toBe("retired");
    expect(heroPhoto({ profile: profile({ lifeStage: "student" }), now }).name).toBe("graduate");
    expect(heroPhoto({ profile: profile({ lifeStage: "working" }), now }).name).toBe("professional");
  });
  it("has a friendly default with alt text", () => {
    expect(heroPhoto({ now })).toEqual({ name: "woman-phone", alt: expect.any(String) });
  });
});
