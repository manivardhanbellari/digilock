import {
  ArrowRight, BellRing, Check, ChevronDown, Clock3, Download, Eye, FileStack, FileText, Fingerprint, HardDriveDownload, History,
  Inbox, KeyRound, Landmark, Languages, LifeBuoy, ListChecks, Lock, Menu, MonitorSmartphone, QrCode, ScanText, Share2, ShieldCheck,
  Sparkles, Users, X,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import ThemeToggle from "../components/ThemeToggle";
import { buttonClass } from "../components/ui";
import { useAuth } from "../context/AuthContext";

const nav = [["#features", "Features"], ["#how-it-works", "How it works"], ["#security", "Security"], ["#faq", "FAQ"]];

const features = [
  [Lock, "Encrypted document vault", "Store IDs, certificates, policies and scans. Details and files are encrypted before they are saved, and every edit keeps the earlier version."],
  [Share2, "Share only what's needed", "Pick the exact fields to share, set an expiry from 10 minutes to 90 days, and cancel a link at any time."],
  [History, "Access history", "See who opened each link, when and why, and get an email the moment a shared document is viewed."],
  [Inbox, "Consent-based requests", "Ask someone for a document, or approve and reject requests sent to you. Nothing is shared without a yes."],
  [Users, "Family groups", "Invite family with view, add or manage access, and look after a parent's or child's documents in one place."],
  [LifeBuoy, "Emergency access", "Choose trusted contacts who can ask for access, with a waiting period you can refuse, plus a public emergency card with a QR code."],
  [BellRing, "Renewal reminders", "Expiry reminders appear automatically before documents run out, alongside your own deadlines and vaccinations."],
  [ListChecks, "Life events and checklists", "Build a timeline of life moments linked to their documents, and see what's missing for goals like a passport application."],
  [HardDriveDownload, "Offline copies", "Save passphrase-protected copies on your device and open them even without internet."],
];

const steps = [
  [FileStack, "Add your documents", "Type in the details or upload a scan. Optional AI reading can fill in the form for you, only when you ask."],
  [Clock3, "Stay ahead of deadlines", "Your dashboard shows what's expired, what's due soon and who is waiting for your consent."],
  [Share2, "Share with control", "Send a time-limited link with just the fields needed, then watch the access history."],
];

const security = [
  [Lock, "Encrypted at rest", "Document details, files and life events are stored encrypted."],
  [Fingerprint, "Two-step login", "Authenticator app codes with one-time recovery codes."],
  [MonitorSmartphone, "Sessions you control", "See every signed-in device and log any of them out. New-device logins are emailed to you."],
  [KeyRound, "Confirm before sensitive actions", "With two-step login on, sharing and exporting ask for a fresh code."],
  [Download, "Your data, your call", "Export everything you've stored, or delete your account and all its data."],
  [Eye, "No silent sharing", "Every link expires, can be cancelled, and logs each time it's opened."],
];

const faqs = [
  ["Is DigiNest free to use?", "Yes. Create an account with your email and start adding documents straight away."],
  ["Who can see my documents?", "Only you, plus anyone you explicitly give access to: family members you invite, emergency contacts after their waiting period, or people holding a share link you created. Every share link shows only the fields you picked and stops working when it expires or you cancel it."],
  ["What happens when I share a document?", "You choose the recipient, purpose, fields and how long the link works. They open it in a browser without needing an account, and you see each view in your access history."],
  ["Does DigiNest use AI on my documents?", "Only if you turn it on in Settings, and then only when you ask it to read a specific document. It is off by default."],
  ["Can I use it without internet?", "You can save encrypted offline copies of documents on your device. They open with the passphrase you set, even when you're offline."],
  ["Which languages are supported?", "English, Hindi and Telugu. There's also an elder mode with larger text and simpler screens."],
];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-500 text-white shadow-sm"><Landmark size={18} /></span>
      <span className="text-lg font-bold tracking-tight text-slate-950 dark:text-white">DigiNest</span>
    </Link>
  );
}

function SectionHeading({ eyebrow, title, children }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl dark:text-white">{title}</h2>
      {children && <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">{children}</p>}
    </div>
  );
}

