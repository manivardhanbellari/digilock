import { useNavigate } from "react-router-dom";
import { Button, Card, DurationOptions, Field, formData, Notice, PageHeader } from "../components/ui";
import { useAction } from "../hooks/useAction";
import { api } from "../services/api";

export default function CreateRequest() {
  const navigate = useNavigate();
  const { busy, error, run } = useAction();
  const submit = (event) => {
    const values = formData(event);
    run(async () => {
      await api.post("/requests", { ...values, minutes: Number(values.minutes) });
      navigate("/consents?tab=sent");
    });
  };
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="Request Document" description="Ask someone for specific details. They choose what to share." />
      <Card>
        <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
          <Field label="Their email" name="email" type="email" required />
          <Field label="Your name or organisation" name="organization" required maxLength={120} />
          <Field label="Document" name="document" required maxLength={120} placeholder="PAN Card" />
          <Field label="Fields needed" name="fields" required maxLength={300} placeholder="Name, Issue Date" />
          <Field label="Purpose" name="purpose" as="textarea" rows={3} required maxLength={300} className="md:col-span-2" />
          <Field label="Duration" name="minutes" as="select" defaultValue={1440}><DurationOptions /></Field>
          <div className="space-y-4 md:col-span-2"><Notice>{error}</Notice><Button type="submit" disabled={busy}>Send Request</Button></div>
        </form>
      </Card>
    </div>
  );
}
