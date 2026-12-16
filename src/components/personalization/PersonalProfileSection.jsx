import { Pencil, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "../../lib/dialogs";
import { useAction } from "../../hooks/useAction";
import { api } from "../../services/api";
import { Row, Section } from "../settings/parts";
import { Button, buttonClass } from "../ui";
import { useProfile } from "./useProfile";

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Settings block for the onboarding answers that tailor the app. */
export default function PersonalProfileSection() {
  const me = useProfile();
  const restore = useAction();
  const { profile } = me;
  const summary = profile
    ? [me.lifeStage && me.lifeStage[0].toUpperCase() + me.lifeStage.slice(1), profile.state, me.phrase !== "you" && `Looking after ${me.phrase}`]
      .filter(Boolean).join(" · ") || "Not filled in yet"
    : "";

  return (
    <Section id="personal" icon={Sparkles} title="Personal profile" description="Your answers tailor suggestions, checklists and reminders. They are encrypted.">
      <Row
        title={me.loading ? "Loading…" : summary}
        description={profile && `${plural(profile.goals.length, "plan")} · ${plural(profile.documentsHave.length, "document")} you said you have · reminders ${profile.reminderLeadDays} days ahead`}
      >
        <Link to="/onboarding" className={buttonClass("outline", "sm")}><Pencil size={14} /> {me.completed ? "Edit answers" : "Finish setup"}</Link>
      </Row>
      <Row title="Dismissed suggestions" description="Bring back suggestions you dismissed or snoozed on the dashboard.">
        <Button
          tone="ghost"
          size="sm"
          loading={restore.busy}
          onClick={() => restore.run(async () => {
            await api.delete("/profile/recommendations/dismissed");
            toast("Suggestions restored");
          })}
        >
          Restore
        </Button>
      </Row>
    </Section>
  );
}
