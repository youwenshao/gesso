import { describe, expect, it } from "vitest";
import { PRIORITIES } from "@gesso/schema";

describe("web scaffold", () => {
  it("shares the priority checklist with the schema", () => {
    expect(PRIORITIES.map((item) => item.id)).toContain("chin");
  });
});
