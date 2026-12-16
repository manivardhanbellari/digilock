// Helpers for the assistant's Markdown subset (see Markdown.jsx)

// Only paths inside this app, such as /reminders; never other sites or "//host"
export const isInternalLink = (href) => /^\/(?!\/)[\w\-/?=&%.#]*$/.test(href);

// Groups lines into paragraphs and lists
export function parseBlocks(text) {
  const blocks = [];
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd();
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.*)$/);
    const heading = line.match(/^#{1,4}\s+(.*)$/);
    const last = blocks.at(-1);
    if (bullet || numbered) {
      const type = bullet ? "ul" : "ol";
      const item = (bullet || numbered)[1];
      if (last?.type === type) last.items.push(item);
      else blocks.push({ type, items: [item] });
    } else if (!line.trim()) {
      blocks.push({ type: "gap" });
    } else if (heading) {
      blocks.push({ type: "p", lines: [`**${heading[1]}**`] });
    } else if (last?.type === "p") {
      last.lines.push(line);
    } else {
      blocks.push({ type: "p", lines: [line] });
    }
  }
  return blocks.filter((block) => block.type !== "gap");
}

// Text for speaking aloud: no Markdown symbols, link labels only
export const plainText = (text) =>
  text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*|__|[*_#]/g, "")
    .replace(/•+/g, " ending ")
    .replace(/\s+/g, " ")
    .trim();
