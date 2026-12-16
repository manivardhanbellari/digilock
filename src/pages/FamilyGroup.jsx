import { Check, Eye, FilePlus2, FolderOpen, LogOut, MailPlus, Pencil, Trash2, UserPlus, Users, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import LoadState from "../components/LoadState";
import { Avatar, Person, VerifyEmailNotice } from "../components/people/PeopleUi";
import PhotoBanner from "../components/PhotoBanner";
import { Badge, Button, buttonClass, Card, EmptyState, Field, formData, inputClass, Modal, Notice, PageHeader } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { useAction } from "../hooks/useAction";
import { useLoad } from "../hooks/useLoad";
import { confirmAction, toast } from "../lib/dialogs";
import { api } from "../services/api";

const ROLES = [
  ["view", "Can view", Eye, "Open documents and files."],
  ["add", "Can add", FilePlus2, "View, and add new documents."],
  ["manage", "Can manage", Pencil, "View, add, edit, share and delete documents."],
];
const roleLabel = (role) => ROLES.find(([value]) => value === role)?.[1] || role;
const roleTones = { view: "slate", add: "blue", manage: "purple" };
const RELATIONS = ["Spouse", "Mother", "Father", "Son", "Daughter", "Brother", "Sister", "Grandparent", "Guardian", "Other"];
const ListHeader = ({ title, description }) => (
  <div className="p-5 sm:px-6">
    <h2 className="text-lg font-semibold text-slate-950 dark:text-white">{title}</h2>
    <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>
  </div>
);
const ownerName = (owner) => owner?.name || "A deleted account";

export default function FamilyGroup() {
  const verified = Boolean(useAuth().user?.emailVerified);
  const { data, error: loadError, reload } = useLoad("/family");
  const { busy, error, run } = useAction();
  const [adding, setAdding] = useState(false);

  const act = async (call, message) => {
    if (await run(call)) {
      toast(message);
      reload();
    }
  };
  const accept = (invite) => act(() => api.post(`/family/${invite.id}/accept`), `You joined ${ownerName(invite.owner)}'s family group`);
  const decline = async (invite) => {
    if (await confirmAction({ title: "Decline invitation?", message: `${ownerName(invite.owner)} can invite you again later.`, confirmLabel: "Decline", tone: "danger" })) {
      act(() => api.delete(`/family/${invite.id}`), "Invitation declined");
    }
  };
  const changeRole = (member, role) => act(() => api.patch(`/family/${member.id}`, { role }), `${member.name} now ${roleLabel(role).toLowerCase()}`);
  const remove = async (member) => {
    const pending = member.status === "Invited";
    const ok = await confirmAction({
      title: pending ? `Cancel invitation for ${member.name}?` : `Remove ${member.name}?`,
      message: pending ? "The invitation link in their email will stop working." : "They lose access to your documents immediately.",
      confirmLabel: pending ? "Cancel invitation" : "Remove",
      tone: "danger",
    });
    if (ok) act(() => api.delete(`/family/${member.id}`), pending ? "Invitation cancelled" : `${member.name} removed`);
  };
  const leave = async (link) => {
    const ok = await confirmAction({ title: `Leave ${ownerName(link.owner)}'s family group?`, message: "You will no longer be able to open their documents. They would have to invite you again.", confirmLabel: "Leave", tone: "danger" });
    if (ok) act(() => api.delete(`/family/${link.id}`), "You left the family group");
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={Users} title="Family group" description="Let family members see or manage your documents, and open the documents families have shared with you.">
        <Button onClick={() => setAdding(true)} disabled={!verified}><UserPlus size={18} /> Invite member</Button>
      </PageHeader>
      <PhotoBanner name="family-hero" alt="Parents with their grown-up children" title="Your family's papers, together">
        Everyone keeps their own vault. You decide who can see or manage yours.
      </PhotoBanner>
      <VerifyEmailNotice feature="family groups" />

      {loadError || !data ? <LoadState error={loadError} onRetry={reload} /> : (
        <>
          <Notice>{error}</Notice>

          {data.invitations.length > 0 && (
            <section aria-label="Invitations" className="space-y-3">
              {data.invitations.map((invite) => (
                <div key={invite.id} className="flex flex-col gap-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 sm:flex-row sm:items-center sm:p-5 dark:border-indigo-900 dark:bg-indigo-950/40">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white"><MailPlus size={20} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 dark:text-white">{ownerName(invite.owner)} invited you to their family group</p>
                    <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-300">
                      As their {invite.relation.toLowerCase()} · you'll be able to {ROLES.find(([value]) => value === invite.role)?.[3].toLowerCase()}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button tone="outline" disabled={busy} onClick={() => decline(invite)}><X size={16} /> Decline</Button>
                    <Button disabled={busy || !verified} onClick={() => accept(invite)}><Check size={16} /> Accept</Button>
                  </div>
                </div>
              ))}
            </section>
          )}

          <div className="grid items-start gap-6 lg:grid-cols-[1fr_20rem]">
            <div className="space-y-6">
              <Card padded={false}>
                <ListHeader title="Your family group" description="People who can open your documents." />
                {data.members.length === 0 ? (
                  <EmptyState className="m-4 sm:m-6" icon={UserPlus} image={["family-selfie", "elders", "couple-phone"]} title="No family members yet" description="Invite someone by email. They accept from their own DigiNest account, and you decide what they can do." action={verified && <Button onClick={() => setAdding(true)}><UserPlus size={16} /> Invite member</Button>} />
                ) : (
                  <ul className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                    {data.members.map((member) => (
                      <li key={member.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-6">
                        <div className="min-w-0 flex-1"><Person name={member.name} detail={`${member.relation} · ${member.email}`} /></div>
                        <div className="flex flex-wrap items-center gap-2 pl-[3.25rem] sm:pl-0">
                          <Badge tone={member.status === "Active" ? "green" : "amber"}>{member.status === "Active" ? "Joined" : "Invite sent"}</Badge>
                          <label>
                            <span className="sr-only">Permission for {member.name}</span>
                            <select value={member.role} disabled={busy} onChange={(e) => changeRole(member, e.target.value)} className={`${inputClass} w-auto py-1.5 text-sm`}>
                              {ROLES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                            </select>
                          </label>
                          <Button size="sm" tone="danger" disabled={busy} onClick={() => remove(member)} aria-label={`Remove ${member.name}`}><Trash2 size={15} /><span className="sm:sr-only">Remove</span></Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card padded={false}>
                <ListHeader title="Families you belong to" description="Documents other people have shared with you." />
                {data.joined.length === 0 ? (
                  <p className="border-t border-slate-100 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">When someone invites you and you accept, their documents appear here.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                    {data.joined.map((link) => (
                      <li key={link.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-6">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <Avatar name={ownerName(link.owner)} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 dark:text-white">{ownerName(link.owner)}</p>
                            <p className="truncate text-sm text-slate-500 dark:text-slate-400">{link.owner?.email} · you're their {link.relation.toLowerCase()}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pl-[3.25rem] sm:pl-0">
                          <Badge tone={roleTones[link.role]}>{roleLabel(link.role)}</Badge>
                          <Link to={`/documents?owner=${link.ownerId}`} className={buttonClass("soft", "sm")}><FolderOpen size={15} /> Documents</Link>
                          {link.role !== "view" && <Link to={`/documents/add?owner=${link.ownerId}`} className={buttonClass("outline", "sm")}><FilePlus2 size={15} /> Add</Link>}
                          <Button size="sm" tone="danger" disabled={busy} onClick={() => leave(link)}><LogOut size={15} /> Leave</Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>

            <Card title="Permissions">
              <ul className="space-y-4">
                {ROLES.map(([value, label, Icon, text]) => (
                  <li key={value} className="flex gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><Icon size={17} /></span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{label}</p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">{text}</p>
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">Each time a family member opens one of your documents, it is recorded in Access history.</p>
            </Card>
          </div>
        </>
      )}

      {adding && <InviteModal onClose={() => setAdding(false)} onDone={(name) => { setAdding(false); toast(`Invitation sent to ${name}`); reload(); }} />}
    </div>
  );
}

function InviteModal({ onClose, onDone }) {
  const { busy, error, run } = useAction();
  const submit = (event) => {
    const values = formData(event);
    run(async () => {
      await api.post("/family", values);
      onDone(values.name);
    });
  };
  return (
    <Modal title="Invite a family member" description="They get an email and accept from their own DigiNest account. Until then, they can't see anything." onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" name="name" required maxLength={100} autoComplete="off" />
          <Field label="Relation" name="relation" required maxLength={50} list="family-relations" placeholder="Spouse" />
        </div>
        <datalist id="family-relations">{RELATIONS.map((item) => <option key={item} value={item} />)}</datalist>
        <Field label="Email" name="email" type="email" required autoComplete="off" placeholder="name@example.com" />
        <fieldset>
          <legend className="text-sm font-medium text-slate-700 dark:text-slate-200">Permission</legend>
          <div className="mt-1.5 grid gap-2">
            {ROLES.map(([value, label, Icon, text]) => (
              <label key={value} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 p-3 transition has-[:checked]:border-indigo-400 has-[:checked]:bg-indigo-50/70 dark:border-slate-700 dark:has-[:checked]:border-indigo-600 dark:has-[:checked]:bg-indigo-950/40">
                <input type="radio" name="role" value={value} defaultChecked={value === "view"} className="h-4 w-4 accent-indigo-600" />
                <Icon size={17} className="shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
                <span className="text-sm"><span className="font-semibold text-slate-900 dark:text-white">{label}</span><span className="block text-slate-500 dark:text-slate-400">{text}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <Notice>{error}</Notice>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button tone="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={busy}><MailPlus size={16} /> Send invitation</Button>
        </div>
      </form>
    </Modal>
  );
}
