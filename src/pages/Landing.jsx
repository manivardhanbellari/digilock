import {
  ArrowRight, BadgeCheck, BellRing, Bot, Car, Check, ChevronDown, Clock3, CreditCard, Download, Eye, FileCheck2, FileHeart, FileStack,
  Fingerprint, GraduationCap, HardDriveDownload, HeartPulse, History, Home, IdCard, Inbox, KeyRound, Landmark, Languages,
  LifeBuoy, ListChecks, Lock, Menu, MonitorSmartphone, Plane, QrCode, ScanText, Share2, ShieldCheck, Siren, Sparkles, Users, Vote, X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FloatCard } from "../components/landing/FloatCard";
import HeroVisual from "../components/landing/HeroVisual";
import Photo from "../components/landing/Photo";
import Spotlight from "../components/landing/Spotlight";
import Aurora from "../components/motion/Aurora";
import { Reveal, Stagger } from "../components/motion/Reveal";
import ScanLine from "../components/motion/ScanLine";
import ThemeToggle from "../components/ThemeToggle";
import { buttonClass } from "../components/ui";
import { useAuth } from "../context/AuthContext";

const nav = [["#features", "Features"], ["#how-it-works", "How it works"], ["#security", "Security"], ["#faq", "FAQ"]];

// Our own neutral badge style. Never official emblems or logos: they are trademarks and imply endorsement.
const documentTypes = [
  [IdCard, "Aadhaar", "Identity", "from-orange-400 to-amber-300"], [CreditCard, "PAN card", "Tax", "from-sky-500 to-cyan-400"],
  [Plane, "Passport", "Travel", "from-indigo-600 to-blue-500"], [Car, "Driving licence", "Transport", "from-teal-500 to-emerald-400"],
  [Vote, "Voter ID", "Identity", "from-violet-500 to-fuchsia-400"], [Home, "Property papers", "Property", "from-amber-500 to-yellow-400"],
  [HeartPulse, "Health insurance", "Health", "from-rose-500 to-pink-400"], [GraduationCap, "Degree certificates", "Education", "from-blue-500 to-indigo-400"],
  [FileHeart, "Birth certificate", "Family", "from-pink-500 to-rose-300"], [FileCheck2, "Vehicle RC", "Transport", "from-emerald-500 to-teal-400"],
  [Landmark, "Bank and FD papers", "Finance", "from-slate-600 to-slate-400"], [BadgeCheck, "Ration card", "Household", "from-lime-500 to-green-400"],
];

const moments = [
  ["new-home", "A couple relaxing on the sofa in their new home", "Buying a home", "PAN, salary slips, ITRs and property papers for the loan, ready in one list."],
  ["wedding", "A bride and groom in traditional wedding clothes", "Getting married", "IDs, address and age proof, and photos for the marriage registration."],
  ["newborn", "New parents smiling at their baby", "Welcoming a baby", "Birth certificate, then Aadhaar and vaccinations, with reminders as they grow."],
  ["retired", "A smiling retired couple outdoors", "Retiring", "Pension order, health cover and bank papers, easy to find and easy to share."],
];

const features = [
  [Lock, "Encrypted vault", "IDs, certificates, policies and scans are encrypted before they're saved. Every edit keeps the earlier version."],
  [Share2, "Field-level sharing", "Pick the exact fields to share and how long the link works, from 10 minutes to 90 days. Cancel it any time."],
  [History, "Access history", "See who opened each link, when and why, with an email the moment a shared document is viewed."],
  [Inbox, "Consent requests", "Ask someone for a document, or approve and reject requests sent to you. Nothing moves without a yes."],
  [Users, "Family groups", "Invite family with view, add or manage access, and look after a parent's or child's papers too."],
  [LifeBuoy, "Emergency access", "Trusted contacts can ask for access, with a waiting period you can refuse, plus a QR emergency card."],
  [BellRing, "Renewal reminders", "Reminders arrive before documents expire, alongside your own deadlines and vaccinations."],
  [ListChecks, "Life-event checklists", "See what's ready and what's missing for moments like a passport application, a new job or a move."],
  [ScanText, "Document reading", "Upload a scan and DigiNest reads the details, checks number formats and flags names that don't match."],
  [Bot, "Ask the assistant", "Ask “When does my licence expire?” or “What do I need for a passport?” and get answers from your vault."],
  [HardDriveDownload, "Offline copies", "Save passphrase-protected copies on your device and open them without internet."],
  [Languages, "For every generation", "English, Hindi and Telugu, light and dark mode, and an elder mode with larger text and simpler screens."],
];

