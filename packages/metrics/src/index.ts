import type { FrontalInput, Measurement, ProfilePoints } from "@gesso/schema";

/** Replaced by the metrics workstream. Returns no measurements until then. */
export function measureFrontal(_input: FrontalInput): Measurement[] {
  return [];
}

/** Replaced by the metrics workstream. Omits any metric whose points are missing. */
export function measureProfile(_points: ProfilePoints): Measurement[] {
  return [];
}

/** Replaced by the metrics workstream. */
export function perspectiveWarning(_input: FrontalInput): string | null {
  return null;
}
