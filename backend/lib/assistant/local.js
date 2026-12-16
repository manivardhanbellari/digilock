// The local engine: no API key needed. Recognises what someone asks with
// keywords, regular expressions and fuzzy title matching (English plus basic
// Hindi and Telugu), runs the same tools Claude would, and writes a reply.
import { detectSituation } from "./checklists.js";
import { FEATURE_WORDS, FEATURES, PAGE_WORDS } from "./features.js";
import { answerFor, findTopic, GENERAL_QUESTION, topicById } from "./knowledge.js";
import { firstName, goalQuestion } from "./personal.js";
import { bestDocuments, parseDate, parseLeadTime, parsePeriod, shiftDate, toDateString } from "./text.js";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const formatDay = (date) => {
  const [y, m, d] = date.split("-").map(Number);
  return `${d} ${MONTH_NAMES[m - 1]} ${y}`;
};
const inDays = (days) => (days < 0 ? `${-days} day${days === -1 ? "" : "s"} ago` : days === 0 ? "today" : `in ${days} day${days === 1 ? "" : "s"}`);
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const CAPABILITIES = [
  "Find a document and tell you when it expires",
  "List what is expiring soon",
  "Check what you need for a home loan, passport, marriage, new baby and more",
  "Set reminders (you confirm each one)",
  "Show who opened your documents and what you have shared",
  "Explain how sharing, family access and emergency access work",
];
const STARTERS = ["What's expiring in the next 90 days?", "What do I need for a home loan?", "Who accessed my documents this month?", "How do I share my PAN with my bank?"];

