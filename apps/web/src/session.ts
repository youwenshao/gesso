import { measureFrontal, measureProfile, perspectiveWarning } from "@gesso/metrics";
import { recommend } from "@gesso/recommend";
import {
  FACE_INDEX,
  type ImagePoint,
  type PriorityId,
  type ProfilePointId,
  type ProfilePoints,
  type Recommendation,
  type SelfDescribedProfile,
  type UserConstraints,
  type Measurement,
} from "@gesso/schema";
import { useSyncExternalStore } from "react";

const REQUIRED_PROFILE: ProfilePointId[] = [
  "glabella",
  "pronasale",
  "subnasale",
  "labraleSuperius",
  "labraleInferius",
  "pogonion",
  "menton",
];

export type Session = {
  frontalUrl: string | null;
  profileUrl: string | null;
  frontalBlob: Blob | null;
  profileBlob: Blob | null;
  frontalWidth: number;
  frontalHeight: number;
  profileWidth: number;
  profileHeight: number;
  landmarks: ImagePoint[] | null;
  trichion: ImagePoint | null;
  profilePoints: ProfilePoints;
  constraints: UserConstraints;
  selfDescribed: SelfDescribedProfile;
  measurements: Measurement[];
  recommendation: Recommendation;
  perspective: string | null;
  faceMessage: string | null;
  busy: boolean;
};

const listeners = new Set<() => void>();

let state: Session = recompute({
  frontalUrl: null,
  profileUrl: null,
  frontalBlob: null,
  profileBlob: null,
  frontalWidth: 0,
  frontalHeight: 0,
  profileWidth: 0,
  profileHeight: 0,
  landmarks: null,
  trichion: null,
  profilePoints: {},
  constraints: {
    priorities: [],
    downtime: "none",
    budget: "free",
    tier34Acknowledged: false,
  },
  selfDescribed: {},
  measurements: [],
  recommendation: { bundles: [], lockedTiers: [] },
  perspective: null,
  faceMessage: null,
  busy: false,
});

function recompute(next: Session): Session {
  const measurements: Measurement[] = [];
  if (next.landmarks && next.landmarks.length === FACE_INDEX.count && next.frontalWidth > 0) {
    measurements.push(
      ...measureFrontal({
        landmarks: next.landmarks,
        trichion: next.trichion ?? undefined,
        imageWidth: next.frontalWidth,
        imageHeight: next.frontalHeight,
      }),
    );
  }
  measurements.push(...measureProfile(next.profilePoints));
  const recommendation = recommend({ measurements, constraints: next.constraints });
  const perspective =
    next.landmarks && next.landmarks.length === FACE_INDEX.count && next.frontalWidth > 0
      ? perspectiveWarning({
          landmarks: next.landmarks,
          trichion: next.trichion ?? undefined,
          imageWidth: next.frontalWidth,
          imageHeight: next.frontalHeight,
        })
      : null;
  return { ...next, measurements, recommendation, perspective };
}

function commit(partial: Partial<Session>) {
  state = recompute({ ...state, ...partial });
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSession(): Session {
  return useSyncExternalStore(subscribe, () => state, () => state);
}

export function columnPoints(width: number, height: number): ProfilePoints {
  const points: ProfilePoints = {};
  REQUIRED_PROFILE.forEach((id, index) => {
    points[id] = { x: width * 0.42, y: height * (0.16 + index * 0.1) };
  });
  return points;
}

export function setBusy(busy: boolean) {
  commit({ busy });
}

export function setFaceMessage(faceMessage: string | null) {
  commit({ faceMessage });
}

export function setFrontal(blob: Blob, image: HTMLImageElement, landmarks: ImagePoint[] | null, faceMessage: string | null) {
  if (state.frontalUrl) URL.revokeObjectURL(state.frontalUrl);
  commit({
    frontalBlob: blob,
    frontalUrl: URL.createObjectURL(blob),
    frontalWidth: image.naturalWidth,
    frontalHeight: image.naturalHeight,
    landmarks,
    trichion: null,
    faceMessage,
  });
}

export function setProfile(blob: Blob, image: HTMLImageElement) {
  if (state.profileUrl) URL.revokeObjectURL(state.profileUrl);
  commit({
    profileBlob: blob,
    profileUrl: URL.createObjectURL(blob),
    profileWidth: image.naturalWidth,
    profileHeight: image.naturalHeight,
    profilePoints: columnPoints(image.naturalWidth, image.naturalHeight),
  });
}

export function moveLandmark(index: number, point: ImagePoint) {
  if (!state.landmarks) return;
  const landmarks = state.landmarks.slice();
  landmarks[index] = point;
  commit({ landmarks });
}

export function placeHairline() {
  if (!state.landmarks) return;
  const glabella = state.landmarks[FACE_INDEX.glabella];
  const menton = state.landmarks[FACE_INDEX.menton];
  commit({
    trichion: {
      x: glabella.x,
      y: glabella.y - 0.35 * (menton.y - glabella.y),
    },
  });
}

export function moveTrichion(point: ImagePoint) {
  commit({ trichion: point });
}

export function moveProfilePoint(id: ProfilePointId, point: ImagePoint) {
  commit({ profilePoints: { ...state.profilePoints, [id]: point } });
}

const OPTIONAL_PROFILE: Record<"gonion" | "ramusTangent" | "bodyTangent", { x: number; y: number }> = {
  gonion: { x: 0.62, y: 0.72 },
  ramusTangent: { x: 0.62, y: 0.58 },
  bodyTangent: { x: 0.48, y: 0.78 },
};

export function addProfilePoint(id: keyof typeof OPTIONAL_PROFILE) {
  const width = state.profileWidth || 100;
  const height = state.profileHeight || 100;
  const spot = OPTIONAL_PROFILE[id];
  commit({
    profilePoints: {
      ...state.profilePoints,
      [id]: { x: width * spot.x, y: height * spot.y },
    },
  });
}

export function togglePriority(id: PriorityId) {
  const priorities = state.constraints.priorities.includes(id)
    ? state.constraints.priorities.filter((item) => item !== id)
    : [...state.constraints.priorities, id];
  commit({ constraints: { ...state.constraints, priorities } });
}

export function setDowntime(downtime: UserConstraints["downtime"]) {
  commit({ constraints: { ...state.constraints, downtime } });
}

export function setBudget(budget: UserConstraints["budget"]) {
  commit({ constraints: { ...state.constraints, budget } });
}

export function setAcknowledged(tier34Acknowledged: boolean) {
  commit({ constraints: { ...state.constraints, tier34Acknowledged } });
}

export function setSelfDescribed(patch: SelfDescribedProfile) {
  commit({ selfDescribed: { ...state.selfDescribed, ...patch } });
}