const steps = [
  [FileStack, "Add your documents", "Upload a photo or PDF, or type the details in. DigiNest reads the scan and you confirm before anything is saved."],
  [Clock3, "Stay ahead of deadlines", "Your dashboard shows what has expired, what's due soon and who is waiting for your consent."],
  [Share2, "Share with control", "Send a time-limited link with only the fields that are needed, then check the access history."],
];

const security = [
  [Lock, "Encrypted at rest", "Document details, files and life events are stored encrypted."],
  [Fingerprint, "Two-step login", "Authenticator app codes, with one-time recovery codes as a backup."],
  [MonitorSmartphone, "Sessions you control", "See every signed-in device and sign any of them out. New-device logins are emailed to you."],
  [KeyRound, "Confirm sensitive actions", "With two-step login on, sharing and exporting ask for a fresh code."],
  [Download, "Your data, your call", "Export everything you've stored, or delete your account and all of its data."],
  [Eye, "No silent sharing", "Every link expires, can be cancelled, and records each time it's opened."],
];

const stories = [
  ["woman-phone", "A woman in a sari smiling at her phone", "Renewing before it's urgent", "A reminder 90 days before a passport expires leaves time to book an appointment, and the checklist shows which papers to carry."],
  ["man-phone", "A young man smiling while using his phone", "Renting a new flat", "The landlord asks for a PAN number. Share just that one field with a link that stops working in a day."],
  ["family-selfie", "A family taking a selfie together at home", "Keeping a family's papers together", "Parents, children and grandparents in one family group, each with the access that suits them."],
];

const faqs = [
  ["Is DigiNest free to use?", "Yes. Create an account with your email and start adding documents straight away."],
  ["Who can see my documents?", "Only you, plus the people you choose: family members you invite, emergency contacts after their waiting period, or someone holding a share link you created. A share link shows only the fields you picked and stops working when it expires or you cancel it."],
  ["What happens when I share a document?", "You choose the recipient, the purpose, the fields and how long the link works. They open it in a browser without an account, and each view appears in your access history."],
  ["How does document reading work?", "When you upload a scan, DigiNest reads the text on it, suggests the details and checks things like number formats. You review every field before it is saved. Smarter AI reading is optional, off by default, and can be switched on in Settings."],
  ["Can I use it without internet?", "Yes, for documents you've saved as offline copies. They're encrypted on your device and open with the passphrase you set."],
  ["Which languages are supported?", "English, Hindi and Telugu. There's also an elder mode with larger text and simpler screens."],
];

function Logo({ inverted = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-md shadow-indigo-600/25"><Landmark size={18} /></span>
      <span className={`text-lg font-bold tracking-tight ${inverted ? "text-white" : "text-slate-950 dark:text-white"}`}>DigiNest</span>
    </Link>
  );
}

function SectionHeading({ eyebrow, title, children }) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">{eyebrow}</p>
      <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-[2.6rem] sm:leading-[1.15] dark:text-white">{title}</h2>
      {children && <p className="mt-4 text-pretty text-lg text-slate-600 dark:text-slate-300">{children}</p>}
    </Reveal>
  );
}

function useScrolled() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 8);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  return scrolled;
}