const P = {
  greeting: /^\s*(hi|hello|hey|hii+|namaste|namaskar|good (morning|afternoon|evening)|नमस्ते|नमस्कार|హాయ్|నమస్తే|నమస్కారం)\b[\s!.]*$/i,
  thanks: /^\s*(thanks|thank you|thx|ok(ay)? thanks|great|cool|धन्यवाद|शुक्रिया|ధన్యవాదాలు|థాంక్స్)\b/i,
  help: /^\s*(help|what can you do|who are you|what are you|how can you help|मदद|సహాయం)\b/i,
  emergency: /something happens to me|if i (die|pass away)|after (i die|my death)|who can open my vault|emergency (access|contact)|अगर मुझे कुछ|నాకు ఏదైనా జరిగితే|आपात|అత్యవసర/i,
  familyView: /(family|members?).{0,40}(see|access|view|can)|who can (see|view|access)|shared with.{0,20}(family|members)|परिवार.{0,20}(देख|पहुंच)|కుటుంబ.{0,20}(చూడ|యాక్సెస్)/i,
  mismatch: /mismatch|don'?t match|do not match|not matching|inconsisten|different (name|spelling|date of birth|dob)|name or date.of.birth|बेमेल|సరిపోలని/i,
  remind: /remind me|set (a |up a )?reminder|add (a )?reminder|create (a )?reminder|reminder (to|for)|याद दिला|रिमाइंडर (लगा|सेट|बना)|గుర్తు చేయ|రిమైండర్ (పెట్ట|సెట్)/i,
  access: /who (has |all )?(accessed|opened|viewed|seen|looked|checked|downloaded)|access (history|log)|किसने (देखा|खोला)|ఎవరు (చూశారు|తెరిచారు)/i,
  shares: /(my|active|current|open) (share )?links|what (have|did) i shared?|shared (documents|links)|list (my )?shares|share links/i,
  share: /\bshar(e|ing)\b|\bsend\b|साझा|शेयर|షేర్|పంచుకో|పంపు/i,
  howTo: /how (do|can|to|does|should)|explain|what is|what are|tell me about|कैसे|ఎలా/i,
  navigate: /^(please )?(open|go to|take me to|navigate to|show me the|जाओ|खोलो|తెరువు)\b/i,
  reminders: /\breminders?\b|what('?s| is) due|upcoming|रिमाइंडर|రిమైండర్/i,
  expiry: /expir|valid|renew(al)?|due|end(s|ing)?\b|lapse|समाप्त|एक्सपायर|वैध|గడువు|చెల్లుబాటు/i,
  familyAdd: /\badd\b.{0,30}\b(mother|father|mom|mum|dad|wife|husband|son|daughter|parents?|brother|sister|grand\w+|in-law)('?s)?\b|(माँ|पिता|पत्नी|पति|बेटे|बेटी).{0,20}जोड़|(అమ్మ|నాన్న|భార్య|భర్త).{0,20}జోడించ/i,
  upload: /\b(add|upload|scan|save)\b.{0,20}\b(a |my |new )?(document|file|certificate|card)s?\b|अपलोड|జోడించు/i,
  number: /\bnumber\b|\bno\.?\b|reveal|full|unmask|नंबर|సంఖ్య|నంబర్/i,
  summary: /summar|details|what('?s| is) (in|on)|cover|premium|tell me about|सारांश|వివరాలు/i,
  family: /mother|father|mom|mum|dad|wife|husband|son|daughter|parents?|brother|sister|family|परिवार|माँ|पिता|కుటుంబ|అమ్మ|నాన్న/i,
};

const groupFor = (text) =>
  /renew|expir|insurance|puc|licen[cs]e|passport|नवीनीकरण|రెన్యూ/i.test(text) ? "Renewal"
    : /vaccin|टीका|టీకా/i.test(text) ? "Child Vaccination"
      : /correct|update (my )?(name|address)|सुधार|సవరణ/i.test(text) ? "Correction"
        : /apply|deadline|last date|submit|application|form/i.test(text) ? "Application Deadline"
          : "Personal Event";

function reminderTitle(text, cut) {
  const match = text.match(/(?:remind me|reminder)\s+(?:to|about|of|for)?\s*(.+)/i);
  let title = match ? match[1] : "";
  for (const phrase of cut.filter(Boolean)) title = title.replace(phrase, " ");
  title = title
    .replace(/\b(on|by|before|at|in|from|for)\s*$/i, "")
    .replace(/\b(it|that|this|they)\s+(ends?|expires?|runs out)\b/gi, "")
    .replace(/\b(before|on|by)\s+(the\s+)?(end|expiry)\b.*$/i, "")
    .replace(/\bmy\b/gi, "")
    .replace(/[\s.,!?]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return title ? title[0].toUpperCase() + title.slice(1, 150) : "";
}

const LOAN_TYPES = [
  ["home", /home|housing|house|flat|mortgage|होम|घर|గృహ|ఇంటి/i],
  ["vehicle", /vehicle|car|bike|two.?wheeler|auto|गाड़ी|వాహన|కారు/i],
  ["personal", /personal|पर्सनल|వ్యక్తిగత/i],
  ["education", /education|student|study|college|शिक्षा|విద్య/i],
];
const RECIPIENTS = ["My bank", "My employer", "A family member", "Someone else"];

/**
 * Answers one message. `pending` is the clarifying question asked last time
 * (saved with the conversation), so a short reply such as "In 1 month" is
 * understood as its answer. Returns { text, suggestions, pending }.
 */
export async function localEngine(message, toolbox, { now = new Date(), pending = null, name = "", profile = null } = {}) {
  const text = message.trim();
  const reply = (body, suggestions = [], next = null) => ({ text: body, suggestions, pending: next });
  const pickDocs = async (includeFamily = P.family.test(text)) => bestDocuments(text, await toolbox.documents(includeFamily));

  if (pending) {
    const answered = await answerPending(pending, text, toolbox, now, reply);
    if (answered) return answered;
  }

  if (P.greeting.test(text)) {
    const hello = name ? `Hello ${firstName(name)}!` : "Hello!";
    const goals = (profile?.goals || []).map(goalQuestion).filter(Boolean);
    const soon = (await toolbox.documents()).filter((d) => d.daysLeft !== null && d.daysLeft <= 30).sort((a, b) => a.daysLeft - b.daysLeft)[0];
    const nudge = soon
      ? `\n\nHeads up: your **${soon.title}** ${soon.daysLeft < 0 ? "has expired" : `expires ${inDays(soon.daysLeft)}`}.`
      : goals.length ? "\n\nYou mentioned some plans when you set up your profile, so I can check what you still need for them." : "";
    return reply(
      `${hello} I'm your DigiNest assistant. I can:\n${CAPABILITIES.map((c) => `- ${c}`).join("\n")}${nudge}\n\nWhat would you like to do?`,
      [...(soon ? [`Remind me to renew my ${soon.title} next week`] : []), ...goals.slice(0, 2), ...STARTERS].slice(0, 4),
    );
  }
  if (P.thanks.test(text)) return reply("You're welcome! Anything else I can help with?", STARTERS.slice(0, 2));
  if (P.help.test(text)) return reply(`I answer questions about your own vault. I can:\n${CAPABILITIES.map((c) => `- ${c}`).join("\n")}`, STARTERS);

  if (P.emergency.test(text)) {
    const result = await toolbox.run("family_and_emergency");
    await toolbox.run("explain_feature", { topic: "emergency" });
    const contacts = result.emergency;
    const lead = contacts.length
      ? `**${contacts.map((c) => c.name).join(", ")}** can ask for emergency access. ${contacts.map((c) => `${c.name} waits ${c.waitDays} days`).join("; ")}, and you can refuse during that time.`
      : "You haven't added an emergency contact yet, so **nobody** can open your vault in an emergency.";
    const family = result.family.filter((m) => m.status === "Active");
    const familyLine = family.length ? `\n\nFamily members who can already see your vault: ${family.map((m) => `**${m.name}** (${m.role})`).join(", ")}.` : "";
    return reply(`${lead}${familyLine}\n\nHow it works:\n${FEATURES.emergency.steps.map((s) => `- ${s}`).join("\n")}`, ["Who can see my documents right now?"]);
  }

  if (P.familyView.test(text) && !P.familyAdd.test(text)) {
    const result = await toolbox.run("family_and_emergency");
    if (!result.family.length) {
      await toolbox.run("explain_feature", { topic: "family" });
      return reply("You haven't added anyone to your family group, so **only you** can see your documents (plus anyone you sent a share link to).", ["What have I shared?", "How do I add family members?"]);
    }
    const lines = result.family.map((m) => `- **${m.name}** (${m.relation}): ${result.roles[m.role].toLowerCase()}${m.status === "Invited" ? " — invitation not accepted yet" : ""}`);
    return reply(`These family members can see your vault:\n${lines.join("\n")}\n\nThey see every document in your vault, with full details. Change a role or remove someone in [Family group](/family).`, ["What have I shared?"]);
  }

  if (P.mismatch.test(text)) return mismatches(await toolbox.documents(), reply);

  if (P.remind.test(text)) return proposeReminder(text, toolbox, now, reply);

  const topic = findTopic(text);
  const general = topic && GENERAL_QUESTION.test(text) && !P.share.test(text) && !P.remind.test(text) && !/what (do|documents|papers) (i|we) need|documents? (required|needed)|missing|checklist/i.test(text);
  const situation = detectSituation(text);
  if (situation && !general) return checklistAnswer(situation, toolbox, reply);

  if (/\bloans?\b|ऋण|लोन|రుణ|లోన్/i.test(text) && !general) {
    const type = LOAN_TYPES.find(([, pattern]) => pattern.test(text))?.[0];
    if (type) return loanAnswer(type, toolbox, reply);
    return reply("Which kind of loan is it? The documents differ a lot.", ["Home loan", "Vehicle loan", "Personal loan", "Education loan"], { kind: "loan" });
  }

  if (general) {
    await toolbox.run("knowledge_lookup", { topic: topic.id });
    const mine = bestDocuments(topic.title, await toolbox.documents()).filter((d) => d.expiryDate)[0];
    const yours = mine ? `\n\nYour **${mine.title}** ${mine.daysLeft < 0 ? `expired on ${formatDay(mine.expiryDate)}` : `is valid until ${formatDay(mine.expiryDate)} (${inDays(mine.daysLeft)})`}.` : "";
    if (mine) await toolbox.run("get_document", { id: mine.id });
    return reply(answerFor(topic) + yours, [
      ...(topic.checklist ? [goalQuestion(topic.checklist)] : []),
      ...(mine && mine.daysLeft > 7 ? [`Remind me to renew my ${mine.title} a month before it expires`] : []),
      "What's expiring in the next 90 days?",
    ].slice(0, 3));
  }

  if (P.access.test(text)) {
    const days = parsePeriod(text, now, 30) || 1;
    const period = /this month|इस महीने|ఈ నెల/i.test(text) ? "this month" : `in the last ${plural(days, "day")}`;
    const result = await toolbox.run("access_history", { days: Math.min(365, Math.max(1, days)) });
    if (!result.total) return reply(`Nobody opened your documents or share links ${period}.`, ["What have I shared?"]);
    const people = Object.entries(result.byPerson).map(([who, n]) => `- **${who}**: ${plural(n, "time")}`);
    return reply(`Your documents were opened **${plural(result.total, "time")}** ${period}:\n${people.join("\n")}\n\nSee every entry in [Access history](/history).`, ["What have I shared?"]);
  }

  if (P.shares.test(text)) {
    const activeOnly = /active|current|open/i.test(text);
    const result = await toolbox.run("list_shares", { activeOnly });
    if (!result.count) return reply(activeOnly ? "You have no active share links." : "You haven't shared any documents yet.", ["How do I share a document?"]);
    const active = result.shares.filter((s) => s.status === "Active").length;
    return reply(`You have **${plural(result.count, "share link")}**${activeOnly ? "" : `, ${active} still active`}. Revoke any of them from the document's page.`, ["Who accessed my documents this month?"]);
  }

  if (P.share.test(text)) {
    const docs = (await pickDocs()).filter((d) => d.role === "owner" || d.role === "manage");
    const duration = text.match(/\d+\s*(hour|hr|day)s?/i)?.[0];
    const recipient = text.match(/(?:with|to) (?:my |the |a )?([\p{L} ]{2,30}?)(?: for| only|$|[.,?])/iu)?.[1];
    if (docs.length === 1 || (docs.length > 1 && docs[0].title === docs[1].title)) {
      if (!recipient && !/how/i.test(text)) return reply(`Who are you sharing your **${docs[0].title}** with?`, RECIPIENTS, { kind: "share_recipient", docId: docs[0].id, duration });
      return shareSteps(docs[0], recipient, duration, toolbox, reply);
    }
    const vague = /\b(id|identity|proof|kyc|document|something)\b|पहचान|గుర్తింపు/i.test(text);
    const options = (docs.length ? docs : (await toolbox.documents()).filter((d) => !vague || d.category === "Identity")).slice(0, 4).map((d) => d.title);
    if (!options.length || (!docs.length && !vague && /how|कैसे|ఎలా/i.test(text))) {
      await toolbox.run("explain_feature", { topic: "share" });
      const lead = options.length ? "Here's how to share a document safely:" : "You don't have a document to share yet. Here's how sharing works:";
      return reply(`${lead}\n${FEATURES.share.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`, options.length ? options.slice(0, 2).map((t) => `Share my ${t}`) : ["How do I add a document?"]);
    }
    return reply("Which document would you like to share?", [...new Set(options)], { kind: "share_document", recipient, duration });
  }

  if (P.familyAdd.test(text)) {
    await toolbox.run("explain_feature", { topic: "family" });
    const vaults = toolbox.vaults.filter((v) => v.role === "add" || v.role === "manage");
    const where = vaults.length
      ? `You can already add documents to: ${vaults.map((v) => `[${v.name}'s vault](/documents/add?owner=${v.ownerId})`).join(", ")}.`
      : "Nobody has given you the *add* role on their vault yet. Ask them to invite you from their **Family group** page with the *add* role, then add the document to their vault.";
    return reply(`To keep a family member's document in their own profile:\n${FEATURES.family.steps.map((s) => `- ${s}`).join("\n")}\n\n${where}`, ["Who can see my documents right now?"]);
  }

  const feature = P.howTo.test(text) && FEATURE_WORDS.find(([, pattern]) => pattern.test(text))?.[0];
  if (feature) {
    await toolbox.run("explain_feature", { topic: feature });
    return reply(`**${FEATURES[feature].title}**\n${FEATURES[feature].steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`);
  }

  if (P.navigate.test(text)) {
    const page = PAGE_WORDS.find(([, pattern]) => pattern.test(text))?.[0];
    if (page) {
      const result = await toolbox.run("navigate", { page });
      toolbox.collected.actions.at(-1).auto = true;
      return reply(`Opening **${result.label}**.`);
    }
  }

  if (P.upload.test(text)) {
    await toolbox.run("explain_feature", { topic: "upload" });
    return reply(`**${FEATURES.upload.title}**\n${FEATURES.upload.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`);
  }

  if (P.reminders.test(text) && !P.expiry.test(text)) {
    const result = await toolbox.run("list_reminders");
    if (!result.count) return reply("You have no upcoming reminders.", ["Remind me to renew insurance on 5 March"]);
    const lines = result.reminders.slice(0, 6).map((r) => `- **${r.title}** — ${formatDay(r.date)} (${inDays(r.daysLeft)})`);
    return reply(`You have **${plural(result.count, "reminder")}** coming up:\n${lines.join("\n")}\n\nManage them in [Reminders](/reminders).`);
  }

  const docs = await pickDocs();
  if (P.expiry.test(text) && docs.length) return expiryAnswer(docs.slice(0, 3), toolbox, reply);
  if (P.expiry.test(text) || /what('?s| is) (expiring|coming up)|expiring/i.test(text)) {
    const days = parsePeriod(text, now, 60) || 1;
    const result = await toolbox.run("list_expiring", { days });
    const label = /this month|इस महीने|ఈ నెల/i.test(text) ? "this month" : `in the next ${days} days`;
    if (!result.count) return reply(`Nothing in your vault expires ${label}.`, ["What's expiring in the next 365 days?"]);
    const lines = result.documents.map((d) => `- **${d.title}** — ${d.daysLeft < 0 ? `expired ${formatDay(d.expiryDate)}` : `${formatDay(d.expiryDate)} (${inDays(d.daysLeft)})`}`);
    return reply(`**${plural(result.count, "document")}** ${result.count === 1 ? "needs" : "need"} attention ${label}:\n${lines.join("\n")}`, [`Remind me to renew my ${result.documents[0].title} a week before it expires`]);
  }

  if (docs.length) return documentAnswer(docs.slice(0, 3), text, toolbox, reply);

  const page = PAGE_WORDS.find(([, pattern]) => pattern.test(text))?.[0];
  if (page && text.split(/\s+/).length <= 4) {
    const result = await toolbox.run("navigate", { page });
    return reply(`Here's the **${result.label}** page.`);
  }

  return reply(
    `I can't do that yet, but here's what I can help with:\n${CAPABILITIES.map((c) => `- ${c}`).join("\n")}\n\nTry asking it another way, or pick a suggestion below. Turning on AI features in [Settings](/settings) lets me understand more kinds of questions.`,
    STARTERS,
  );
}

async function expiryAnswer(docs, toolbox, reply) {
  const lines = [];
  const suggestions = [];
  for (const doc of docs) {
    await toolbox.run("get_document", { id: doc.id });
    const whose = doc.owner ? `${doc.owner}'s` : "Your";
    if (doc.daysLeft === null) lines.push(`${whose} **${doc.title}** has no expiry date saved. You can add one by editing it.`);
    else if (doc.daysLeft < 0) {
      lines.push(`${whose} **${doc.title}** **expired on ${formatDay(doc.expiryDate)}** (${inDays(doc.daysLeft)}). Renew it as soon as you can.`);
      suggestions.push(`Remind me to renew my ${doc.title} tomorrow`);
    } else {
      lines.push(`${whose} **${doc.title}** is valid until **${formatDay(doc.expiryDate)}** — that's ${inDays(doc.daysLeft)}.${doc.daysLeft <= 60 ? " Time to plan the renewal." : ""}`);
      if (doc.daysLeft > 7) suggestions.push(`Remind me to renew my ${doc.title} a week before it expires`);
    }
  }
  return reply(lines.join("\n\n"), suggestions.slice(0, 2));
}

async function documentAnswer(docs, text, toolbox, reply) {
  const doc = docs[0];
  const details = await toolbox.run("get_document", { id: doc.id });
  const whose = doc.owner ? `${doc.owner}'s` : "Your";
  if (P.number.test(text) && !P.summary.test(text)) {
    return reply(`${whose} **${doc.title}** number is **${doc.maskedNumber || "not saved"}**. For your safety I only show the last 4 characters. Tap **Show number** on the card to see it in full.`);
  }
  const facts = [
    `- Category: ${doc.category}`,
    doc.maskedNumber && `- Number: ${doc.maskedNumber}`,
    `- Issued: ${formatDay(doc.issueDate)}`,
    doc.expiryDate && `- Expires: ${formatDay(doc.expiryDate)} (${inDays(doc.daysLeft)})`,
    ...details.fields.slice(0, 10).map((f) => `- ${f.name}: ${f.value}`),
  ].filter(Boolean);
  const more = docs.length > 1 ? `\n\nI also found: ${docs.slice(1).map((d) => `**${d.title}**`).join(", ")}.` : "";
  const ai = details.fields.length ? "" : "\n\nOnly the basic details are saved. To summarise the file itself, open the document and use **Ask AI** (turn on AI features in [Settings](/settings) first).";
  return reply(`Here's what's saved for ${whose.toLowerCase() === "your" ? "your" : whose} **${doc.title}**:\n${facts.join("\n")}${ai}${more}`);
}

async function proposeReminder(text, toolbox, now, reply) {
  const lead = parseLeadTime(text);
  const docs = lead || /before (it|the|its)?\s*(ends?|expir)/i.test(text) ? bestDocuments(text, await toolbox.documents()) : [];
  const doc = docs.find((d) => d.expiryDate);
  let date = null;
  let note = "";
  const parsed = lead ? null : parseDate(text, now);
  if (doc && (lead || !parsed)) {
    const days = lead?.days ?? 7;
    date = shiftDate(doc.expiryDate, days);
    const today = toDateString(now);
    if (date < today) {
      note = ` That's already past, so I set it for today.`;
      date = today;
    }
    note = ` Your **${doc.title}** expires on ${formatDay(doc.expiryDate)}, so that's ${formatDay(date)}.${note}`;
    await toolbox.run("get_document", { id: doc.id });
  } else if (parsed) {
    date = parsed.date;
  }
  const title = reminderTitle(text, [parsed?.phrase, lead?.phrase]) || (doc ? `Renew ${doc.title}` : "");
  if (!title) {
    return reply("Sure. What should I remind you about?", ["Renew my insurance", "Renew my passport", "Pay my PUC renewal"], { kind: "reminder_title", date });
  }
  if (!date) {
    return reply(`When should I remind you to **${title.toLowerCase()}**?`, ["In 1 week", "In 1 month", "In 3 months", "Pick a date"], { kind: "reminder_date", title, group: groupFor(text) });
  }
  return finishReminder(toolbox, title, groupFor(`${title} ${text}`), date, note, reply);
}

async function finishReminder(toolbox, title, group, date, note, reply) {
  const result = await toolbox.run("create_reminder", { title, group, date });
  if (result.error) {
    return reply(`I couldn't use that date (${result.error}). When should I remind you?`, ["In 1 week", "In 1 month", "Pick a date"], { kind: "reminder_date", title, group });
  }
  return reply(`Here's the reminder: **${title}** on **${formatDay(date)}**.${note}\n\nPress **Confirm** to save it, or change the date first.`, ["Show my reminders", "What's expiring in the next 90 days?"]);
}

// Understands a reply to the clarifying question asked last time, or returns null
async function answerPending(pending, text, toolbox, now, reply) {
  const short = text.split(/\s+/).length <= 8 && !/\?$/.test(text);
  if (pending.kind === "reminder_date") {
    if (/pick|choose|select|other date|custom/i.test(text)) {
      const date = toDateString(new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()));
      return finishReminder(toolbox, pending.title, pending.group, date, " I've put in a date a month from now; change it on the card.", reply);
    }
    const parsed = parseDate(text, now);
    if (parsed && short) return finishReminder(toolbox, pending.title, pending.group, parsed.date, "", reply);
  }
  if (pending.kind === "reminder_title" && short && !P.remind.test(text)) {
    const title = text.replace(/^(to|about)\s+/i, "").replace(/\bmy\b/gi, "").replace(/\s+/g, " ").trim();
    const capital = title[0].toUpperCase() + title.slice(1, 150);
    if (pending.date) return finishReminder(toolbox, capital, groupFor(title), pending.date, "", reply);
    return reply(`When should I remind you to **${title.toLowerCase()}**?`, ["In 1 week", "In 1 month", "In 3 months", "Pick a date"], { kind: "reminder_date", title: capital, group: groupFor(title) });
  }
  if (pending.kind === "loan") {
    const type = LOAN_TYPES.find(([, pattern]) => pattern.test(text))?.[0];
    if (type) return loanAnswer(type, toolbox, reply);
  }
  if (pending.kind === "share_document" && short) {
    const doc = bestDocuments(text, await toolbox.documents()).find(Boolean);
    if (doc) {
      if (pending.recipient) return shareSteps(doc, pending.recipient, pending.duration, toolbox, reply);
      return reply(`Who are you sharing your **${doc.title}** with?`, RECIPIENTS, { kind: "share_recipient", docId: doc.id, duration: pending.duration });
    }
  }
  if (pending.kind === "share_recipient" && short) {
    const doc = (await toolbox.documents()).find((d) => d.id === pending.docId);
    if (doc) return shareSteps(doc, text.replace(/^(with|to)\s+/i, ""), pending.duration, toolbox, reply);
  }
  return null;
}

async function loanAnswer(type, toolbox, reply) {
  if (type === "home") {
    return checklistAnswer("home_loan", toolbox, reply);
  }
  const topic = topicById(`${type}_loan`);
  await toolbox.run("knowledge_lookup", { topic: topic.id });
  return reply(answerFor(topic), type === "vehicle" ? ["What do I need to buy a vehicle?", "What do I need for a home loan?"] : ["What do I need for a home loan?", "Show my documents"]);
}

async function checklistAnswer(situation, toolbox, reply) {
  const list = await toolbox.run("checklist_for", { situation });
  const missing = list.items.filter((i) => i.state === "missing" && !i.optional).map((i) => i.label);
  const expired = list.items.filter((i) => i.state === "expired").map((i) => `${i.label} (${i.document})`);
  let body = `Here's a typical **${list.title}** checklist. You have **${list.ready} of ${list.total}** documents ready.`;
  if (missing.length) body += `\n\nStill missing:\n${missing.map((m) => `- ${m}`).join("\n")}`;
  if (expired.length) body += `\n\nExpired, renew first:\n${expired.map((m) => `- ${m}`).join("\n")}`;
  if (!missing.length && !expired.length) body += " Everything on the list is in your vault.";
  body += `\n\n_${list.note}_`;
  return reply(body, [missing.length ? "How do I add a document?" : "Who accessed my documents this month?", expired.length ? `Remind me to renew my ${expired[0].replace(/^.*\((.*)\)$/, "$1")} next week` : "What's expiring in the next 90 days?"]);
}

async function shareSteps(doc, recipient, duration, toolbox, reply) {
  await toolbox.run("explain_feature", { topic: "share" });
  await toolbox.run("get_document", { id: doc.id });
  const hours = duration?.match(/(\d+)\s*(hour|hr|day)s?/i);
  const tips = [
    `Open [Share ${doc.title}](/share/${doc.id}).`,
    "Tick only what's needed, such as **Name** and **Document Number**. Leave the file off unless they need the scan.",
    `Enter ${recipient ? `**${recipient.trim()}**` : "who it is for"} and the reason.`,
    `Choose how long the link works${hours ? ` (**${hours[1]} ${hours[2]}${hours[1] === "1" ? "" : "s"}**${/hour|hr/i.test(hours[2]) && Number(hours[1]) <= 24 ? ", so pick 1 day" : ""})` : ", such as 1 day"}.`,
    "Copy the link and send it. Every view shows up in [Access history](/history), and you can revoke it any time.",
  ];
  return reply(`I can't send documents myself, but sharing your **${doc.title}** takes a minute and you stay in control:\n${tips.map((s, i) => `${i + 1}. ${s}`).join("\n")}`, ["What have I shared?", "Who accessed my documents this month?"]);
}

function mismatches(docs, reply) {
  const NAME = /^(full |holder'?s? |applicant'?s? )?name$/i;
  const DOB = /^(dob|d\.o\.b\.?|date of birth|birth ?date)$/i;
  const normalise = (value) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const collect = (pattern) => {
    const values = new Map();
    for (const doc of docs) {
      const field = doc.fields.find((f) => pattern.test(f.name.trim()));
      if (!field) continue;
      const key = normalise(field.value);
      values.set(key, [...(values.get(key) || []), { doc: doc.title, value: field.value }]);
    }
    return values;
  };
  const names = collect(NAME);
  const dobs = collect(DOB);
  const checked = new Set([...names.values(), ...dobs.values()].flat().map((v) => v.doc)).size;
  if (checked < 2) {
    return reply("I can only compare documents that have a saved **Name** or **Date of birth** field, and fewer than two of yours do. Add these as custom fields when you edit a document, and I'll check them.");
  }
  const problems = [];
  for (const [label, values] of [["Name", names], ["Date of birth", dobs]]) {
    if (values.size > 1) problems.push(`**${label}** differs:\n${[...values.values()].map((list) => `- "${list[0].value}" on ${list.map((v) => v.doc).join(", ")}`).join("\n")}`);
  }
  if (!problems.length) return reply(`I compared the saved names and dates of birth on ${plural(checked, "document")} and they all match.`);
  return reply(`I found differences that could cause trouble at an office or bank:\n\n${problems.join("\n\n")}\n\nGet the wrong one corrected at its issuing office so they all match.`, ["Remind me to correct my name next week"]);
}
