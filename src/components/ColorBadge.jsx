import { Badge } from "./ui";

// Older status names mapped onto the shared Badge tones
const statuses = {
  verified: ["green", "Current"],
  expiring: ["amber", "Expiring soon"],
  expired: ["red", "Expired"],
  pending: ["amber", "Pending"],
  shared: ["blue", "Shared"],
  family: ["pink", "Family"],
  intelligence: ["purple", "AI summary"],
  disabled: ["slate", "Disabled"],
  success: ["green", "Done"],
  risk: ["red", "Needs attention"],
};

/** Status pill with a coloured dot. Prefer <Badge> from ui.jsx in new code. */
export default function ColorBadge({ status = "verified", children, className = "" }) {
  const [tone, label] = statuses[status] || statuses.verified;
  return (
    <Badge tone={tone} className={className}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" aria-hidden="true" />
      {children || label}
    </Badge>
  );
}
