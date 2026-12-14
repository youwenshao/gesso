import type { Recommendation, RecommendInput } from "@gesso/schema";

/** Replaced by the recommend workstream. */
export function recommend(_input: RecommendInput): Recommendation {
  return { bundles: [], lockedTiers: [] };
}
