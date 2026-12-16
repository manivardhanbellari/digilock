import { Accessibility, ArrowLeft, ArrowRight, Check, Lock, Plus, Trash2, User, Users } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Photo from "../components/landing/Photo";
import LoadState from "../components/LoadState";
import { documentIcons } from "../components/personalization/icons";
import { Button, inputClass, Notice } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { usePreferences } from "../context/PreferencesContext";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { toast } from "../lib/dialogs";
import { api } from "../services/api";

const STEPS = [
  { id: "welcome", title: "Make it comfortable", description: "Choose your language and text size. You can change these any time.", photo: ["family-call", "A son showing his parents something on his phone", "Set it up so everyone at home can use it, in their own language."] },
  { id: "about", title: "Tell us about you", description: "So we can suggest the right documents and reminders.", photo: ["papers-home", "A young woman sorting papers at home", "Every stage of life comes with its own paperwork."] },
  { id: "household", title: "Your household", description: "We'll suggest documents for the people you look after.", photo: ["family-hero", "Parents with their grown-up children", "Keep your family's documents together, with you in control."] },
  { id: "goals", title: "Anything coming up?", description: "Pick what you're planning. We'll build a checklist for each one.", photo: ["new-home", "A couple relaxing in their new home", "A new home, a wedding, a baby: be ready for the paperwork."] },
  { id: "documents", title: "Which of these do you have?", description: "Tick the ones you have, even if they're not uploaded yet. We'll help you add them.", photo: ["scan-phone", "Photographing a document with a phone", "Adding one takes a minute: snap a photo and we read the details."] },
];
const thisYear = new Date().getFullYear();

