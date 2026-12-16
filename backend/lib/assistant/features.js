// Pages the assistant may open, and short how-tos for the app's features.
// Links are internal routes only; the chat renders nothing else as a link.

export const PAGES = {
  dashboard: { to: "/dashboard", label: "Dashboard" },
  documents: { to: "/documents", label: "Documents" },
  add_document: { to: "/documents/add", label: "Add a document" },
  expiring: { to: "/documents?expiry=soon", label: "Expiring documents" },
  checklists: { to: "/checklists", label: "Checklists" },
  reminders: { to: "/reminders", label: "Reminders" },
  history: { to: "/history", label: "Access history" },
  consents: { to: "/consents", label: "Consent requests" },
  family: { to: "/family", label: "Family group" },
  emergency: { to: "/emergency", label: "Emergency access" },
  life_events: { to: "/life-events", label: "Life events" },
  life_graph: { to: "/life-graph", label: "Life graph" },
  mindmap: { to: "/mindmap", label: "Document map" },
  settings: { to: "/settings", label: "Settings" },
  assistant: { to: "/assistant", label: "Assistant" },
};

// Words people use for each page, in English, Hindi and Telugu
export const PAGE_WORDS = [
  ["settings", /settings?|सेटिंग|సెట్టింగ్/i],
  ["reminders", /reminders?|रिमाइंडर|రిమైండర్/i],
  ["history", /access history|history|इतिहास|చరిత్ర/i],
  ["family", /family|परिवार|కుటుంబ/i],
  ["emergency", /emergency|आपात|అత్యవసర/i],
  ["checklists", /checklists?|चेकलिस्ट|చెక్‌లిస్ట్/i],
  ["consents", /consents?|requests?|अनुरोध|అభ్యర్థన/i],
  ["life_events", /life events?|timeline|जीवन घटना|జీవిత సంఘటన/i],
  ["life_graph", /life graph/i],
  ["mindmap", /mind ?map|document map/i],
  ["dashboard", /dashboard|home|डैशबोर्ड|హోమ్/i],
  ["add_document", /add (a )?document|upload/i],
  ["documents", /documents?|vault|दस्तावेज़|పత్రా/i],
];

export const FEATURES = {
  share: {
    title: "Share a document safely",
    steps: [
      "Open the document and choose **Share**.",
      "Tick only the fields the other person needs, such as name and number. Add the file only if they need the scan.",
      "Enter who it is for and why, and pick how long the link works, such as 1 day.",
      "Copy the link and send it. You can see every time it is opened in [Access history](/history), and revoke it at any time.",
    ],
    links: [["documents", "Choose a document"], ["history", "Access history"]],
  },
  upload: {
    title: "Add a document",
    steps: [
      "Go to [Add a document](/documents/add).",
      "Pick the file (PDF or photo) and fill in the title, number and dates. With AI features on, DigiNest can read the details for you to check.",
      "Add an expiry date if it has one, so you get reminders 60, 30 and 7 days before.",
      "Save. The number and file are encrypted.",
    ],
    links: [["add_document", "Add a document"]],
  },
  family: {
    title: "Add family members",
    steps: [
      "Open [Family group](/family) and invite someone by email.",
      "Choose what they may do: **view** your documents, **add** documents to your vault, or **manage** (edit and share).",
      "They accept the invitation after logging in with that email. You can change their role or remove them at any time.",
      "To keep a parent's or child's documents, ask them to invite you with the *add* role, then add documents to their vault.",
    ],
    links: [["family", "Family group"]],
  },
  emergency: {
    title: "Emergency access",
    steps: [
      "In [Emergency access](/emergency), add a trusted person and a waiting period (for example 7 days).",
      "If they request access, you are emailed and can refuse it during the waiting period.",
      "If you don't refuse, they can view (not change) your documents once the wait ends. Every view is logged.",
      "You can also set up an emergency card with blood group, allergies and a contact.",
    ],
    links: [["emergency", "Emergency access"]],
  },
  reminders: {
    title: "Reminders",
    steps: [
      "Documents with an expiry date get reminders automatically.",
      "Add your own in [Reminders](/reminders), or ask me: *Remind me to renew insurance on 5 March*.",
      "Reminder emails can be turned on or off in [Settings](/settings).",
    ],
    links: [["reminders", "Reminders"]],
  },
  checklists: {
    title: "Life-event checklists",
    steps: [
      "Open [Checklists](/checklists) and choose a situation, such as a home loan or a passport application.",
      "Each item is ticked when a matching document is already in your vault, so you see what is missing.",
      "Rules differ between offices and states, so check the official list before you go.",
    ],
    links: [["checklists", "Checklists"]],
  },
  consent: {
    title: "Consent requests",
    steps: [
      "Someone can ask you for a document from [Consent requests](/consents).",
      "You see who is asking, which fields and why, then approve or reject.",
      "Approving creates a time-limited share link that you can revoke.",
    ],
    links: [["consents", "Consent requests"]],
  },
  ai: {
    title: "AI features",
    steps: [
      "AI features are off until you turn them on in [Settings](/settings).",
      "With them on, this assistant uses Anthropic's Claude to understand questions. It only sees masked numbers, never full Aadhaar or PAN numbers.",
      "With them off, the assistant still works on this server with simpler matching.",
    ],
    links: [["settings", "Settings"]],
  },
  privacy: {
    title: "How your data is protected",
    steps: [
      "Document numbers, custom fields, files and chats with me are encrypted at rest.",
      "Share links are time-limited, field-by-field, and every view is logged in [Access history](/history).",
      "You can turn on two-step login and sign out other devices in [Settings](/settings).",
    ],
    links: [["history", "Access history"], ["settings", "Settings"]],
  },
  life_events: {
    title: "Life events",
    steps: [
      "Record events such as a marriage, a new job or a move in [Life events](/life-events), and link the documents that go with them.",
      "The [Life graph](/life-graph) shows them on a timeline.",
    ],
    links: [["life_events", "Life events"]],
  },
  delete: {
    title: "Export or delete your data",
    steps: [
      "In [Settings](/settings) you can download everything as a ZIP file.",
      "You can also delete your account there, which removes your documents, files and chats.",
      "To delete only our chats, use the bin icon next to a chat on the [Assistant](/assistant) page.",
    ],
    links: [["settings", "Settings"]],
  },
};

export const FEATURE_WORDS = [
  ["share", /\bshar(e|ing)\b|\bsend\b|साझा|शेयर|భాగస్వామ్య|షేర్|పంపు/i],
  ["upload", /upload|add (a |my )?(new )?document|scan|अपलोड|దస్తావేజు జోడించు|అప్‌లోడ్/i],
  ["family", /family|member|invite|परिवार|కుటుంబ/i],
  ["emergency", /emergency|something happens|if i die|after (i die|my death)|nominee|आपात|అత్యవసర/i],
  ["reminders", /reminder|notify|alert|रिमाइंडर|రిమైండర్/i],
  ["checklists", /checklist|चेकलिस्ट|చెక్‌లిస్ట్/i],
  ["consent", /consent|request/i],
  ["ai", /\bai\b|claude|artificial|smart/i],
  ["privacy", /privacy|secure|safe|encrypt|security|सुरक्षित|భద్రత/i],
  ["life_events", /life event|timeline|life graph/i],
  ["delete", /delete|export|download (all|everything|my data)|remove (my )?account/i],
];
