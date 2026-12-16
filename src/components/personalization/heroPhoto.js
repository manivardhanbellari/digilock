// Photo for the dashboard welcome card. An active plan wins (it matches the headline), then the household, then the life stage.
const GOAL_PHOTOS = {
  passport: "traveller", home_loan: "new-home", property_purchase: "couple-paperwork", marriage: "wedding", newborn: "newborn",
  vehicle_purchase: "family-car", driving_licence: "family-car", job_change: "professional", retirement: "retired",
  education_abroad: "graduate", college_admission: "graduate", school_admission: "family-selfie",
};

const ALT = {
  traveller: "A traveller with luggage at an airport", "new-home": "A couple relaxing in their new home", "couple-paperwork": "A couple going through paperwork at home",
  wedding: "A bride and groom in wedding clothes", newborn: "New parents smiling at their baby", "family-car": "A family smiling in their car",
  professional: "A young woman smiling at her laptop", retired: "A smiling retired couple", graduate: "A graduate holding her certificate",
  "family-selfie": "A family taking a selfie on the sofa", "family-call": "A son sharing his phone with his parents", "couple-phone": "A couple looking at a phone together",
  "family-hero": "A smiling family", "papers-home": "A young woman sorting papers at home", "woman-phone": "A smiling woman checking her phone",
};

/**
 * @param {{ profile?: object, goalSlug?: string, now?: Date }} input
 * @returns {{ name: string, alt: string }}
 */
export function heroPhoto({ profile, goalSlug, now = new Date() } = {}) {
  const pick = (name) => ({ name, alt: ALT[name] });
  if (goalSlug && GOAL_PHOTOS[goalSlug]) return pick(GOAL_PHOTOS[goalSlug]);
  const { lifeStage, household = {}, forWhom } = profile || {};
  const children = household.children || [];
  if (children.some((child) => now.getFullYear() - Number(child.birthYear) <= 1)) return pick("newborn");
  if (lifeStage === "retired") return pick("retired");
  if (children.length) return pick("family-selfie");
  if (household.parents) return pick("family-call");
  if (lifeStage === "student") return pick("graduate");
  if (household.spouse) return pick("couple-phone");
  if (forWhom === "family") return pick("family-hero");
  if (lifeStage === "working" || lifeStage === "self_employed") return pick("professional");
  if (lifeStage === "homemaker") return pick("papers-home");
  return pick("woman-phone");
}