function Chip({ selected, onClick, children, icon: Icon }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition ${
        selected
          ? "border-indigo-500 bg-indigo-50 text-indigo-700 shadow-sm dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-200"
          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-slate-600"
      }`}
    >
      {Icon && <Icon size={16} aria-hidden="true" />}
      {children}
      {selected && <Check size={15} aria-hidden="true" />}
    </button>
  );
}

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <span>
        <span className="block font-semibold text-slate-900 dark:text-white">{label}</span>
        {description && <span className="block text-sm text-slate-500 dark:text-slate-400">{description}</span>}
      </span>
      <input type="checkbox" className="h-5 w-5 shrink-0 accent-indigo-600" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

const Label = ({ children }) => <p className="mb-2 text-sm font-semibold text-slate-700 dark:text-slate-200">{children}</p>;

export default function Onboarding() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { language, languages, setLanguage } = useLanguage();
  const { elderMode, setElderMode } = usePreferences();
  const saved = useLoad("/profile");
  const options = useLoad("/profile/options");
  const { busy, error, run } = useAction();
  const [step, setStep] = useState(() => Math.max(0, STEPS.findIndex((s) => s.id === params.get("step"))));
  const [draft, setDraft] = useState(null);
  // Edits start from the saved profile
  const form = draft ?? saved.data?.profile;
  const setForm = (update) => setDraft((current) => update(current ?? saved.data.profile));

  const loading = saved.loading || options.loading;
  const loadError = saved.error || options.error;
  const set = (patch) => setForm((current) => ({ ...current, ...patch }));
  const setHousehold = (patch) => setForm((current) => ({ ...current, household: { ...current.household, ...patch } }));
  const toggleIn = (key, id) => setForm((current) => ({ ...current, [key]: current[key].includes(id) ? current[key].filter((x) => x !== id) : [...current[key], id] }));

  // Each step saves only its own answers
  const payload = () => {
    const id = STEPS[step].id;
    if (id === "about") return { forWhom: form.forWhom, lifeStage: form.lifeStage, state: form.state, birthYear: form.birthYear || null };
    if (id === "household") {
      const children = form.household.children.filter((c) => c.birthYear).map((c) => ({ name: c.name || "", birthYear: Number(c.birthYear) }));
      return { household: { ...form.household, children, dependents: Number(form.household.dependents) || 0 } };
    }
    if (id === "goals") return { goals: form.goals };
    if (id === "documents") return { documentsHave: form.documentsHave, reminderLeadDays: Number(form.reminderLeadDays) };
    return null;
  };

  const next = () => run(async () => {
    const body = payload();
    const last = step === STEPS.length - 1;
    if (body || last) await api.put("/profile", { ...body, ...(last && { completed: true }) });
    if (last) {
      toast(saved.data?.completed ? "Your answers are saved" : "All set! Here's what we suggest for you.");
      navigate("/dashboard", { replace: true });
    } else {
      setStep(step + 1);
      window.scrollTo({ top: 0 });
    }
  });

  const current = STEPS[step];
  const percent = Math.round(((step + 1) / STEPS.length) * 100);
  const firstName = user?.name?.split(" ")[0];

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 sm:py-10 dark:bg-slate-950">
      <div className="mx-auto max-w-2xl lg:max-w-5xl">
        <div className="mb-6 flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300"><Lock size={15} aria-hidden="true" /> DigiNest setup</p>
          <button type="button" onClick={() => navigate("/dashboard")} className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-white hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white">
            {saved.data?.completed ? "Back to dashboard" : "Skip for now"}
          </button>
        </div>

        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start lg:gap-8">
        <div>
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
          <span>Step {step + 1} of {STEPS.length}</span>
          <span>{percent}%</span>
        </div>
        <div className="mb-6 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label="Setup progress">
          <div className="h-full rounded-full bg-indigo-600 transition-all duration-500 dark:bg-indigo-400" style={{ width: `${percent}%` }} />
        </div>

        <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          {step === 0 && firstName && <p className="mb-1 text-sm font-semibold text-indigo-600 dark:text-indigo-300">Welcome, {firstName}!</p>}
          <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">{current.title}</h1>
          <p className="mt-1 text-slate-500 dark:text-slate-400">{current.description}</p>

          <div className="mt-6 space-y-6">
            {loading || loadError ? (
              <LoadState error={loadError} onRetry={() => { saved.reload(); options.reload(); }} rows={4} />
            ) : (
              <>
                {current.id === "welcome" && (
                  <>
                    <div>
                      <Label>Language</Label>
                      <div className="flex flex-wrap gap-2">
                        {languages.map((option) => (
                          <Chip key={option.code} selected={language === option.code} onClick={() => setLanguage(option.code)}>{option.nativeLabel}</Chip>
                        ))}
                      </div>
                    </div>
                    <Toggle checked={elderMode} onChange={setElderMode} label={<span className="inline-flex items-center gap-2"><Accessibility size={18} /> Larger text (elder mode)</span>} description="Bigger text and buttons, easier to read." />
                  </>
                )}

                {current.id === "about" && (
                  <>
                    <div>
                      <Label>Who is this vault for?</Label>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {[["me", "Just me", "My own documents", User], ["family", "Me and my family", "I look after others' documents too", Users]].map(([id, title, hint, Icon]) => (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={form.forWhom === id}
                            onClick={() => set({ forWhom: id })}
                            className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${form.forWhom === id ? "border-indigo-500 bg-indigo-50 dark:border-indigo-400 dark:bg-indigo-950/60" : "border-slate-200 hover:border-slate-300 dark:border-slate-700"}`}
                          >
                            <Icon size={22} className="mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
                            <span>
                              <span className="block font-semibold text-slate-900 dark:text-white">{title}</span>
                              <span className="block text-sm text-slate-500 dark:text-slate-400">{hint}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <Label>What best describes you?</Label>
                      <div className="flex flex-wrap gap-2">
                        {options.data.lifeStages.map((stage) => (
                          <Chip key={stage.id} selected={form.lifeStage === stage.id} onClick={() => set({ lifeStage: form.lifeStage === stage.id ? "" : stage.id })}>{stage.label}</Chip>
                        ))}
                      </div>
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block">
                        <Label>State</Label>
                        <select className={inputClass} value={form.state} onChange={(event) => set({ state: event.target.value })}>
                          <option value="">Choose your state</option>
                          {options.data.states.map((state) => <option key={state}>{state}</option>)}
                        </select>
                      </label>
                      <label className="block">
                        <Label>Year you were born (optional)</Label>
                        <input
                          className={inputClass} type="number" inputMode="numeric" min={thisYear - 120} max={thisYear} placeholder="e.g. 1988"
                          value={form.birthYear || ""} onChange={(event) => set({ birthYear: event.target.value ? Number(event.target.value) : null })}
                        />
                      </label>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Your birth year helps with age-based renewals, such as a driving licence at 40. Everything here is encrypted.</p>
                  </>
                )}

                {current.id === "household" && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Toggle checked={form.household.spouse} onChange={(spouse) => setHousehold({ spouse })} label="Spouse / partner" />
                      <Toggle checked={form.household.parents} onChange={(parents) => setHousehold({ parents })} label="Parents I look after" />
                    </div>
                    <div>
                      <Label>Children</Label>
                      <ul className="space-y-3">
                        {form.household.children.map((child, index) => (
                          <li key={index} className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
                            <label className="min-w-0 flex-1 basis-40">
                              <span className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Name (optional)</span>
                              <input className={inputClass} maxLength={60} value={child.name} onChange={(event) => setHousehold({ children: form.household.children.map((c, i) => (i === index ? { ...c, name: event.target.value } : c)) })} />
                            </label>
                            <label className="w-32">
                              <span className="mb-1 block text-xs font-semibold text-slate-500 dark:text-slate-400">Birth year</span>
                              <input
                                className={inputClass} type="number" inputMode="numeric" required min={thisYear - 120} max={thisYear} value={child.birthYear || ""}
                                onChange={(event) => setHousehold({ children: form.household.children.map((c, i) => (i === index ? { ...c, birthYear: event.target.value ? Number(event.target.value) : "" } : c)) })}
                              />
                            </label>
                            <Button tone="ghost" size="sm" aria-label={`Remove child ${index + 1}`} onClick={() => setHousehold({ children: form.household.children.filter((_, i) => i !== index) })}><Trash2 size={16} /></Button>
                          </li>
                        ))}
                      </ul>
                      {form.household.children.length < 10 && (
                        <Button tone="soft" size="sm" className="mt-3" onClick={() => setHousehold({ children: [...form.household.children, { name: "", birthYear: thisYear }] })}><Plus size={15} /> Add a child</Button>
                      )}
                    </div>
                    <label className="block max-w-xs">
                      <Label>Other people who depend on you</Label>
                      <input className={inputClass} type="number" min={0} max={20} value={form.household.dependents} onChange={(event) => setHousehold({ dependents: event.target.value })} />
                    </label>
                  </>
                )}

                {current.id === "goals" && (
                  <div className="flex flex-wrap gap-2">
                    {options.data.goals.map((goal) => (
                      <Chip key={goal.id} selected={form.goals.includes(goal.id)} onClick={() => toggleIn("goals", goal.id)}>{goal.label}</Chip>
                    ))}
                  </div>
                )}

                {current.id === "documents" && (
                  <>
                    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {options.data.documents.map((doc) => {
                        const Icon = documentIcons[doc.icon] || documentIcons["file-text"];
                        const selected = form.documentsHave.includes(doc.id);
                        return (
                          <li key={doc.id}>
                            <button
                              type="button"
                              aria-pressed={selected}
                              onClick={() => toggleIn("documentsHave", doc.id)}
                              className={`relative flex h-full w-full flex-col items-center gap-2 rounded-xl border p-3 text-center text-sm font-semibold transition ${
                                selected ? "border-indigo-500 bg-indigo-50 text-indigo-800 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-100" : "border-slate-200 text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:text-slate-200"
                              }`}
                            >
                              {selected && <Check size={16} className="absolute right-2 top-2 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />}
                              <Icon size={24} className={selected ? "text-indigo-600 dark:text-indigo-300" : "text-slate-400"} aria-hidden="true" />
                              {doc.label}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                    <label className="block max-w-xs">
                      <Label>Remind me before things expire</Label>
                      <select className={inputClass} value={form.reminderLeadDays} onChange={(event) => set({ reminderLeadDays: Number(event.target.value) })}>
                        {options.data.leadTimes.map((days) => <option key={days} value={days}>{days} days before</option>)}
                      </select>
                    </label>
                  </>
                )}
              </>
            )}
            <Notice>{error}</Notice>
          </div>

          <div className="mt-8 flex items-center justify-between gap-3">
            {step > 0 ? <Button tone="ghost" onClick={() => setStep(step - 1)} disabled={busy}><ArrowLeft size={16} /> Back</Button> : <span />}
            <Button size="lg" onClick={next} loading={busy} disabled={loading || Boolean(loadError)}>
              {step === STEPS.length - 1 ? <>Finish <Check size={16} /></> : <>Next <ArrowRight size={16} /></>}
            </Button>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-slate-500 dark:text-slate-400">Your answers are encrypted and only used to personalise your vault.</p>
        </div>
        <figure key={current.id} className="animate-page-in sticky top-8 mt-6 hidden overflow-hidden rounded-2xl shadow-lg ring-1 ring-slate-200/70 lg:block dark:ring-white/10">
          <div className="aspect-[4/5]">
            <Photo name={current.photo[0]} alt={current.photo[1]} sizes="288px" />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-transparent" />
          <figcaption className="absolute inset-x-0 bottom-0 p-5 text-sm font-medium leading-snug text-white">{current.photo[2]}</figcaption>
        </figure>
        </div>
      </div>
    </div>
  );
}
