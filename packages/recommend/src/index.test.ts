import { PRIORITIES, type Budget, type Downtime, type PriorityId, type Recommendation, type UserConstraints } from "@gesso/schema";
import { describe, expect, it } from "vitest";
import { recommend } from "./index";

const HIDDEN_NAMES = [
  "genioplasty",
  "implant",
  "blepharoplasty",
  "rhinoplasty",
  "laser",
  "toxin",
  "hyaluronic",
  "osteotomy",
  "facelift",
  "platysmaplasty",
  "transplant",
  "flap",
  "Le Fort",
  "resurfacing",
  "IPL",
];

const NOSE_NOTE = "No tier-2 option in the catalog changes nasal cartilage or bone.";

function run(priorities: PriorityId[], extras: Partial<UserConstraints> = {}): Recommendation {
  return recommend({
    measurements: [],
    constraints: {
      priorities,
      downtime: "open",
      budget: "open",
      tier34Acknowledged: false,
      ...extras,
    },
  });
}

function items(result: Recommendation) {
  return result.bundles.flatMap((bundle) => bundle.items);
}

describe("recommend", () => {
  it("returns no bundles when no priorities are selected", () => {
    const result = run([], { downtime: "open", budget: "open", tier34Acknowledged: true });
    expect(result.bundles).toEqual([]);
    expect(result.lockedTiers).toEqual([]);
    expect(result.withheldNote).toBeUndefined();
  });

  it("hides tier 3 and 4 names for chin until the risk is acknowledged", () => {
    const result = run(["chin"], { budget: "open", downtime: "open", tier34Acknowledged: false });
    expect(items(result).every((item) => item.tier <= 2)).toBe(true);
    const json = JSON.stringify(result);
    expect(json).not.toContain("genioplasty");
    for (const name of HIDDEN_NAMES) expect(json).not.toContain(name);
    const tier4 = result.lockedTiers.find((entry) => entry.tier === 4 && entry.region === "chin");
    expect(tier4?.count).toBeGreaterThanOrEqual(1);
    expect(result.withheldNote?.toLowerCase()).toContain("acknowledge");
    expect(result.bundles.some((bundle) => bundle.id === "structural")).toBe(false);
  });

  it("shows a chin tier 4 item in the structural bundle after acknowledgment", () => {
    const result = run(["chin"], { budget: "open", downtime: "open", tier34Acknowledged: true });
    const structural = result.bundles.find((bundle) => bundle.id === "structural");
    expect(structural?.items).toEqual(
      expect.arrayContaining([expect.objectContaining({ tier: 4, region: "chin" })]),
    );
    expect(result.lockedTiers).toEqual([]);
    expect(JSON.stringify(result)).toContain("genioplasty");
  });

  it("places foundation care before a retinoid item in the balanced bundle", () => {
    const result = run(["texture"], { budget: "modest", downtime: "short", tier34Acknowledged: false });
    const balanced = result.bundles.find((bundle) => bundle.id === "balanced");
    expect(balanced).toBeDefined();
    const foundationIndex = balanced!.items.findIndex((item) => item.foundation);
    const retinoidIndex = balanced!.items.findIndex((item) =>
      `${item.name} ${item.summary}`.toLowerCase().includes("retinoid"),
    );
    expect(foundationIndex).toBeGreaterThanOrEqual(0);
    expect(foundationIndex).toBeLessThan(retinoidIndex);
  });

  it("withholds higher chin tiers when downtime excludes them", () => {
    const result = run(["chin"], { downtime: "none", budget: "open", tier34Acknowledged: true });
    expect(items(result).every((item) => item.tier <= 2)).toBe(true);
    expect(result.bundles.some((bundle) => bundle.id === "structural")).toBe(false);
    expect(result.lockedTiers).toEqual([]);
    expect(result.withheldNote?.toLowerCase()).toMatch(/downtime|budget/);
  });

  it("keeps a free budget to tier 1", () => {
    const result = run(["chin"], { budget: "free", downtime: "open", tier34Acknowledged: true });
    expect(items(result).every((item) => item.tier <= 1)).toBe(true);
    expect(items(result).length).toBeGreaterThan(0);
  });

  it("does not include jaw items when only the chin is selected", () => {
    const result = run(["chin"], { budget: "open", downtime: "open", tier34Acknowledged: true });
    expect(items(result).some((item) => item.region === "jaw")).toBe(false);
    expect(items(result).every((item) => item.region === "chin")).toBe(true);
  });

  it("notes that no tier 2 option changes nasal cartilage or bone", () => {
    const result = run(["nose"], { budget: "modest", downtime: "short", tier34Acknowledged: false });
    const balanced = result.bundles.find((bundle) => bundle.id === "balanced");
    expect(balanced?.notes).toContain(NOSE_NOTE);
    expect(items(result).some((item) => item.region === "nose" && item.tier === 2)).toBe(false);
    expect(JSON.stringify(result)).not.toContain("rhinoplasty");
  });

  it("offers lips only as tier 1 and does not invent a structural bundle", () => {
    const result = run(["lips"], { budget: "open", downtime: "open", tier34Acknowledged: true });
    expect(items(result).every((item) => item.tier === 1)).toBe(true);
    expect(items(result).length).toBeGreaterThan(0);
    expect(result.bundles.some((bundle) => bundle.id === "structural")).toBe(false);
    expect(result.lockedTiers).toEqual([]);
    expect(result.withheldNote).toBeUndefined();
  });
});

