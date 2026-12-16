import { Fragment } from "react";
import { Link } from "react-router-dom";
import { isInternalLink, parseBlocks } from "./markdownText";

// Renders the small Markdown subset the assistant uses (bold, italics, lists,
// links to pages of this app) as React elements. Text is never injected as
// HTML, and links to other websites are shown as plain text.
const INLINE = /(\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\s]+\)|_[^_\n]+_|\*[^*\n]+\*)/g;

function Inline({ text, onNavigate }) {
  return text.split(INLINE).map((part, index) => {
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={index} className="font-semibold text-slate-900 dark:text-white">{part.slice(2, -2)}</strong>;
    }
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      return isInternalLink(link[2]) ? (
        <Link key={index} to={link[2]} onClick={onNavigate} className="font-medium text-indigo-600 underline decoration-indigo-300 underline-offset-2 hover:text-indigo-800 dark:text-indigo-300 dark:hover:text-indigo-200">
          {link[1]}
        </Link>
      ) : (
        <Fragment key={index}>{link[1]}</Fragment>
      );
    }
    if (/^(_[^_]+_|\*[^*]+\*)$/.test(part)) return <em key={index}>{part.slice(1, -1)}</em>;
    return <Fragment key={index}>{part}</Fragment>;
  });
}

export default function Markdown({ text, onNavigate }) {
  return (
    <div className="space-y-2">
      {parseBlocks(text).map((block, index) => {
        if (block.type === "p") {
          return (
            <p key={index}>
              {block.lines.map((line, i) => (
                <Fragment key={i}>
                  {i > 0 && <br />}
                  <Inline text={line} onNavigate={onNavigate} />
                </Fragment>
              ))}
            </p>
          );
        }
        const List = block.type;
        return (
          <List key={index} className={`space-y-1 pl-5 ${block.type === "ul" ? "list-disc" : "list-decimal"} marker:text-slate-400`}>
            {block.items.map((item, i) => <li key={i}><Inline text={item} onNavigate={onNavigate} /></li>)}
          </List>
        );
      })}
    </div>
  );
}