// A small, static picture of the app built from HTML so it stays sharp and themes with the page
function ProductPreview() {
  const docs = [
    ["Passport", "Identity", "Expires in 45 days", "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950 dark:text-amber-200 dark:ring-amber-900"],
    ["Driving licence", "Vehicle", "Current", "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-900"],
    ["Health insurance", "Health", "Current", "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950 dark:text-emerald-200 dark:ring-emerald-900"],
    ["Degree certificate", "Education", "No expiry", "bg-slate-100 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"],
  ];
  return (
    <div className="relative mx-auto w-full max-w-xl" aria-hidden="true">
      <div className="absolute -inset-6 rounded-[2rem] bg-gradient-to-tr from-indigo-500/20 via-sky-400/10 to-emerald-400/20 blur-2xl dark:from-indigo-500/25 dark:to-emerald-500/15" />
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <span className="h-2.5 w-2.5 rounded-full bg-red-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          <span className="ml-3 h-5 flex-1 rounded-md bg-slate-100 dark:bg-slate-800" />
        </div>
        <div className="grid grid-cols-[3.25rem_1fr] sm:grid-cols-[9rem_1fr]">
          <div className="space-y-2 border-r border-slate-100 p-3 dark:border-slate-800">
            {[FileText, BellRing, Share2, Users, LifeBuoy].map((Icon, index) => (
              <div key={index} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${index === 0 ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300" : "text-slate-400"}`}>
                <Icon size={14} className="shrink-0" />
                <span className={`hidden h-2 flex-1 rounded sm:block ${index === 0 ? "bg-indigo-200 dark:bg-indigo-800" : "bg-slate-100 dark:bg-slate-800"}`} />
              </div>
            ))}
          </div>
          <div className="min-w-0 space-y-3 p-3 sm:p-4">
            <div className="grid grid-cols-3 gap-2">
              {[["12", "Documents"], ["1", "Need renewal"], ["2", "Active links"]].map(([value, label]) => (
                <div key={label} className="rounded-xl border border-slate-100 p-2.5 dark:border-slate-800">
                  <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">{label}</p>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{value}</p>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-slate-100 dark:border-slate-800">
              {docs.map(([title, category, status, tone]) => (
                <div key={title} className="flex items-center gap-2.5 border-b border-slate-100 px-3 py-2.5 last:border-0 dark:border-slate-800">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><FileText size={13} /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-900 dark:text-white">{title}</span>
                    <span className="block text-[10px] text-slate-500 dark:text-slate-400">{category}</span>
                  </span>
                  <span className={`hidden whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset min-[420px]:inline ${tone}`}>{status}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="absolute -bottom-16 -left-10 hidden w-60 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xl sm:block dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300"><Share2 size={14} /> Share link created</div>
        <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">Passport for visa office</p>
        <div className="mt-2 flex flex-wrap gap-1">
          {["Document Number", "Expiry Date"].map((field) => <span key={field} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">{field}</span>)}
        </div>
        <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400"><Clock3 size={12} /> Expires in 7 days</p>
      </div>
      <div className="absolute -right-2 -top-5 hidden items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 pr-4 shadow-xl sm:flex dark:border-slate-800 dark:bg-slate-900">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-300"><BellRing size={16} /></span>
        <span>
          <span className="block text-xs font-semibold text-slate-900 dark:text-white">Passport expires soon</span>
          <span className="block text-[11px] text-slate-500 dark:text-slate-400">Renew within 45 days</span>
        </span>
      </div>
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const primaryCta = user ? ["/dashboard", "Go to your dashboard"] : ["/register", "Create your free vault"];

  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg dark:border-slate-800/70 dark:bg-slate-950/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white">{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <Link to="/dashboard" className={`${buttonClass("primary", "sm")} hidden sm:inline-flex`}>Dashboard</Link>
            ) : (
              <>
                <Link to="/login" className={`${buttonClass("ghost", "sm")} hidden sm:inline-flex`}>Log in</Link>
                <Link to="/register" className={`${buttonClass("primary", "sm")} hidden sm:inline-flex`}>Get started</Link>
              </>
            )}
            <button
              type="button"
              className="grid h-10 w-10 place-items-center rounded-xl text-slate-700 hover:bg-slate-100 md:hidden dark:text-slate-200 dark:hover:bg-slate-900"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              aria-controls="landing-menu"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav id="landing-menu" aria-label="Main" className="border-t border-slate-200/70 px-4 pb-4 pt-2 md:hidden dark:border-slate-800">
            {nav.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2.5 font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900">{label}</a>
            ))}
            <div className="mt-3 grid grid-cols-2 gap-2">
              {user ? (
                <Link to="/dashboard" className={`${buttonClass()} col-span-2`}>Dashboard</Link>
              ) : (
                <>
                  <Link to="/login" className={buttonClass("outline")}>Log in</Link>
                  <Link to="/register" className={buttonClass()}>Get started</Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.12),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.2),transparent_60%)]" />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(148,163,184,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(148,163,184,0.12)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-4 pb-24 pt-14 sm:px-6 lg:grid-cols-2 lg:pb-32 lg:pt-24">
            <div className="text-center lg:text-left">
              <p className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300">
                <ShieldCheck size={15} /> Private document vault for you and your family
              </p>
              <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:text-6xl dark:text-white">
                Every important document,{" "}
                <span className="bg-gradient-to-r from-indigo-600 to-emerald-500 bg-clip-text text-transparent dark:from-indigo-400 dark:to-emerald-400">safe and ready</span>{" "}
                when you need it.
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-slate-600 lg:mx-0 dark:text-slate-400">
                DigiNest keeps your IDs, certificates, health and finance records encrypted in one place, reminds you before they expire, and lets you share exactly what's needed, for exactly as long as it's needed.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <Link to={primaryCta[0]} className={buttonClass("primary", "lg")}>{primaryCta[1]} <ArrowRight size={18} /></Link>
                {!user && <Link to="/login" className={buttonClass("outline", "lg")}>Log in</Link>}
              </div>
              <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-500 lg:justify-start dark:text-slate-400">
                {["Encrypted storage", "Two-step login", "English, Hindi and Telugu"].map((item) => (
                  <li key={item} className="flex items-center gap-1.5"><Check size={16} className="text-emerald-500" /> {item}</li>
                ))}
              </ul>
            </div>
            <ProductPreview />
          </div>
        </section>

        <section id="features" className="scroll-mt-20 border-t border-slate-200/70 bg-slate-50 py-20 sm:py-28 dark:border-slate-800/70 dark:bg-slate-900/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading eyebrow="Features" title="Everything your paperwork needs">
              From storing a scan to handing a verified copy to an office, DigiNest covers the whole life of a document.
            </SectionHeading>
            <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(([Icon, title, text]) => (
                <div key={title} className="group rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 transition group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-950 dark:text-indigo-300 dark:ring-indigo-900">
                    <Icon size={20} />
                  </span>
                  <h3 className="mt-5 text-base font-semibold text-slate-950 dark:text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{text}</p>
                </div>
              ))}
            </div>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <div className="flex items-start gap-4 rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-300"><ScanText size={20} /></span>
                <div>
                  <h3 className="flex flex-wrap items-center gap-2 font-semibold text-slate-950 dark:text-white">AI document reading <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">Optional</span></h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Upload a scan and let AI fill in the details, or ask questions about a document. Off until you turn it on in Settings.</p>
                </div>
              </div>
              <div className="flex items-start gap-4 rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950 dark:text-blue-300"><Languages size={20} /></span>
                <div>
                  <h3 className="font-semibold text-slate-950 dark:text-white">Made for every generation</h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Use DigiNest in English, Hindi or Telugu, in light or dark mode. Elder mode makes text larger and screens simpler.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading eyebrow="How it works" title="Organised in three steps" />
            <ol className="mt-14 grid gap-8 md:grid-cols-3">
              {steps.map(([Icon, title, text], index) => (
                <li key={title} className="relative text-center md:text-left">
                  {index < steps.length - 1 && <span className="absolute left-20 top-7 hidden h-px w-[calc(100%-4rem)] bg-gradient-to-r from-indigo-200 to-transparent md:block dark:from-indigo-900" aria-hidden="true" />}
                  <div className="mx-auto flex w-fit items-center gap-3 md:mx-0">
                    <span className="grid h-14 w-14 place-items-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25"><Icon size={24} /></span>
                  </div>
                  <p className="mt-5 text-sm font-semibold text-indigo-600 dark:text-indigo-400">Step {index + 1}</p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-950 dark:text-white">{title}</h3>
                  <p className="mx-auto mt-2 max-w-sm text-slate-600 md:mx-0 dark:text-slate-400">{text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="security" className="scroll-mt-20 px-4 sm:px-6">
          <div className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl bg-slate-950 px-6 py-16 text-white sm:px-12 sm:py-20 dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-indigo-600/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-emerald-500/20 blur-3xl" />
            <div className="relative grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:items-center">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wider text-indigo-300">Security and privacy</p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Private by design, not as an afterthought.</h2>
                <p className="mt-4 text-lg text-slate-300">Your documents are only useful if you can trust where they live. DigiNest gives you the controls to decide who sees what, and the records to check it.</p>
                <div className="mt-8 inline-flex items-center gap-3 rounded-2xl bg-white/5 p-3 pr-5 ring-1 ring-white/10">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-slate-900"><QrCode size={20} /></span>
                  <span className="text-sm text-slate-300">Emergency card with a QR code shows only the medical basics you choose.</span>
                </div>
              </div>
              <ul className="grid gap-4 sm:grid-cols-2">
                {security.map(([Icon, title, text]) => (
                  <li key={title} className="rounded-2xl bg-white/5 p-5 ring-1 ring-white/10">
                    <Icon size={20} className="text-indigo-300" />
                    <h3 className="mt-3 font-semibold">{title}</h3>
                    <p className="mt-1 text-sm text-slate-400">{text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="faq" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <SectionHeading eyebrow="FAQ" title="Questions, answered" />
            <div className="mt-12 divide-y divide-slate-200 rounded-2xl border border-slate-200/70 bg-white shadow-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {faqs.map(([question, answer]) => (
                <details key={question} className="group px-5 sm:px-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold text-slate-900 dark:text-white [&::-webkit-details-marker]:hidden">
                    {question}
                    <ChevronDown size={18} className="shrink-0 text-slate-400 transition group-open:rotate-180" />
                  </summary>
                  <p className="pb-5 text-slate-600 dark:text-slate-400">{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-4 pb-20 sm:px-6 sm:pb-28">
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 to-indigo-800 px-6 py-14 text-center text-white shadow-xl shadow-indigo-600/20 sm:px-12">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_0%,rgba(255,255,255,0.18),transparent_45%)]" />
            <Sparkles className="relative mx-auto text-indigo-200" size={28} />
            <h2 className="relative mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{user ? "Your vault is waiting" : "Start organising in minutes"}</h2>
            <p className="relative mx-auto mt-4 max-w-xl text-lg text-indigo-100">
              {user ? "Pick up where you left off." : "Create an account, add your first document, and let DigiNest remind you before anything expires."}
            </p>
            <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link to={primaryCta[0]} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50">
                {primaryCta[1]} <ArrowRight size={18} />
              </Link>
              {!user && <Link to="/login" className="inline-flex items-center justify-center rounded-xl px-6 py-3 font-semibold text-white ring-1 ring-white/40 transition hover:bg-white/10">I already have an account</Link>}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row">
          <div className="flex flex-col items-center gap-2 md:items-start">
            <Logo />
            <p className="text-sm text-slate-500 dark:text-slate-400">A private home for your important documents.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
            {nav.map(([href, label]) => <a key={href} href={href} className="hover:text-slate-900 dark:hover:text-white">{label}</a>)}
            <Link to="/offline" className="hover:text-slate-900 dark:hover:text-white">Offline documents</Link>
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">Log in</Link>
          </nav>
        </div>
        <p className="pb-8 text-center text-xs text-slate-500 dark:text-slate-500">© {new Date().getFullYear()} DigiNest. Privacy first, always.</p>
      </footer>
    </div>
  );
}
