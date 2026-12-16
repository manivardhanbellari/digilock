import { AlarmClock, ExternalLink, FolderOpen, HeartPulse, KeyRound, Printer, RefreshCw, Save, ShieldAlert, Siren, Trash2, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import LoadState from "../components/LoadState";
import { Person, VerifyEmailNotice } from "../components/people/PeopleUi";
import QrCode from "../components/people/QrCode";
import PhotoBanner from "../components/PhotoBanner";
import { Badge, Button, buttonClass, Card, CopyLink, EmptyState, Field, formatTime, formData, Modal, Notice, PageHeader } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { confirmAction, toast } from "../lib/dialogs";
import { api } from "../services/api";

const CARD_FIELDS = [
  ["bloodGroup", "Blood group", "O+", "blood-groups"],
  ["allergies", "Allergies", "Penicillin, peanuts"],
  ["conditions", "Medical conditions", "Asthma, diabetes"],
  ["medicines", "Regular medicines", "Inhaler, 2 puffs as needed"],
  ["contactName", "Emergency contact", "Name and relation"],
  ["contactPhone", "Contact phone", "+91 98765 43210"],
];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const statusBadge = {
  Ready: ["slate", "No request"],
  Waiting: ["amber", "Access requested"],
  Open: ["red", "Has access"],
};
const ownerName = (item) => item.owner?.name || "A deleted account";

export default function Emergency() {
  const verified = Boolean(useAuth().user?.emailVerified);
  const { data, error: loadError, reload } = useLoad("/emergency");
  const { busy, error, run } = useAction();
  const [adding, setAdding] = useState(false);

  const act = async (call, message) => {
    if (await run(call)) {
      toast(message);
      reload();
    }
  };
  const requestAccess = async (item) => {
    const ok = await confirmAction({
      title: `Request emergency access to ${ownerName(item)}'s documents?`,
      message: `They are told straight away and can refuse. If they don't, you can open their documents after ${item.waitDays} day${item.waitDays === 1 ? "" : "s"}.`,
      confirmLabel: "Request access",
      tone: "danger",
    });
    if (ok) act(() => api.post(`/emergency/contacts/${item.id}/request`), "Access requested. They have been told.");
  };
  const refuse = async (contact) => {
    const open = contact.status === "Open";
    const ok = await confirmAction({
      title: open ? `End ${contact.name}'s access?` : `Refuse ${contact.name}'s request?`,
      message: open ? "They can no longer open your documents. They stay your emergency contact and can ask again." : "Their request is cancelled. They stay your emergency contact and can ask again.",
      confirmLabel: open ? "End access" : "Refuse",
      tone: "danger",
    });
    if (ok) act(() => api.post(`/emergency/contacts/${contact.id}/refuse`), open ? "Access ended" : "Request refused");
  };
  const remove = async (contact) => {
    const ok = await confirmAction({ title: `Remove ${contact.name}?`, message: "They will no longer be able to ask for emergency access to your documents.", confirmLabel: "Remove", tone: "danger" });
    if (ok) act(() => api.delete(`/emergency/contacts/${contact.id}`), `${contact.name} removed`);
  };

  const waiting = data?.contacts.filter((contact) => contact.status !== "Ready") || [];

  return (
    <div className="space-y-6">
      <PageHeader icon={Siren} title="Emergency access" description="Choose trusted people who can reach your documents if something happens to you, and keep an emergency card ready for first responders." />
      <PhotoBanner name="elders" alt="An elderly couple smiling together" position="50% 30%" title="Peace of mind for the people who matter">
        Trusted contacts can ask for your documents in an emergency, and you always get time to say no.
      </PhotoBanner>
      <VerifyEmailNotice feature="emergency contacts" />

      {loadError || !data ? <LoadState error={loadError} onRetry={reload} /> : (
        <>
          <Notice>{error}</Notice>

          {waiting.map((contact) => (
            <div key={contact.id} role="alert" className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-red-900 dark:bg-red-950/50">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-600 text-white"><ShieldAlert size={20} /></span>
              <div className="min-w-0 flex-1 text-sm text-red-900 dark:text-red-100">
                <p className="font-semibold">{contact.status === "Open" ? `${contact.name} can open your documents now` : `${contact.name} asked for emergency access`}</p>
                <p className="mt-0.5 text-red-800 dark:text-red-200">
                  {contact.status === "Open" ? `Access opened on ${formatTime(contact.opensAt)}.` : `It opens on ${formatTime(contact.opensAt)} unless you refuse.`}
                </p>
              </div>
              <Button tone="solidDanger" disabled={busy} onClick={() => refuse(contact)}>{contact.status === "Open" ? "End access" : "Refuse request"}</Button>
            </div>
          ))}

          <div className="grid items-start gap-6 xl:grid-cols-2">
            <div className="space-y-6">
              <Card title="Your emergency contacts" description="They can ask for access. You get a waiting period to refuse." action={<Button size="sm" onClick={() => setAdding(true)} disabled={!verified}><UserPlus size={15} /> Add</Button>}>
                {data.contacts.length === 0 ? (
                  <EmptyState icon={UserPlus} image="family-call" title="No emergency contacts" description="Add someone you trust. If they ever need your documents, they ask from their own account and you have time to refuse." action={verified && <Button onClick={() => setAdding(true)}><UserPlus size={16} /> Add contact</Button>} />
                ) : (
                  <ul className="-mx-5 divide-y divide-slate-100 border-t border-slate-100 sm:-mx-6 dark:divide-slate-800 dark:border-slate-800">
                    {data.contacts.map((contact) => (
                      <li key={contact.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                        <div className="min-w-0 flex-1"><Person name={contact.name} detail={contact.email} /></div>
                        <div className="flex flex-wrap items-center gap-2 pl-[3.25rem] sm:pl-0">
                          <Badge tone="slate" icon={AlarmClock}>{contact.waitDays} day wait</Badge>
                          <Badge tone={statusBadge[contact.status][0]}>{statusBadge[contact.status][1]}</Badge>
                          <Button size="sm" tone="danger" disabled={busy} onClick={() => remove(contact)} aria-label={`Remove ${contact.name}`}><Trash2 size={15} /></Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card title="People who trust you" description="You are their emergency contact.">
                {data.trustedBy.length === 0 ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">{verified ? "Nobody has added you as an emergency contact yet." : "Verify your email to see who has added you as an emergency contact."}</p>
                ) : (
                  <ul className="-mx-5 divide-y divide-slate-100 border-t border-slate-100 sm:-mx-6 dark:divide-slate-800 dark:border-slate-800">
                    {data.trustedBy.map((item) => (
                      <li key={item.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:px-6">
                        <div className="min-w-0 flex-1">
                          <Person name={ownerName(item)} detail={item.status === "Waiting" ? `Opens ${formatTime(item.opensAt)} unless they refuse` : item.status === "Open" ? "Access is open" : `${item.waitDays} day waiting period`} />
                        </div>
                        <div className="flex flex-wrap gap-2 pl-[3.25rem] sm:pl-0">
                          {item.status === "Ready" && <Button size="sm" tone="danger" disabled={busy || !verified} onClick={() => requestAccess(item)}><KeyRound size={15} /> Request access</Button>}
                          {item.status === "Waiting" && <Badge tone="amber" icon={AlarmClock}>Waiting</Badge>}
                          {item.status === "Open" && <Link className={buttonClass("primary", "sm")} to={`/documents?owner=${item.ownerId}`}><FolderOpen size={15} /> Open documents</Link>}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            <EmergencyCardEditor card={data.card} cardLink={data.cardLink} onSaved={reload} />
          </div>
        </>
      )}

      {adding && <AddContactModal onClose={() => setAdding(false)} onDone={(name) => { setAdding(false); toast(`${name} added as an emergency contact`); reload(); }} />}
    </div>
  );
}

function AddContactModal({ onClose, onDone }) {
  const { busy, error, run } = useAction();
  const submit = (event) => {
    const values = formData(event);
    run(async () => {
      await api.post("/emergency/contacts", { ...values, waitDays: Number(values.waitDays) });
      onDone(values.name);
    });
  };
  return (
    <Modal title="Add an emergency contact" description="We email them to say they've been chosen. They can ask for access from their own DigiNest account." onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" name="name" required maxLength={100} autoComplete="off" />
        <Field label="Email" name="email" type="email" required autoComplete="off" placeholder="name@example.com" />
        <Field label="Waiting period (days)" name="waitDays" type="number" min={1} max={30} defaultValue={7} required hint="After they ask, you have this long to refuse before their access opens. 1 to 30 days." />
        <Notice>{error}</Notice>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button tone="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}><UserPlus size={16} /> Add contact</Button>
        </div>
      </form>
    </Modal>
  );
}

function EmergencyCardEditor({ card, cardLink, onSaved }) {
  const { busy, error, run } = useAction();
  const [isPublic, setIsPublic] = useState(Boolean(cardLink));
  const [form, setForm] = useState(() => Object.fromEntries(CARD_FIELDS.map(([key]) => [key, card?.[key] || ""])));
  const filled = CARD_FIELDS.filter(([key]) => form[key].trim()).length;

  const put = (publicLink) => api.put("/emergency/card", { ...form, public: publicLink });
  const save = async (event) => {
    event.preventDefault();
    if (cardLink && !isPublic) {
      const ok = await confirmAction({ title: "Turn off the public link?", message: "Anyone who has the link or QR code will no longer be able to open your card. Turning it on again creates a new link.", confirmLabel: "Turn off", tone: "danger" });
      if (!ok) return;
    }
    if (await run(() => put(isPublic))) {
      toast("Emergency card saved");
      onSaved();
    }
  };
  const resetLink = async () => {
    const ok = await confirmAction({ title: "Create a new link?", message: "The current link and QR code stop working. Share or print the new one.", confirmLabel: "Create new link", tone: "danger" });
    if (ok && (await run(async () => {
      await put(false);
      await put(true);
    }))) {
      toast("New link created");
      onSaved();
    }
  };
  const print = () => {
    const win = window.open("", "_blank", "width=420,height=640");
    if (!win) return toast("Allow pop-ups to print the card", "info");
    win.document.title = "Emergency card";
    win.document.body.innerHTML = `<div style="font-family:system-ui,sans-serif;text-align:center;padding:24px">
      <h2 style="margin:0 0 4px">Emergency card</h2><p style="margin:0 0 16px;color:#475569">Scan for medical information</p>
      ${document.getElementById("emergency-qr")?.innerHTML || ""}</div>`;
    win.focus();
    win.print();
  };

  return (
    <Card title="Emergency card" description="Medical details for first responders. Only what you fill in is shown." action={<Badge tone={filled ? "indigo" : "slate"} icon={HeartPulse}>{filled}/{CARD_FIELDS.length}</Badge>}>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {CARD_FIELDS.map(([key, label, placeholder, list]) => (
            <Field key={key} label={label} maxLength={300} placeholder={placeholder} list={list} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} type={key === "contactPhone" ? "tel" : "text"} />
          ))}
        </div>
        <datalist id="blood-groups">{BLOOD_GROUPS.map((item) => <option key={item} value={item} />)}</datalist>

        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
          <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} className="peer sr-only" />
          <span aria-hidden="true" className="relative mt-0.5 h-6 w-11 shrink-0 rounded-full bg-slate-300 transition peer-checked:bg-indigo-600 peer-focus-visible:ring-4 peer-focus-visible:ring-indigo-500/30 dark:bg-slate-700 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
          <span className="text-sm">
            <span className="block font-semibold text-slate-900 dark:text-white">Public link and QR code</span>
            <span className="text-slate-500 dark:text-slate-400">Anyone with the link can see this card without logging in. Your documents stay private.</span>
          </span>
        </label>

        <Notice>{error}</Notice>
        <Button type="submit" loading={busy}><Save size={16} /> Save card</Button>
      </form>

      {cardLink && (
        <div className="mt-6 space-y-4 border-t border-slate-100 pt-6 dark:border-slate-800">
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            <div className="rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-700">
              <QrCode value={cardLink} size={152} label="QR code for your emergency card" className="block" />
              <div id="emergency-qr" hidden><QrCode value={cardLink} size={260} label="Emergency card QR code" /></div>
            </div>
            <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
              <p className="text-sm text-slate-600 dark:text-slate-300">Print the QR code for your wallet, or set it as your phone's lock screen, so responders can scan it.</p>
              <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                <a href={cardLink} target="_blank" rel="noreferrer" className={buttonClass("soft", "sm")}><ExternalLink size={15} /> Preview</a>
                <Button size="sm" tone="outline" onClick={print}><Printer size={15} /> Print QR</Button>
                <Button size="sm" tone="ghost" disabled={busy} onClick={resetLink}><RefreshCw size={15} /> New link</Button>
              </div>
            </div>
          </div>
          <CopyLink link={cardLink} />
        </div>
      )}
    </Card>
  );
}
