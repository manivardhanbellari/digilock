import { useState } from "react";
import { Link } from "react-router-dom";
import LoadState from "../components/LoadState";
import { Button, buttonClass, Card, CopyLink, Empty, Field, formatTime, formData, Notice, PageHeader } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { api } from "../services/api";

const cardFields = [["bloodGroup", "Blood group"], ["allergies", "Allergies"], ["conditions", "Medical conditions"], ["medicines", "Medicines"], ["contactName", "Emergency contact"], ["contactPhone", "Contact phone"]];

export default function Emergency() {
  const { data, loading, error: loadError, reload } = useLoad("/emergency");
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  if (loading || loadError) return <LoadState error={loadError} />;

  const act = (call) => run(async () => {
    await call();
    reload();
  });
  const addContact = (event) => {
    const form = event.currentTarget;
    const values = formData(event);
    act(async () => {
      await api.post("/emergency/contacts", { ...values, waitDays: Number(values.waitDays) });
      form.reset();
    });
  };
  const saveCard = (event) => {
    const values = formData(event);
    setSaved(false);
    act(async () => {
      await api.put("/emergency/card", { ...values, public: values.public === "on" });
      setSaved(true);
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Emergency access" description="Choose who can open your documents if something happens to you." />
      <Notice>{error}</Notice>

      {data.trustedBy.length > 0 && (
        <Card title="People who trust you">
          <ul className="space-y-3">
            {data.trustedBy.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-3">
                <span>{item.owner?.name || "A deleted account"}. {item.status === "Waiting" ? `Access opens ${formatTime(item.opensAt)} unless they refuse` : `Waiting time: ${item.waitDays} days`}</span>
                {item.status === "Ready" && <Button tone="danger" disabled={busy} onClick={() => window.confirm("Request emergency access? They will be told straight away.") && act(() => api.post(`/emergency/contacts/${item.id}/request`))}>Request access</Button>}
                {item.status === "Open" && <Link className={buttonClass()} to={`/documents?owner=${item.ownerId}`}>Open documents</Link>}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card title="Your emergency contacts">
          <div className="space-y-4">
            {data.contacts.length === 0 && <Empty>No contacts yet</Empty>}
            {data.contacts.map((contact) => (
              <div key={contact.id} className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                <p className="break-all"><b>{contact.name}</b> ({contact.email}), {contact.waitDays} day wait</p>
                {contact.status !== "Ready" && <Notice>{contact.status === "Open" ? "Has access to your documents now." : `Asked for access. It opens ${formatTime(contact.opensAt)}.`}</Notice>}
                <div className="flex flex-wrap gap-2">
                  {contact.status !== "Ready" && <Button disabled={busy} onClick={() => act(() => api.post(`/emergency/contacts/${contact.id}/refuse`))}>{contact.status === "Open" ? "End access" : "Refuse"}</Button>}
                  <Button tone="danger" disabled={busy} onClick={() => act(() => api.delete(`/emergency/contacts/${contact.id}`))}>Remove</Button>
                </div>
              </div>
            ))}
            <form onSubmit={addContact} className="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Field label="Name" name="name" required maxLength={100} />
              <Field label="Email" name="email" type="email" required />
              <Field label="Waiting days before access opens" name="waitDays" type="number" min={1} max={30} defaultValue={7} required hint="You can refuse during this time" />
              <Button type="submit" disabled={busy}>Add contact</Button>
            </form>
          </div>
        </Card>

        <Card title="Emergency card">
          <form onSubmit={saveCard} className="space-y-4">
            {cardFields.map(([key, label]) => <Field key={key} label={label} name={key} maxLength={300} defaultValue={data.card?.[key] || ""} />)}
            <label className="flex gap-3 text-sm"><input type="checkbox" name="public" defaultChecked={Boolean(data.cardLink)} /> Create a link that anyone who has it can open without logging in</label>
            <Button type="submit" disabled={busy}>Save card</Button>
            {saved && <Notice tone="success">Card saved</Notice>}
            {data.cardLink && <CopyLink link={data.cardLink} />}
          </form>
        </Card>
      </div>
    </div>
  );
}
