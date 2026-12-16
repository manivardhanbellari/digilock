import { useMemo } from "react";
import { useLoad } from "../../hooks/useLoad";
import { lifeStageText } from "./icons";

const count = (n, one, many) => `${n === 1 ? "your" : `your ${n}`} ${n === 1 ? one : many}`;

/** "you", "you and your spouse", "you and your 2 children", "you and your family"... */
export function householdPhrase(profile) {
  if (!profile) return "you";
  const { spouse, children = [], parents, dependents = 0 } = profile.household || {};
  const parts = [];
  if (spouse) parts.push("your spouse");
  if (children.length) parts.push(count(children.length, "child", "children"));
  if (parents) parts.push("your parents");
  if (!parts.length) return profile.forWhom === "family" || dependents > 0 ? "you and your family" : "you";
  if (parts.length > 2) return "you and your family";
  return parts.length === 1 ? `you and ${parts[0]}` : `you, ${parts[0]} and ${parts[1]}`;
}

/**
 * The signed-in person's onboarding answers plus helpers for tailoring copy, e.g.
 *   const { phrase } = useProfile();  `Documents for ${phrase}`  ->  "Documents for you and your 2 children"
 */
export function useProfile() {
  const { data, error, loading, reload } = useLoad("/profile");
  return useMemo(() => {
    const profile = data?.profile || null;
    return {
      profile,
      completed: Boolean(data?.completed),
      loading,
      error,
      reload,
      phrase: householdPhrase(profile),
      lifeStage: profile?.lifeStage ? lifeStageText[profile.lifeStage] : "",
      childrenCount: profile?.household?.children?.length || 0,
      hasFamily: Boolean(profile && (profile.forWhom === "family" || profile.household.spouse || profile.household.parents || profile.household.children.length)),
      hasGoal: (id) => Boolean(profile?.goals?.includes(id)),
      saidHave: (id) => Boolean(profile?.documentsHave?.includes(id)),
    };
  }, [data, error, loading, reload]);
}
