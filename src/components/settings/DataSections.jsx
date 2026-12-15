import { AlertTriangle, Database, Download, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useAction } from "../../hooks/useAction";
import { toast } from "../../lib/dialogs";
import { clearOffline } from "../../lib/offlineVault";
import { api, LONG_TIMEOUT } from "../../services/api";
import { Button, Field, Modal, Notice } from "../ui";
import { Row, Section } from "./parts";

export function DataSection() {
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    try {
      const blob = await api.get("/account/export", { responseType: "blob", timeout: LONG_TIMEOUT });
      const url = URL.createObjectURL(blob);
      Object.assign(document.createElement("a"), { href: url, download: `diginest-export-${new Date().toISOString().slice(0, 10)}.zip` }).click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast("Your data download has started");
    } catch (err) {
      toast(err.message, "error");
    } finally {
      setBusy(false);
    }
  }
  return (
    <Section id="data" icon={Database} title="Your data" description="You own everything in your vault.">
      <Row title="Download my data" description="A ZIP with your account details, documents and every file version, shares, access history, family, reminders and life events. The ZIP isn't encrypted, so keep it safe.">
        <Button tone="outline" loading={busy} onClick={download}><Download size={16} /> Download ZIP</Button>
      </Row>
    </Section>
  );
}

export function DangerZone() {
  const [open, setOpen] = useState(false);
  return (
    <Section id="danger" icon={AlertTriangle} tone="red" title="Danger zone" description="Actions here can't be undone.">
      <Row title="Delete my account" description="Permanently deletes your account, documents, files, shares, family links, reminders and history.">
        <Button tone="solidDanger" onClick={() => setOpen(true)}><Trash2 size={16} /> Delete account</Button>
      </Row>
      {open && <DeleteAccount onClose={() => setOpen(false)} />}
    </Section>
  );
}

function DeleteAccount({ onClose }) {
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const { busy, error, run } = useAction();
  const [typed, setTyped] = useState("");
  const submit = (event) => {
    event.preventDefault();
    const { password } = Object.fromEntries(new FormData(event.currentTarget));
    run(async () => {
      await api.delete("/account", { data: { password, confirm: typed } });
      await clearOffline().catch(() => {});
      toast("Your account was deleted", "info");
      navigate("/");
      setUser(null);
    });
  };
  return (
    <Modal title="Delete your account?" description="This permanently deletes everything in DigiNest. Download your data first if you want a copy." onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Notice tone="warning">People you shared documents with will lose access straight away.</Notice>
        <Field label="Your password" name="password" type="password" required autoComplete="current-password" autoFocus />
        <Field label="Type DELETE to confirm" value={typed} onChange={(event) => setTyped(event.target.value)} required autoComplete="off" spellCheck={false} />
        <Notice>{error}</Notice>
        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button tone="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" tone="solidDanger" loading={busy} disabled={typed !== "DELETE"}>Delete everything</Button>
        </div>
      </form>
    </Modal>
  );
}
