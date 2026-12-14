import {
  FACE_INDEX,
  PERSPECTIVE_FACE_WIDTH_RATIO,
  type FrontalInput,
  type ImagePoint,
  type Measurement,
  type MetricId,
  type ProfilePoints,
} from "@gesso/schema";

const CANTHAL_FORMULA =
  "This is an image-plane angle after removing roll, not a clinical cephalometric angle: atan2 of how far the lateral canthus sits above the medial canthus.";
const CANTHAL_CAVEAT =
  "This is an image-plane angle after removing roll, not a clinical cephalometric angle. Positive means the lateral canthus is higher on the image than the medial canthus.";

const PALPEBRAL_FORMULA =
  "Euclidean lid opening divided by Euclidean distance from exocanthion to endocanthion.";
const PALPEBRAL_CAVEAT =
  "Lid opening and canthal width are Euclidean distances in the image plane, so expression and perspective both change the ratio.";

const INTERCANTHAL_FORMULA =
  "Distance between the endocanthions divided by the distance between the exocanthions.";
const INTERCANTHAL_CAVEAT =
  "Inner canthal distance over outer canthal distance in the image plane; turning the head changes this ratio.";

const FIFTH_CAVEAT =
  "These are zygion-proxy fifths, not classical ear-to-ear fifths, and they are not a target of equality.";

const FIFTHS: readonly { id: MetricId; label: string; formula: string }[] = [
  {
    id: "fifth_1",
    label: "Lateral fifth, image left",
    formula:
      "Image-left zygion proxy to exocanthion width divided by zygion-to-zygion width after removing roll.",
  },
  {
    id: "fifth_2",
    label: "Medial fifth, image left",
    formula:
      "Image-left exocanthion to endocanthion width divided by zygion-to-zygion width after removing roll.",
  },
  {
    id: "fifth_3",
    label: "Middle fifth",
    formula:
      "Endocanthion to endocanthion width divided by zygion-to-zygion width after removing roll.",
  },
  {
    id: "fifth_4",
    label: "Medial fifth, image right",
    formula:
      "Image-right endocanthion to exocanthion width divided by zygion-to-zygion width after removing roll.",
  },
  {
    id: "fifth_5",
    label: "Lateral fifth, image right",
    formula:
      "Image-right exocanthion to zygion proxy width divided by zygion-to-zygion width after removing roll.",
  },
];

const THIRD_CAVEAT =
  "Trichion is a user-placed hairline, glabella is mesh index 9, and equal thirds are not a target.";

const THIRDS: readonly { id: MetricId; label: string; formula: string }[] = [
  {
    id: "third_upper",
    label: "Upper third",
    formula:
      "Trichion to glabella, as a fraction of trichion-to-menton height after removing roll.",
  },
  {
    id: "third_middle",
    label: "Middle third",
    formula:
      "Glabella to subnasale, as a fraction of trichion-to-menton height after removing roll.",
  },
  {
    id: "third_lower",
    label: "Lower third",
    formula:
      "Subnasale to menton, as a fraction of trichion-to-menton height after removing roll.",
  },
];

const SYMMETRY_FORMULA =
  "Mean distance between each reflected landmark and its pair, divided by zygion-to-zygion width after removing roll.";
const SYMMETRY_CAVEAT =
  "Image-plane residual, confounded by pose. Not fluctuating asymmetry in the biological sense.";

const JAW_FORMULA =
  "Distance between the gonion proxies divided by the distance between the zygion proxies.";
const JAW_CAVEAT =
  "These are face-oval mesh points, not palpated gonion and zygion.";

const NASOLABIAL_FORMULA =
  "Interior angle at subnasale between pronasale and labrale superius.";
const NASOLABIAL_CAVEAT =
  "Angle on this upright profile photo, not a 3D cephalometric angle.";

const ELINE_UPPER_FORMULA =
  "Signed horizontal offset of the upper lip from the pronasale-pogonion line, divided by lower-face height.";
const ELINE_LOWER_FORMULA =
  "Signed horizontal offset of the lower lip from the pronasale-pogonion line, divided by lower-face height.";
