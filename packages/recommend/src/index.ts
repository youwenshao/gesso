import { PRIORITIES, type Intervention, type PriorityId, type Recommendation, type RecommendInput, type Tier } from "@gesso/schema";
import { CATALOG, FOUNDATION } from "./catalog";

/** Bundles for selected priorities. Image measurements are not scored. */
const FOUNDATION_REGIONS = new Set<PriorityId>([
  "brows_canthal",
  "under_eye",
  "evenness",
  "redness",
  "texture",
]);

const NOSE_NOTE = "No tier-2 option in the catalog changes nasal cartilage or bone.";

const STRUCTURAL_NOTES = [
  "Skeletal and jaw procedures change the nasal base. When both are relevant, a surgeon sequences jaw surgery before nasal surgery.",
  "These names are educational. They are not a recommendation to undergo a procedure.",
];

const ACK_NOTE = "Tier 3 and 4 names stay hidden until you acknowledge the risk.";
const FILTER_NOTE = "Higher tiers stay hidden because the downtime or budget setting excludes them.";

function selectedRegions(priorities: readonly PriorityId[]): PriorityId[] {
  const wanted = new Set(priorities);
  return PRIORITIES.map((priority) => priority.id).filter((id) => wanted.has(id));
}

function foundationRegion(priorities: readonly PriorityId[]): PriorityId | undefined {
  return selectedRegions(priorities).find((id) => FOUNDATION_REGIONS.has(id));
}

function tierPasses(tier: Tier, input: RecommendInput): boolean {
  const { budget, downtime } = input.constraints;
  const budgetOk = budget === "free" ? tier === 1 : budget === "modest" ? tier <= 2 : true;
  const downtimeOk = downtime === "none" ? tier <= 2 : downtime === "short" ? tier <= 3 : true;
  return budgetOk && downtimeOk;
}

function withRegion(region: PriorityId): Intervention[] {
  return FOUNDATION.map((item) => ({ ...item, region }));
}

function poolFor(priorities: readonly PriorityId[]): Intervention[] {
  const skin = foundationRegion(priorities);
  const items: Intervention[] = [];
  for (const region of selectedRegions(priorities)) {
    if (region === skin) items.push(...withRegion(region));
    for (const item of CATALOG) {
      if (item.region === region) items.push({ ...item });
    }
  }
  return items;
}

function mentionsRetinoid(item: Intervention): boolean {
  return `${item.name} ${item.summary}`.toLowerCase().includes("retinoid");
}

/** Foundation care sorts ahead of other home steps, and ahead of retinoid-class items. */
function sortBundle(items: readonly Intervention[]): Intervention[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => {
      const rank = (item: Intervention) => (item.foundation ? 0 : mentionsRetinoid(item) ? 2 : 1);
      return rank(a.item) - rank(b.item) || a.index - b.index;
    })
    .map(({ item }) => item);
}

export function recommend(input: RecommendInput): Recommendation {
  const regions = selectedRegions(input.constraints.priorities);
  const eligible = poolFor(input.constraints.priorities).filter((item) => tierPasses(item.tier, input));
  const tier1 = eligible.filter((item) => item.tier === 1);
  const tier12 = eligible.filter((item) => item.tier <= 2);
  const tier34 = eligible.filter((item) => item.tier === 3 || item.tier === 4);
  const catalogHasHigherTier = regions.some((region) =>
    CATALOG.some((item) => item.region === region && (item.tier === 3 || item.tier === 4)),
  );

  const bundles: Recommendation["bundles"] = [];
  if (tier1.length > 0) {
    bundles.push({
      id: "zero_downtime",
      title: "Zero downtime",
      summary: "Home options with no downtime.",
      items: sortBundle(tier1),
      notes: [],
    });
  }

  const balancedNotes = regions.includes("nose") ? [NOSE_NOTE] : [];
  if (tier12.length > 0 || balancedNotes.length > 0) {
    bundles.push({
      id: "balanced",
      title: "Balanced",
      summary: "Home options, including clinician-guided care where the catalog has it.",
      items: sortBundle(tier12),
      notes: balancedNotes,
    });
  }

  const acknowledged = input.constraints.tier34Acknowledged;
  if (acknowledged && tier34.length > 0) {
    bundles.push({
      id: "structural",
      title: "Structural",
      summary: "Clinic and surgical names for a licensed clinician to discuss. Educational only.",
      items: sortBundle(tier34),
      notes: [...STRUCTURAL_NOTES],
    });
  }

  const lockedTiers: Recommendation["lockedTiers"] = [];
  if (!acknowledged) {
    for (const region of regions) {
      for (const tier of [3, 4] as const) {
        const count = tier34.filter((item) => item.region === region && item.tier === tier).length;
        if (count > 0) lockedTiers.push({ tier, region, count });
      }
    }
  }

  const recommendation: Recommendation = { bundles, lockedTiers };
  if (!acknowledged && lockedTiers.length > 0) {
    recommendation.withheldNote = ACK_NOTE;
  } else if (acknowledged && tier34.length === 0 && catalogHasHigherTier) {
    recommendation.withheldNote = FILTER_NOTE;
  }
  return recommendation;
}
