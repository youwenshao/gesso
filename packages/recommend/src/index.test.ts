import { describe, expect, it } from "vitest";
import { NORMS } from "@gesso/schema";
import { recommend } from "./index";

describe("recommend scaffold", () => {
  it("starts from an empty norm registry and an empty recommendation", () => {
    expect(NORMS).toEqual([]);
    expect(
      recommend({
        measurements: [],
        constraints: {
          priorities: [],
          downtime: "none",
          budget: "free",
          tier34Acknowledged: false,
        },
      }).bundles,
    ).toEqual([]);
  });
});
