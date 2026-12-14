import { describe, expect, it } from "vitest";
import {
  CONSULTATION_DISCLAIMER,
  FACE_INDEX,
  FACE_LANDMARK_COUNT,
  NORMS,
  PRIORITIES,
  buildConsultationPayload,
} from "./index";

describe("schema contract", () => {
  it("ships an empty norm registry and a 478-point landmark map", () => {
    expect(NORMS).toEqual([]);
    expect(FACE_LANDMARK_COUNT).toBe(478);
    expect(FACE_INDEX.count).toBe(478);
    expect(PRIORITIES).toHaveLength(12);
    expect(CONSULTATION_DISCLAIMER.length).toBeGreaterThan(40);
  });

  it("keeps tier names out of the consultation payload except via bundles", () => {
    const payload = buildConsultationPayload({
      measurements: [],
      constraints: {
        priorities: ["chin"],
        downtime: "open",
        budget: "open",
        tier34Acknowledged: false,
      },
      recommendation: { bundles: [], lockedTiers: [{ tier: 4, region: "chin", count: 1 }] },
    });
    expect(payload.photoIncluded).toBe(false);
    expect(payload.bundles).toEqual([]);
    expect(JSON.stringify(payload)).not.toContain("genioplasty");
  });
});