describe("catalog rules", () => {
  const budgets: Budget[] = ["free", "modest", "open"];
  const downtimes: Downtime[] = ["none", "short", "open"];

  function allows(tier: number, budget: Budget, downtime: Downtime): boolean {
    const budgetOk = budget === "free" ? tier === 1 : budget === "modest" ? tier <= 2 : true;
    const downtimeOk = downtime === "none" ? tier <= 2 : downtime === "short" ? tier <= 3 : true;
    return budgetOk && downtimeOk;
  }

  it("keeps every constraint combination inside the budget, downtime, and acknowledgment rules", () => {
    for (const region of PRIORITIES.map((priority) => priority.id)) {
      for (const budget of budgets) {
        for (const downtime of downtimes) {
          const hidden = run([region], { budget, downtime, tier34Acknowledged: false });
          const shown = run([region], { budget, downtime, tier34Acknowledged: true });
          const hiddenJson = JSON.stringify(hidden);

          expect(items(hidden).every((item) => item.tier <= 2 && item.region === region)).toBe(true);
          expect(hidden.bundles.some((bundle) => bundle.id === "structural")).toBe(false);
          for (const name of HIDDEN_NAMES) expect(hiddenJson).not.toContain(name);

          for (const item of items(shown)) {
            expect(item.region).toBe(region);
            expect(item.evidence).toBe("uncited");
            expect(item.venue).toBe(item.tier <= 2 ? "home" : "clinic");
            expect(allows(item.tier, budget, downtime)).toBe(true);
          }

          const higher = items(shown).filter((item) => item.tier >= 3);
          if (hidden.lockedTiers.length > 0) {
            expect(hidden.withheldNote).toBe("Tier 3 and 4 names stay hidden until you acknowledge the risk.");
            expect(higher.length).toBeGreaterThan(0);
          } else {
            expect(hidden.withheldNote).toBeUndefined();
          }

          if (higher.length > 0) {
            expect(shown.bundles.some((bundle) => bundle.id === "structural")).toBe(true);
            expect(shown.lockedTiers).toEqual([]);
            expect(shown.withheldNote).toBeUndefined();
          } else {
            expect(shown.bundles.some((bundle) => bundle.id === "structural")).toBe(false);
            expect(shown.lockedTiers).toEqual([]);
          }

          for (const locked of hidden.lockedTiers) {
            expect(higher.filter((item) => item.tier === locked.tier && item.region === locked.region)).toHaveLength(
              locked.count,
            );
          }
        }
      }
    }
  });

  it("assigns shared foundation items once, on the earliest selected skin priority", () => {
    const result = run(["texture", "evenness"], { budget: "free", downtime: "none" });
    const balanced = result.bundles.find((bundle) => bundle.id === "balanced");
    const spf = balanced?.items.filter((item) => item.id === "gesso-foundation-spf");
    expect(spf).toHaveLength(1);
    expect(spf?.[0]).toMatchObject({ region: "evenness", tier: 1, venue: "home", foundation: true, evidence: "uncited" });
    expect(balanced?.items.filter((item) => item.id === "gesso-foundation-barrier")).toHaveLength(1);
  });

  it("names the catalog phrases the structural bundle is allowed to show", () => {
    const result = run(
      PRIORITIES.map((priority) => priority.id),
      { budget: "open", downtime: "open", tier34Acknowledged: true },
    );
    const json = JSON.stringify(result);
    for (const phrase of [
      "finasteride",
      "dutasteride",
      "minoxidil",
      "follicular",
      "flap",
      "Optical only",
      "migration",
      "Le Fort",
      "bimatoprost",
      "neuromodulator",
      "canthopexy",
      "canthoplasty",
      "vascular occlusion",
      "tissue necrosis",
      "septorhinoplasty",
      "chewing",
      "hyaluronidase",
      "genioplasty",
      "platysmaplasty",
      "hydroquinone",
      "tranexamic",
      "ascorbic",
      "picosecond",
      "IPL",
      "downtime",
      "scarring",
      "blepharoplasty",
      "facelift",
      "gesso-foundation-spf",
      "gesso-foundation-barrier",
    ]) {
      expect(json).toContain(phrase);
    }
    const structural = result.bundles.find((bundle) => bundle.id === "structural");
    expect(structural?.notes).toEqual([
      "Skeletal and jaw procedures change the nasal base. When both are relevant, a surgeon sequences jaw surgery before nasal surgery.",
      "These names are educational. They are not a recommendation to undergo a procedure.",
    ]);
    const spfRegions = new Set(
      items(result)
        .filter((item) => item.id === "gesso-foundation-spf")
        .map((item) => item.region),
    );
    expect(spfRegions).toEqual(new Set(["brows_canthal"]));
  });
});
