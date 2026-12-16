import { describe, expect, it } from "vitest";
import { isInternalLink, parseBlocks, plainText } from "./markdownText";

describe("assistant markdown", () => {
  it("allows only links to pages of this app", () => {
    expect(isInternalLink("/reminders")).toBe(true);
    expect(isInternalLink("/documents/add?owner=abc&x=1")).toBe(true);
    expect(isInternalLink("//evil.com")).toBe(false);
    expect(isInternalLink("https://evil.com")).toBe(false);
    expect(isInternalLink("javascript:alert(1)")).toBe(false);
  });

  it("groups paragraphs and lists", () => {
    const blocks = parseBlocks("Hello **there**\nsecond line\n\n- one\n- two\n1. first\n2. second\n### Title");
    expect(blocks.map((b) => b.type)).toEqual(["p", "ul", "ol", "p"]);
    expect(blocks[0].lines).toEqual(["Hello **there**", "second line"]);
    expect(blocks[1].items).toEqual(["one", "two"]);
    expect(blocks[3].lines).toEqual(["**Title**"]);
  });

  it("makes speakable text", () => {
    expect(plainText("Your **Passport** is in [Documents](/documents). Number ••••1234")).toBe("Your Passport is in Documents. Number ending 1234");
  });
});
