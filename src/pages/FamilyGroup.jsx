import { Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import LoadState from "../components/LoadState";
import { Button, buttonClass, Card, Empty, Field, formData, Modal, Notice, PageHeader } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { api } from "../services/api";

const roles = [["view", "View documents"], ["add", "View and add"], ["manage", "View, add, edit, share and delete"]];
const RoleOptions = () => roles.map(([value, label]) => <option key={value} value={value}>{label}</option>);
const person = (owner) => (owner ? `${owner.name} (${owner.email})` : "A deleted account");

export default function FamilyGroup() {
  const { data, loading, error: loadError, reload } = useLoad("/family");
  const { busy, error, run } = useAction();
  const [adding, setAdding] = useState(false);
  if (loading || loadError) return <LoadState error={loadError} />;

  const act = (call) => run(async () => {
    await call();
    reload();
  });
  const add = (event) => {
    const values = formData(event);
    act(async () => {
      await api.post("/family", values);
      setAdding(false);
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Family group" description="Let family see or manage your documents. They accept the invitation from their own account.">
        <Button onClick={() => setAdding(true)}><Plus size={18} /> Add family member</Button>
      </PageHeader>
      {!adding && <Notice>{error}</Notice>}

      {data.invitations.map((invite) => (
        <Card key={invite.id} title="Invitation">
          <p>{person(invite.owner)} invited you to their family group.</p>
          <div className="mt-4 flex gap-2"><Button disabled={busy} onClick={() => act(() => api.post(`/family/${invite.id}/accept`))}>Accept</Button><Button tone="soft" disabled={busy} onClick={() => act(() => api.delete(`/family/${invite.id}`))}>Decline</Button></div>
        </Card>
      ))}

      <Card title="People who can see your documents">
        {data.members.length === 0 ? <Empty>You haven't added anyone yet</Empty> : (
          <div className="grid gap-4 md:grid-cols-2">
            {data.members.map((member) => (
              <div key={member.id} className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
                <div><p className="font-bold">{member.name} ({member.relation})</p><p className="break-all text-sm text-slate-500 dark:text-slate-400">{member.email}. {member.status}</p></div>
                <Field label="Permission" as="select" value={member.role} disabled={busy} onChange={(e) => { const role = e.target.value; act(() => api.patch(`/family/${member.id}`, { role })); }}><RoleOptions /></Field>
                <Button tone="danger" disabled={busy} onClick={() => window.confirm(`Remove ${member.name}? They lose access immediately.`) && act(() => api.delete(`/family/${member.id}`))}>Remove</Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {data.joined.length > 0 && (
        <Card title="Family documents you can open">
          <ul className="space-y-3">
            {data.joined.map((link) => (
              <li key={link.id} className="flex flex-wrap items-center justify-between gap-3">
                <span>{person(link.owner)}</span>
                <span className="flex gap-2"><Link className={buttonClass("soft")} to={`/documents?owner=${link.ownerId}`}>Open documents</Link><Button tone="danger" disabled={busy} onClick={() => window.confirm("Leave this family group?") && act(() => api.delete(`/family/${link.id}`))}>Leave</Button></span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {adding && (
        <Modal title="Add family member" onClose={() => setAdding(false)}>
          <form onSubmit={add} className="space-y-4">
            <Field label="Name" name="name" required maxLength={100} />
            <Field label="Email" name="email" type="email" required />
            <Field label="Relation" name="relation" required maxLength={50} />
            <Field label="Permission" name="role" as="select"><RoleOptions /></Field>
            <Notice>{error}</Notice>
            <Button type="submit" disabled={busy}>Send invitation</Button>
          </form>
        </Modal>
      )}
    </div>
  );
}