export default function Landing() {
  const { user } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const scrolled = useScrolled();
  const primaryCta = user ? ["/dashboard", "Go to your dashboard"] : ["/register", "Create your free vault"];

  return (
    <div className="min-h-screen overflow-x-clip bg-white text-slate-900 dark:bg-[#0b1020] dark:text-slate-100">
      <header className={`fixed inset-x-0 top-0 z-40 transition duration-300 ${scrolled || menuOpen ? "border-b border-slate-200/60 bg-white/75 shadow-sm shadow-slate-900/5 backdrop-blur-xl dark:border-white/10 dark:bg-[#0b1020]/75" : "border-b border-transparent"}`}>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Logo />
          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {nav.map(([href, label]) => (
              <a key={href} href={href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-900/5 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white">{label}</a>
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
              className="grid h-10 w-10 place-items-center rounded-xl text-slate-700 hover:bg-slate-900/5 md:hidden dark:text-slate-200 dark:hover:bg-white/10"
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
          <nav id="landing-menu" aria-label="Main" className="animate-fade-in border-t border-slate-200/70 px-4 pb-4 pt-2 md:hidden dark:border-white/10">
            {nav.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)} className="block rounded-lg px-3 py-2.5 font-medium text-slate-700 hover:bg-slate-900/5 dark:text-slate-200 dark:hover:bg-white/10">{label}</a>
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
        {/* Hero */}
        <section className="relative isolate overflow-hidden bg-[#f5f6fc] dark:bg-[#0b1020]">
          <Aurora variant="hero" grain />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-white dark:to-[#0b1020]" aria-hidden="true" />
          <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-20 pt-28 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-28 lg:pt-36">
            <Stagger step={90} className="text-center lg:text-left">
              <p className="glass mx-auto inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium text-slate-700 lg:mx-0 dark:text-slate-200">
                <ShieldCheck size={15} className="text-indigo-600 dark:text-indigo-300" /> A private vault for your family's paperwork
              </p>
              <h1 className="mt-6 text-balance text-[2.5rem] font-extrabold leading-[1.08] tracking-tight text-slate-950 sm:text-6xl lg:text-[3.7rem] dark:text-white">
                Every important document, <span className="text-gradient-pan">safe and ready</span> when life needs it.
              </h1>
              <p className="mx-auto mt-6 max-w-xl text-pretty text-lg leading-relaxed text-slate-600 lg:mx-0 dark:text-slate-300">
                Keep Aadhaar, PAN, passports, certificates and policies encrypted in one place. DigiNest reminds you before anything expires and shares only what's asked for, for only as long as it's needed.
              </p>
              <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <Link to={primaryCta[0]} className={`${buttonClass("primary", "lg")} group px-6 shadow-lg shadow-indigo-600/30`}>
                  {primaryCta[1]} <ArrowRight size={18} className="transition group-hover:translate-x-0.5" />
                </Link>
                <a href="#how-it-works" className={`${buttonClass("outline", "lg")} glass border-0 px-6`}>See how it works</a>
              </div>
              <ul className="mt-9 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-medium text-slate-600 lg:justify-start dark:text-slate-300">
                {["Encrypted storage", "Two-step login", "English, हिन्दी, తెలుగు"].map((item) => (
                  <li key={item} className="flex items-center gap-1.5"><Check size={16} className="text-emerald-600 dark:text-emerald-400" strokeWidth={3} /> {item}</li>
                ))}
              </ul>
            </Stagger>
            <Reveal delay={200}><HeroVisual /></Reveal>
          </div>
        </section>

        {/* Document types */}
        <section aria-label="Documents we understand" className="relative py-10">
          <p className="text-center text-sm font-medium text-slate-500 dark:text-slate-400">Documents we understand, made for what Indian families keep</p>
          <div className="group relative mt-6 overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
            <ul className="animate-marquee flex w-max gap-4">
              {[...documentTypes, ...documentTypes].map(([Icon, label, kind, tone], index) => (
                <li key={index} aria-hidden={index >= documentTypes.length || undefined} className="w-52 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-white/10 dark:bg-slate-900">
                  <div className={`flex h-9 items-center justify-between bg-gradient-to-r px-3 text-white ${tone}`}>
                    <Icon size={16} aria-hidden="true" />
                    <span className="text-[10px] font-semibold uppercase tracking-wider opacity-90">{kind}</span>
                  </div>
                  <div className="flex items-center gap-2.5 p-3">
                    <span className="h-8 w-7 shrink-0 rounded bg-slate-100 dark:bg-white/10" aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">{label}</span>
                      <span className="mt-1 block h-1.5 w-16 rounded-full bg-slate-200 dark:bg-white/10" aria-hidden="true" />
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Feature spotlights */}
        <section id="features" className="relative isolate scroll-mt-20 overflow-hidden py-20 sm:py-28">
          <Aurora variant="soft" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading eyebrow="Features" title="Less hunting for papers. More time for everything else.">
              From the first scan to handing a copy to an office, DigiNest looks after the whole life of a document.
            </SectionHeading>
            <div className="mt-20 space-y-24 sm:space-y-32">
              <Spotlight
                eyebrow="Your vault"
                title="Snap it once. Find it in seconds."
                text="Photograph a document or upload a PDF. DigiNest reads it, fills in the details for you to check, and keeps it encrypted, searchable and ready."
                points={["Details and files are encrypted before they're saved", "Scans are read for you, and you confirm every field", "Number formats are checked and mismatched names flagged", "Every edit keeps the earlier version"]}
                photo="couple-paperwork"
                alt="A couple smiling while sorting paperwork together at home"
                card={(
                  <FloatCard depth={1.2} className="-bottom-8 right-0 sm:-right-6" cardClassName="w-60 p-2.5">
                    <ScanLine label="Reading PAN card…" className="text-xs [&_[role=status]]:inset-x-2 [&_[role=status]]:bottom-2 [&_[role=status]]:px-2 [&_[role=status]]:py-1.5 [&_[role=status]]:text-xs" />
                  </FloatCard>
                )}
              />
              <Spotlight
                flip
                eyebrow="Sharing"
                title="Share the one detail that's asked for."
                text="When an office, landlord or employer needs a document, send a link with only the fields they need. It stops working when you say so."
                points={["Choose fields, purpose and expiry for every link", "Recipients open it in a browser, no account needed", "Get an email each time a link is viewed", "Cancel any link instantly"]}
                photo="couple-phone"
                alt="A young couple on a sofa looking at a phone together"
                card={(
                  <FloatCard depth={-1.2} delay={1} className="-left-1 -top-6 sm:-left-6" cardClassName="flex items-center gap-3 pr-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"><Eye size={18} /></span>
                    <span>
                      <span className="block text-sm font-semibold">Link opened</span>
                      <span className="block text-xs text-slate-600 dark:text-slate-300">Visa office · today, 2:14 pm</span>
                    </span>
                  </FloatCard>
                )}
              />
              <Spotlight
                portrait
                eyebrow="Family and emergencies"
                title="Look after the people who matter most."
                text="Keep your parents' pension papers, your children's certificates and everyone's health records together, with the right access for each person."
                points={["Family groups with view, add or manage access", "Emergency access for trusted contacts, after a waiting period you can refuse", "A QR emergency card with only the medical basics you choose", "Elder mode with larger text and simpler screens"]}
                photo="elders"
                alt="An elderly couple in traditional clothes smiling together outdoors"
                card={(
                  <FloatCard depth={1.1} delay={2} className="right-0 bottom-10 sm:-right-8" cardClassName="flex items-center gap-3 pr-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"><Siren size={18} /></span>
                    <span>
                      <span className="block text-sm font-semibold">Emergency card</span>
                      <span className="block text-xs text-slate-600 dark:text-slate-300">Blood group, allergies, contacts</span>
                    </span>
                  </FloatCard>
                )}
              />
            </div>
          </div>
        </section>

        {/* Everything else */}
        <section className="relative isolate overflow-hidden border-y border-slate-200/70 bg-slate-50/80 py-20 sm:py-28 dark:border-white/5 dark:bg-white/[0.02]">
          <Aurora variant="subtle" className="rotate-180" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading eyebrow="Everything in one place" title="Thoughtful tools for real paperwork" />
            <Stagger step={50} className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(([Icon, title, text]) => (
                <div key={title} className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-900/5 dark:border-white/10 dark:bg-slate-900/60 dark:hover:border-indigo-500/40">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br from-indigo-50 to-sky-50 text-indigo-600 ring-1 ring-indigo-100 transition duration-300 group-hover:scale-110 group-hover:from-indigo-600 group-hover:to-sky-500 group-hover:text-white group-hover:ring-transparent dark:from-indigo-500/15 dark:to-sky-500/10 dark:text-indigo-300 dark:ring-white/10">
                    <Icon size={20} />
                  </span>
                  <h3 className="mt-5 font-semibold text-slate-950 dark:text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{text}</p>
                </div>
              ))}
            </Stagger>
          </div>
        </section>

        {/* Life moments */}
        <section aria-labelledby="moments-title" className="py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <Reveal className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">Life-event checklists</p>
              <h2 id="moments-title" className="mt-3 text-balance text-3xl font-bold tracking-tight text-slate-950 sm:text-[2.6rem] sm:leading-[1.15] dark:text-white">Ready for life's big moments</h2>
              <p className="mt-4 text-pretty text-lg text-slate-600 dark:text-slate-300">Tell DigiNest what's coming up and it shows which papers you have, which are missing and which need renewing.</p>
            </Reveal>
            <Stagger step={90} className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {moments.map(([photo, alt, title, text]) => (
                <article key={title} className="group relative isolate flex aspect-[4/5] flex-col justify-end overflow-hidden rounded-[1.5rem] shadow-sm ring-1 ring-slate-200/70 sm:aspect-[3/4] dark:ring-white/10">
                  <div className="absolute inset-0 -z-10">
                    <Photo name={photo} alt={alt} sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 90vw" className="transition duration-700 group-hover:scale-105" />
                  </div>
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
                  <div className="p-5 text-white">
                    <h3 className="text-lg font-semibold">{title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-200">{text}</p>
                  </div>
                </article>
              ))}
            </Stagger>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-20 py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading eyebrow="How it works" title="Organised in three simple steps" />
            <Stagger as="ol" step={150} className="relative mt-16 grid gap-12 md:grid-cols-3 md:gap-8">
              {steps.map(([Icon, title, text], index) => (
                <li key={title} className="relative text-center md:text-left">
                  {index < steps.length - 1 && (
                    <span className="absolute left-[4.5rem] right-0 top-8 hidden h-0.5 overflow-hidden rounded-full bg-slate-200 md:block dark:bg-white/10" aria-hidden="true">
                      <span className="step-line block h-full w-full bg-gradient-to-r from-indigo-500 to-sky-400" />
                    </span>
                  )}
                  <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-indigo-600 to-sky-500 text-white shadow-lg shadow-indigo-600/30 md:mx-0">
                    <Icon size={26} />
                    <span className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-white text-xs font-bold text-indigo-700 shadow ring-1 ring-slate-200 dark:bg-slate-900 dark:text-indigo-300 dark:ring-white/10">{index + 1}</span>
                  </span>
                  <h3 className="mt-6 text-lg font-semibold text-slate-950 dark:text-white">{title}</h3>
                  <p className="mx-auto mt-2 max-w-sm text-slate-600 md:mx-0 dark:text-slate-400">{text}</p>
                </li>
              ))}
            </Stagger>
          </div>
        </section>

        {/* Security */}
        <section id="security" className="scroll-mt-20 px-4 sm:px-6">
          <Reveal className="relative isolate mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-[#0b1638] px-6 py-16 text-white sm:px-12 sm:py-20 dark:bg-[#0f1a36] dark:ring-1 dark:ring-white/10">
            <Aurora variant="panel" className="opacity-70" />
            <div className="relative grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:items-center">
              <div>
                <p className="text-sm font-semibold text-indigo-200">Security and privacy</p>
                <h2 className="mt-3 text-balance text-3xl font-bold tracking-tight sm:text-4xl">Private by design, not as an afterthought.</h2>
                <p className="mt-4 text-lg text-slate-200">Documents are only useful if you trust where they live. DigiNest gives you the controls to decide who sees what, and the records to check it.</p>
                <div className="mt-8 inline-flex items-center gap-3 rounded-2xl bg-white/10 p-3 pr-5 ring-1 ring-white/15 backdrop-blur">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-slate-900"><QrCode size={20} /></span>
                  <span className="text-sm text-slate-100">The emergency card's QR code shows only the medical basics you choose.</span>
                </div>
              </div>
              <Stagger as="ul" step={70} className="grid gap-4 sm:grid-cols-2">
                {security.map(([Icon, title, text]) => (
                  <li key={title} className="rounded-2xl bg-white/[0.07] p-5 ring-1 ring-white/10 backdrop-blur transition duration-300 hover:bg-white/[0.11]">
                    <Icon size={20} className="text-sky-300" />
                    <h3 className="mt-3 font-semibold">{title}</h3>
                    <p className="mt-1 text-sm text-slate-300">{text}</p>
                  </li>
                ))}
              </Stagger>
            </div>
          </Reveal>
        </section>

        {/* Use cases */}
        <section className="relative isolate overflow-hidden py-20 sm:py-28">
          <Aurora variant="soft" className="-scale-x-100" />
          <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading eyebrow="Everyday moments" title="What families use DigiNest for">
              A few common situations, and how DigiNest helps with each.
            </SectionHeading>
            <Stagger step={120} className="mt-14 grid gap-6 md:grid-cols-3">
              {stories.map(([photo, alt, title, text]) => (
                <article key={title} className="group overflow-hidden rounded-[1.75rem] border border-slate-200/80 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10 dark:border-white/10 dark:bg-slate-900/60">
                  <div className="aspect-[4/3] overflow-hidden">
                    <Photo name={photo} alt={alt} sizes="(min-width: 768px) 30vw, 90vw" className="transition duration-700 group-hover:scale-105" />
                  </div>
                  <div className="p-6">
                    <h3 className="text-lg font-semibold text-slate-950 dark:text-white">{title}</h3>
                    <p className="mt-2 text-slate-600 dark:text-slate-400">{text}</p>
                  </div>
                </article>
              ))}
            </Stagger>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 pb-20 sm:pb-28">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <SectionHeading eyebrow="FAQ" title="Questions, answered" />
            <Reveal className="mt-12 divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm dark:divide-white/10 dark:border-white/10 dark:bg-slate-900/60">
              {faqs.map(([question, answer]) => (
                <details key={question} className="group px-5 transition-colors open:bg-slate-50/70 sm:px-6 dark:open:bg-white/[0.03]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-semibold text-slate-900 outline-none focus-visible:text-indigo-700 dark:text-white [&::-webkit-details-marker]:hidden">
                    {question}
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 transition duration-300 group-open:rotate-180 group-open:bg-indigo-600 group-open:text-white dark:bg-white/10 dark:text-slate-300">
                      <ChevronDown size={16} />
                    </span>
                  </summary>
                  <p className="animate-fade-in pb-5 pr-10 leading-relaxed text-slate-600 dark:text-slate-400">{answer}</p>
                </details>
              ))}
            </Reveal>
          </div>
        </section>

        {/* Final call to action */}
        <section className="px-4 pb-20 sm:px-6 sm:pb-28">
          <Reveal className="relative isolate mx-auto grid max-w-6xl items-center overflow-hidden rounded-[2rem] bg-indigo-700 text-white shadow-2xl shadow-indigo-700/25 lg:grid-cols-[1.2fr_1fr]">
            <Aurora variant="panel" grain />
            <div className="relative px-6 py-14 text-center sm:px-12 lg:py-20 lg:text-left">
              <Sparkles className="mx-auto text-indigo-100 lg:mx-0" size={28} />
              <h2 className="mt-4 text-balance text-3xl font-bold tracking-tight sm:text-4xl">{user ? "Your vault is waiting" : "Bring your family's papers home"}</h2>
              <p className="mx-auto mt-4 max-w-lg text-lg text-indigo-50 lg:mx-0">
                {user ? "Pick up where you left off." : "Create a free account, add your first document in a minute, and let DigiNest remind you before anything expires."}
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
                <Link to={primaryCta[0]} className="group inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 font-semibold text-indigo-700 shadow-lg shadow-indigo-950/20 transition hover:-translate-y-0.5 hover:bg-indigo-50">
                  {primaryCta[1]} <ArrowRight size={18} className="transition group-hover:translate-x-0.5" />
                </Link>
                {!user && <Link to="/login" className="inline-flex items-center justify-center rounded-xl px-6 py-3 font-semibold text-white ring-1 ring-white/50 transition hover:bg-white/10">I already have an account</Link>}
              </div>
            </div>
            <div className="relative hidden h-full min-h-[22rem] lg:block">
              <Photo name="family-selfie" alt="A family smiling together at home" sizes="28rem" className="absolute inset-0 [mask-image:linear-gradient(to_right,transparent,black_30%)]" />
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 dark:border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 py-10 sm:px-6 md:flex-row">
          <div className="flex flex-col items-center gap-2 md:items-start">
            <Logo />
            <p className="text-sm text-slate-500 dark:text-slate-400">A private home for your family's important documents.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-400">
            {nav.map(([href, label]) => <a key={href} href={href} className="hover:text-slate-900 dark:hover:text-white">{label}</a>)}
            <Link to="/offline" className="hover:text-slate-900 dark:hover:text-white">Offline documents</Link>
            <Link to="/login" className="hover:text-slate-900 dark:hover:text-white">Log in</Link>
          </nav>
        </div>
        <p className="pb-8 text-center text-xs text-slate-500">© {new Date().getFullYear()} DigiNest · Photos from Pexels.</p>
      </footer>
    </div>
  );
}
