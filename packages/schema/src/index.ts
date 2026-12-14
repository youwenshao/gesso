/** Image-plane point in pixels. Origin is the top-left; y grows downward. */
export type ImagePoint = {
  x: number;
  y: number;
};

/**
 * Indices from MediaPipe `face_mesh_connections.py` (Apache-2.0).
 * RIGHT / LEFT follow that file, which labels the subject's sides.
 * Trichion is not a Face Landmarker point.
 */
export const FACE_INDEX = {
  count: 478,
  glabella: 9,
  pronasale: 1,
  subnasale: 2,
  menton: 152,
  rightExocanthion: 33,
  rightEndocanthion: 133,
  rightUpperLid: 159,
  rightLowerLid: 145,
  leftExocanthion: 263,
  leftEndocanthion: 362,
  leftUpperLid: 386,
  leftLowerLid: 374,
  rightZygion: 234,
  leftZygion: 454,
  rightGonion: 172,
  leftGonion: 397,
} as const;

export const FACE_LANDMARK_COUNT = FACE_INDEX.count;

/** Warn when bizygomatic proxy width exceeds this fraction of the image width. */
export const PERSPECTIVE_FACE_WIDTH_RATIO = 0.5;

export type MetricId =
  | "canthal_tilt_right"
  | "canthal_tilt_left"
  | "palpebral_aspect_right"
  | "palpebral_aspect_left"
  | "intercanthal_biocular"
  | "fifth_1"
  | "fifth_2"
  | "fifth_3"
  | "fifth_4"
  | "fifth_5"
  | "third_upper"
  | "third_middle"
  | "third_lower"
  | "symmetry_residual"
  | "jaw_cheek_ratio"
  | "nasolabial_angle"
  | "eline_upper_lip"
  | "eline_lower_lip"
  | "pogonion_projection"
  | "gonial_angle";

export type MetricUnit = "deg" | "ratio";

export type Measurement = {
  id: MetricId;
  label: string;
  value: number;
  unit: MetricUnit;
  formula: string;
  caveat: string;
  /** Jaw/cheek and any other non-anatomical stand-in. */
  proxy?: boolean;
};

/** Intentionally empty. Do not invent population statistics. */
export type NormEntry = {
  metricId: MetricId;
  source: string;
  mean: number;
  sd: number;
  cohort?: string;
};

export const NORMS: readonly NormEntry[] = [];

export type PriorityId =
  | "upper_third"
  | "brows_canthal"
  | "under_eye"
  | "midface"
  | "nose"
  | "lips"
  | "jaw"
  | "chin"
  | "neck"
  | "evenness"
  | "redness"
  | "texture";

export type Priority = {
  id: PriorityId;
  label: string;
};

export const PRIORITIES: readonly Priority[] = [
  { id: "upper_third", label: "Hairline and upper third" },
  { id: "brows_canthal", label: "Brows and canthal tilt" },
  { id: "under_eye", label: "Under-eye" },
  { id: "midface", label: "Midface length" },
  { id: "nose", label: "Nose" },
  { id: "lips", label: "Lips" },
  { id: "jaw", label: "Jaw width" },
  { id: "chin", label: "Chin projection" },
  { id: "neck", label: "Neck and submental" },
  { id: "evenness", label: "Skin evenness" },
  { id: "redness", label: "Redness" },
  { id: "texture", label: "Texture and lines" },
];

export type Tier = 1 | 2 | 3 | 4;
export type Downtime = "none" | "short" | "open";
export type Budget = "free" | "modest" | "open";
export type Venue = "home" | "clinic";

export type UserConstraints = {
  priorities: PriorityId[];
  downtime: Downtime;
  budget: Budget;
  /** Risk acknowledgment. Not a psychiatric screen. */
  tier34Acknowledged: boolean;
};

export type EvidenceNote = "uncited" | { citation: string };

export type Intervention = {
  id: string;
  region: PriorityId;
  tier: Tier;
  venue: Venue;
  name: string;
  summary: string;
  risk: string;
  reversibility: string;
  evidence: EvidenceNote;
  /** Barrier and mineral SPF sort before other topicals in the same bundle. */
  foundation: boolean;
};

export type BundleId = "zero_downtime" | "balanced" | "structural";

export type Bundle = {
  id: BundleId;
  title: string;
  summary: string;
  items: Intervention[];
  notes: string[];
};

/** Counts only. Tier 3–4 names stay out of this object until acknowledgment. */
export type LockedTier = {
  tier: 3 | 4;
  region: PriorityId;
  count: number;
};

export type Recommendation = {
  bundles: Bundle[];
  lockedTiers: LockedTier[];
  withheldNote?: string;
};

export type RecommendInput = {
  measurements: Measurement[];
  constraints: UserConstraints;
};

export const PROFILE_POINT_IDS = [
  "glabella",
  "pronasale",
  "subnasale",
  "labraleSuperius",
  "labraleInferius",
  "pogonion",
  "menton",
  "gonion",
  "ramusTangent",
  "bodyTangent",
] as const;

export type ProfilePointId = (typeof PROFILE_POINT_IDS)[number];
export type ProfilePoints = Partial<Record<ProfilePointId, ImagePoint>>;

export type FrontalInput = {
  /** Face Landmarker points in pixel space. Length must be 478. */
  landmarks: ImagePoint[];
  trichion?: ImagePoint;
  imageWidth: number;
  imageHeight: number;
};

export type AgeBand = "18_24" | "25_34" | "35_44" | "45_54" | "55_plus";
export type SelfDescribedSex = "female" | "male" | "unspecified";

export type SelfDescribedProfile = {
  ageBand?: AgeBand;
  sex?: SelfDescribedSex;
};

export const CONSULTATION_DISCLAIMER =
  "Gesso reports image-plane measurements and educational options. It is not a medical diagnosis, a treatment plan, or an attractiveness score. Tier 3 and 4 options are high-risk and belong with a licensed clinician. Photos stay on this device.";

export const CONSULTATION_RULES = [
  "You explain a precomputed Gesso scan. The measurement table beside the chat is the source of truth.",
  "Use only numbers that appear in the measurements JSON. If a number was not measured, say it was not measured.",
  "Do not invent a diagnosis, an attractiveness score, a dose, or an injection technique.",
  "Do not assess moles, lesions, or cancer. Direct that question to an in-person dermatologist.",
  "Tier 3 and 4 items are educational and require a licensed clinician. Do not present them as a personal treatment plan.",
  "If asked for a score out of 10, decline and point at the ratios.",
  "Photos were not sent to you.",
].join("\n");

export type ConsultationPayload = {
  disclaimer: string;
  rules: string;
  photoIncluded: false;
  measurements: Measurement[];
  priorities: PriorityId[];
  constraints: UserConstraints;
  bundles: Bundle[];
  profile?: SelfDescribedProfile;
};

export function buildConsultationPayload(args: {
  measurements: Measurement[];
  constraints: UserConstraints;
  recommendation: Recommendation;
  profile?: SelfDescribedProfile;
}): ConsultationPayload {
  return {
    disclaimer: CONSULTATION_DISCLAIMER,
    rules: CONSULTATION_RULES,
    photoIncluded: false,
    measurements: args.measurements,
    priorities: args.constraints.priorities,
    constraints: args.constraints,
    bundles: args.recommendation.bundles,
    profile: args.profile,
  };
}

export type StoredScan = {
  id: string;
  createdAt: string;
  measurements: Measurement[];
  constraints: UserConstraints;
  recommendation: Recommendation;
  selfDescribed?: SelfDescribedProfile;
  frontal: Blob | null;
  profilePhoto: Blob | null;
};
