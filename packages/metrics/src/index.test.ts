import { describe, expect, it } from "vitest";
import { FACE_LANDMARK_COUNT } from "@gesso/schema";
import { measureFrontal } from "./index";

describe("metrics scaffold", () => {
  it("accepts the shared landmark count", () => {
    expect(FACE_LANDMARK_COUNT).toBe(478);
    expect(
      measureFrontal({
        landmarks: [],
        imageWidth: 100,
        imageHeight: 100,
      }),
    ).toEqual([]);
  });
});
