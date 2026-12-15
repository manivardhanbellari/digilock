import { ArrowLeft, Eye, FilePlus2, Mail, Send, ShieldCheck } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { VerifyEmailNotice } from "../components/people/PeopleUi";
import { Button, buttonClass, Card, DurationOptions, Field, formData, Notice, PageHeader } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { toast } from "../lib/dialogs";
import { api } from "../services/api";

const COMMON_DOCUMENTS = ["Aadhaar Card", "PAN Card", "Passport", "Driving Licence", "Voter ID", "Birth Certificate", "Degree Certificate", "Insurance Policy", "Vehicle RC"];
const COMMON_FIELDS = ["Name, Document Number", "Name, Date of Birth", "Document Number, Expiry Date", "Issue Date, Expiry Date"];

const steps = [
  [Mail, "They get an email", "We tell them who is asking, for what, and why."],
  [ShieldCheck, "They choose", "They pick the exact details to share, or reject the request."],
  [Eye, "You get a link", "It appears under Sent requests and stops working when the time runs out."],
];

export default function CreateRequest() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { busy, error, run } = useAction();

  const submit = (event) => {
    const values = formData(event);
    run(async () => {
      await api.post("/requests", { ...values, minutes: Number(values.minutes) });
      toast(`Request sent to ${values.email}`);
      navigate("/consents?tab=sent");
    });
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link to="/consents?tab=sent" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"><ArrowLeft size={16} /> Data requests</Link>
      <PageHeader icon={FilePlus2} title="Request a document" description="Ask someone for specific details from one of their documents. They decide what to share." />
      <VerifyEmailNotice feature="document requests" />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_18rem]">
        <Card>
          <form onSubmit={submit} className="grid gap-5 md:grid-cols-2">
            <Field label="Their email" name="email" type="email" required autoComplete="off" placeholder="name@example.com" hint="They need a DigiNest account with this email to answer." />
            <Field label="Your name or organisation" name="organization" required maxLength={120} defaultValue={user?.name || ""} hint="Shown to them as who is asking." />
            <Field label="Document" name="document" required maxLength={120} placeholder="PAN Card" list="request-documents" />
            <Field label="Details needed" name="fields" required maxLength={300} placeholder="Name, Document Number" list="request-fields" hint="List only what you really need." />
            <Field label="Purpose" name="purpose" as="textarea" rows={3} required maxLength={300} className="md:col-span-2" placeholder="e.g. KYC verification for opening a savings account" />
            <Field label="Access for" name="minutes" as="select" defaultValue={1440} hint="They can change this when approving."><DurationOptions /></Field>
            <datalist id="request-documents">{COMMON_DOCUMENTS.map((item) => <option key={item} value={item} />)}</datalist>
            <datalist id="request-fields">{COMMON_FIELDS.map((item) => <option key={item} value={item} />)}</datalist>
            <div className="space-y-4 md:col-span-2">
              <Notice>{error}</Notice>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Link to="/consents?tab=sent" className={buttonClass("outline")}>Cancel</Link>
                <Button type="submit" loading={busy} disabled={!user?.emailVerified}><Send size={16} /> Send request</Button>
              </div>
            </div>
          </form>
        </Card>

        <Card title="How it works">
          <ol className="space-y-5">
            {steps.map(([Icon, heading, text], index) => (
              <li key={heading} className="flex gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300"><Icon size={18} /></span>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{index + 1}. {heading}</p>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}