const ELINE_CAVEAT =
  "Horizontal offset on an upright photo, divided by lower-face height. Positive means the lip is anterior to the E-line.";

const POGONION_FORMULA =
  "Signed horizontal offset of pogonion from the vertical through subnasale, divided by lower-face height.";
const POGONION_CAVEAT =
  "Image vertical is assumed upright. Not millimeters. Positive means the chin is anterior to the vertical through subnasale.";

const GONIAL_FORMULA =
  "Interior angle at gonion between the ramus tangent and the body tangent.";
const GONIAL_CAVEAT =
  "Angle on this upright profile photo between placed tangents, not a 3D cephalometric angle.";

const PERSPECTIVE_WARNING =
  "The face fills the frame and perspective is dominating.";

/** Subject-right index first; that point is reflected across the endocanthion midline. */
const SYMMETRY_PAIRS = [
  [FACE_INDEX.rightExocanthion, FACE_INDEX.leftExocanthion],
  [FACE_INDEX.rightEndocanthion, FACE_INDEX.leftEndocanthion],
  [FACE_INDEX.rightUpperLid, FACE_INDEX.leftUpperLid],
  [FACE_INDEX.rightLowerLid, FACE_INDEX.leftLowerLid],
  [FACE_INDEX.rightZygion, FACE_INDEX.leftZygion],
  [FACE_INDEX.rightGonion, FACE_INDEX.leftGonion],
] as const;

type Leveled = {
  points: ImagePoint[];
  trichion?: ImagePoint;
};

function distance(a: ImagePoint, b: ImagePoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function rotate(point: ImagePoint, origin: ImagePoint, angle: number): ImagePoint {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  return {
    x: origin.x + dx * cos - dy * sin,
    y: origin.y + dx * sin + dy * cos,
  };
}

/** Smaller image x is left. Equal x keeps a stable tie break. */
function orderByImageX(a: ImagePoint, b: ImagePoint): [ImagePoint, ImagePoint] {
  if (a.x < b.x || (a.x === b.x && a.y <= b.y)) return [a, b];
  return [b, a];
}

/**
 * Rotate so the exocanthion line is horizontal.
 * Tilt, fifths, thirds, and symmetry use this. Euclidean ratios do not need it.
 * Coincident exocanthions are left unrotated.
 */
function levelExocanthions(landmarks: readonly ImagePoint[], trichion?: ImagePoint): Leveled {
  const subjectRight = landmarks[FACE_INDEX.rightExocanthion];
  const subjectLeft = landmarks[FACE_INDEX.leftExocanthion];
  const [imageLeft, imageRight] = orderByImageX(subjectRight, subjectLeft);
  const dx = imageRight.x - imageLeft.x;
  const dy = imageRight.y - imageLeft.y;
  if (dx === 0 && dy === 0) {
    return { points: landmarks.slice(), trichion };
  }
  const angle = -Math.atan2(dy, dx);
  const origin = {
    x: (subjectRight.x + subjectLeft.x) / 2,
    y: (subjectRight.y + subjectLeft.y) / 2,
  };
  return {
    points: landmarks.map((point) => rotate(point, origin, angle)),
    trichion: trichion === undefined ? undefined : rotate(trichion, origin, angle),
  };
}

function measurement(
  id: MetricId,
  label: string,
  value: number,
  unit: Measurement["unit"],
  formula: string,
  caveat: string,
  proxy?: true,
): Measurement | null {
  if (!Number.isFinite(value)) return null;
  const result: Measurement = { id, label, value, unit, formula, caveat };
  if (proxy) result.proxy = true;
  return result;
}

function canthalDegrees(lateral: ImagePoint, medial: ImagePoint): number | null {
  const horizontal = Math.abs(lateral.x - medial.x);
  const vertical = -(lateral.y - medial.y);
  if (horizontal === 0 && vertical === 0) return null;
  return (Math.atan2(vertical, horizontal) * 180) / Math.PI;
}

function palpebralAspect(
  upper: ImagePoint,
  lower: ImagePoint,
  lateral: ImagePoint,
  medial: ImagePoint,
): number | null {
  const width = distance(lateral, medial);
  if (width === 0) return null;
  return distance(upper, lower) / width;
}

function interiorDegrees(vertex: ImagePoint, a: ImagePoint, b: ImagePoint): number | null {
  const ux = a.x - vertex.x;
  const uy = a.y - vertex.y;
  const vx = b.x - vertex.x;
  const vy = b.y - vertex.y;
  const leftLength = Math.hypot(ux, uy);
  const rightLength = Math.hypot(vx, vy);
  if (leftLength === 0 || rightLength === 0) return null;
  const dot = (ux * vx + uy * vy) / (leftLength * rightLength);
  const clamped = Math.min(1, Math.max(-1, dot));
  return (Math.acos(clamped) * 180) / Math.PI;
}

/** Positive x is the anterior direction. Zero means that direction is unknown. */
function anteriorSign(points: ProfilePoints): number {
  const { pronasale, subnasale, glabella } = points;
  if (!pronasale || !subnasale) return 0;
  const fromSubnasale = Math.sign(pronasale.x - subnasale.x);
  if (fromSubnasale !== 0) return fromSubnasale;
  if (!glabella) return 0;
  return Math.sign(pronasale.x - glabella.x);
}

function pushCanthalTilts(out: Measurement[], points: readonly ImagePoint[]): void {
  const right = canthalDegrees(
    points[FACE_INDEX.rightExocanthion],
    points[FACE_INDEX.rightEndocanthion],
  );
  const left = canthalDegrees(
    points[FACE_INDEX.leftExocanthion],
    points[FACE_INDEX.leftEndocanthion],
  );
  const rightMetric = right === null
    ? null
    : measurement(
        "canthal_tilt_right",
        "Right canthal tilt",
        right,
        "deg",
        CANTHAL_FORMULA,
        CANTHAL_CAVEAT,
      );
  const leftMetric = left === null
    ? null
    : measurement(
        "canthal_tilt_left",
        "Left canthal tilt",
        left,
        "deg",
        CANTHAL_FORMULA,
        CANTHAL_CAVEAT,
      );
  if (rightMetric) out.push(rightMetric);
  if (leftMetric) out.push(leftMetric);
}

function pushPalpebral(out: Measurement[], landmarks: readonly ImagePoint[]): void {
  const right = palpebralAspect(
    landmarks[FACE_INDEX.rightUpperLid],
    landmarks[FACE_INDEX.rightLowerLid],
    landmarks[FACE_INDEX.rightExocanthion],
    landmarks[FACE_INDEX.rightEndocanthion],
  );
  const left = palpebralAspect(
    landmarks[FACE_INDEX.leftUpperLid],
    landmarks[FACE_INDEX.leftLowerLid],
    landmarks[FACE_INDEX.leftExocanthion],
    landmarks[FACE_INDEX.leftEndocanthion],
  );
  const rightMetric = right === null
    ? null
    : measurement(
        "palpebral_aspect_right",
        "Right palpebral aspect",
        right,
        "ratio",
        PALPEBRAL_FORMULA,
        PALPEBRAL_CAVEAT,
      );
  const leftMetric = left === null
    ? null
    : measurement(
        "palpebral_aspect_left",
        "Left palpebral aspect",
        left,
        "ratio",
        PALPEBRAL_FORMULA,
        PALPEBRAL_CAVEAT,
      );
  if (rightMetric) out.push(rightMetric);
  if (leftMetric) out.push(leftMetric);
}

function pushIntercanthal(out: Measurement[], landmarks: readonly ImagePoint[]): void {
  const biocular = distance(
    landmarks[FACE_INDEX.rightExocanthion],
    landmarks[FACE_INDEX.leftExocanthion],
  );
  if (biocular === 0) return;
  const intercanthal = distance(
    landmarks[FACE_INDEX.rightEndocanthion],
    landmarks[FACE_INDEX.leftEndocanthion],
  );
  const metric = measurement(
    "intercanthal_biocular",
    "Intercanthal to biocular",
    intercanthal / biocular,
    "ratio",
    INTERCANTHAL_FORMULA,
    INTERCANTHAL_CAVEAT,
  );
  if (metric) out.push(metric);
}

function pushFifths(out: Measurement[], points: readonly ImagePoint[]): void {
  const [zygionLeft, zygionRight] = orderByImageX(
    points[FACE_INDEX.rightZygion],
    points[FACE_INDEX.leftZygion],
  );
  const [exoLeft, exoRight] = orderByImageX(
    points[FACE_INDEX.rightExocanthion],
    points[FACE_INDEX.leftExocanthion],
  );
  const [endoLeft, endoRight] = orderByImageX(
    points[FACE_INDEX.rightEndocanthion],
    points[FACE_INDEX.leftEndocanthion],
  );
  const xs = [
    zygionLeft.x,
    exoLeft.x,
    endoLeft.x,
    endoRight.x,
    exoRight.x,
    zygionRight.x,
  ];
  for (let i = 1; i < xs.length; i++) {
    if (!(xs[i - 1] < xs[i])) return;
  }
  const span = xs[xs.length - 1] - xs[0];
  for (let i = 0; i < FIFTHS.length; i++) {
    const fifth = FIFTHS[i];
    const metric = measurement(
      fifth.id,
      fifth.label,
      (xs[i + 1] - xs[i]) / span,
      "ratio",
      fifth.formula,
      FIFTH_CAVEAT,
    );
    if (metric) out.push(metric);
  }
}

function pushThirds(
  out: Measurement[],
  points: readonly ImagePoint[],
  trichion: ImagePoint | undefined,
): void {
  if (!trichion) return;
  const ys = [
    trichion.y,
    points[FACE_INDEX.glabella].y,
    points[FACE_INDEX.subnasale].y,
    points[FACE_INDEX.menton].y,
  ];
  for (let i = 1; i < ys.length; i++) {
    if (!(ys[i - 1] < ys[i])) return;
  }
  const height = ys[3] - ys[0];
  const values = [ys[1] - ys[0], ys[2] - ys[1], ys[3] - ys[2]];
  for (let i = 0; i < THIRDS.length; i++) {
    const third = THIRDS[i];
    const metric = measurement(
      third.id,
      third.label,
      values[i] / height,
      "ratio",
      third.formula,
      THIRD_CAVEAT,
    );
    if (metric) out.push(metric);
  }
}

function pushSymmetry(out: Measurement[], points: readonly ImagePoint[]): void {
  const faceWidth = distance(points[FACE_INDEX.rightZygion], points[FACE_INDEX.leftZygion]);
  if (faceWidth === 0) return;
  const midline =
    (points[FACE_INDEX.rightEndocanthion].x + points[FACE_INDEX.leftEndocanthion].x) / 2;
  let sum = 0;
  for (const [first, second] of SYMMETRY_PAIRS) {
    const a = points[first];
    const b = points[second];
    sum += Math.hypot(2 * midline - a.x - b.x, a.y - b.y);
  }
  const metric = measurement(
    "symmetry_residual",
    "Symmetry residual",
    sum / SYMMETRY_PAIRS.length / faceWidth,
    "ratio",
    SYMMETRY_FORMULA,
    SYMMETRY_CAVEAT,
  );
  if (metric) out.push(metric);
}

function pushJawCheek(out: Measurement[], landmarks: readonly ImagePoint[]): void {
  const cheek = distance(landmarks[FACE_INDEX.rightZygion], landmarks[FACE_INDEX.leftZygion]);
  if (cheek === 0) return;
  const jaw = distance(landmarks[FACE_INDEX.rightGonion], landmarks[FACE_INDEX.leftGonion]);
  const metric = measurement(
    "jaw_cheek_ratio",
    "Jaw to cheek",
    jaw / cheek,
    "ratio",
    JAW_FORMULA,
    JAW_CAVEAT,
    true,
  );
  if (metric) out.push(metric);
}

function elineOffset(points: ProfilePoints, lip: ImagePoint | undefined): number | null {
  const { pronasale, pogonion, subnasale, menton } = points;
  if (!pronasale || !pogonion || !subnasale || !menton || !lip) return null;
  const sign = anteriorSign(points);
  if (sign === 0 || pronasale.y === pogonion.y) return null;
  const lowerFace = distance(subnasale, menton);
  if (lowerFace === 0) return null;
  const t = (lip.y - pronasale.y) / (pogonion.y - pronasale.y);
  const lineX = pronasale.x + t * (pogonion.x - pronasale.x);
  return ((lip.x - lineX) * sign) / lowerFace;
}

function pogonionProjection(points: ProfilePoints): number | null {
  const { pronasale, subnasale, pogonion, menton } = points;
  if (!pronasale || !subnasale || !pogonion || !menton) return null;
  const sign = anteriorSign(points);
  if (sign === 0) return null;
  const lowerFace = distance(subnasale, menton);
  if (lowerFace === 0) return null;
  return ((pogonion.x - subnasale.x) * sign) / lowerFace;
}

export function measureFrontal(input: FrontalInput): Measurement[] {
  if (input.landmarks.length !== FACE_INDEX.count) return [];
  const leveled = levelExocanthions(input.landmarks, input.trichion);
  const out: Measurement[] = [];
  pushCanthalTilts(out, leveled.points);
  pushPalpebral(out, input.landmarks);
  pushIntercanthal(out, input.landmarks);
  pushFifths(out, leveled.points);
  pushThirds(out, leveled.points, leveled.trichion);
  pushSymmetry(out, leveled.points);
  pushJawCheek(out, input.landmarks);
  return out;
}

export function measureProfile(points: ProfilePoints): Measurement[] {
  const out: Measurement[] = [];
  const { pronasale, subnasale, labraleSuperius, labraleInferius } = points;

  if (pronasale && subnasale && labraleSuperius) {
    const angle = interiorDegrees(subnasale, pronasale, labraleSuperius);
    if (angle !== null) {
      const metric = measurement(
        "nasolabial_angle",
        "Nasolabial angle",
        angle,
        "deg",
        NASOLABIAL_FORMULA,
        NASOLABIAL_CAVEAT,
      );
      if (metric) out.push(metric);
    }
  }

  const upper = elineOffset(points, labraleSuperius);
  if (upper !== null) {
    const metric = measurement(
      "eline_upper_lip",
      "Upper lip to E-line",
      upper,
      "ratio",
      ELINE_UPPER_FORMULA,
      ELINE_CAVEAT,
    );
    if (metric) out.push(metric);
  }

  const lower = elineOffset(points, labraleInferius);
  if (lower !== null) {
    const metric = measurement(
      "eline_lower_lip",
      "Lower lip to E-line",
      lower,
      "ratio",
      ELINE_LOWER_FORMULA,
      ELINE_CAVEAT,
    );
    if (metric) out.push(metric);
  }

  const projection = pogonionProjection(points);
  if (projection !== null) {
    const metric = measurement(
      "pogonion_projection",
      "Pogonion projection",
      projection,
      "ratio",
      POGONION_FORMULA,
      POGONION_CAVEAT,
    );
    if (metric) out.push(metric);
  }

  const { gonion, ramusTangent, bodyTangent } = points;
  if (gonion && ramusTangent && bodyTangent) {
    const angle = interiorDegrees(gonion, ramusTangent, bodyTangent);
    if (angle !== null) {
      const metric = measurement(
        "gonial_angle",
        "Gonial angle",
        angle,
        "deg",
        GONIAL_FORMULA,
        GONIAL_CAVEAT,
      );
      if (metric) out.push(metric);
    }
  }

  return out;
}

export function perspectiveWarning(input: FrontalInput): string | null {
  if (input.landmarks.length !== FACE_INDEX.count || input.imageWidth <= 0) return null;
  const faceWidth = distance(
    input.landmarks[FACE_INDEX.rightZygion],
    input.landmarks[FACE_INDEX.leftZygion],
  );
  if (faceWidth / input.imageWidth > PERSPECTIVE_FACE_WIDTH_RATIO) return PERSPECTIVE_WARNING;
  return null;
}
