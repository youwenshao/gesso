import { FACE_INDEX, type ImagePoint, type Measurement, type ProfilePoints } from "@gesso/schema";
import { describe, expect, it } from "vitest";
import { measureFrontal, measureProfile, perspectiveWarning } from "./index";

function blank(): ImagePoint[] {
  return Array.from({ length: FACE_INDEX.count }, () => ({ x: 0, y: 0 }));
}

function withPoints(points: Record<number, ImagePoint>, trichion?: ImagePoint) {
  const landmarks = blank();
  for (const [index, point] of Object.entries(points)) landmarks[Number(index)] = point;
  return measureFrontal({ landmarks, trichion, imageWidth: 1000, imageHeight: 1000 });
}

function byId(measurements: Measurement[], id: string) {
  const found = measurements.find((metric) => metric.id === id);
  expect(found, id).toBeDefined();
  return found!;
}

function rotate(point: ImagePoint, degrees: number): ImagePoint {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos };
}

describe("measureFrontal", () => {
  it("returns nothing when the landmark count is short", () => {
    expect(measureFrontal({ landmarks: [], imageWidth: 100, imageHeight: 100 })).toEqual([]);
  });

  it("measures positive canthal tilt and keeps it after a roll", () => {
    const eyes: Record<number, ImagePoint> = {
      [FACE_INDEX.rightEndocanthion]: { x: 100, y: 100 },
      [FACE_INDEX.rightExocanthion]: { x: 80, y: 90 },
      [FACE_INDEX.leftEndocanthion]: { x: 180, y: 100 },
      [FACE_INDEX.leftExocanthion]: { x: 200, y: 90 },
    };
    const level = withPoints(eyes);
    expect(byId(level, "canthal_tilt_right").value).toBeCloseTo(26.565, 2);
    expect(byId(level, "canthal_tilt_left").value).toBeCloseTo(26.565, 2);

    const rolled: Record<number, ImagePoint> = {};
    for (const [index, point] of Object.entries(eyes)) rolled[Number(index)] = rotate(point, 10);
    const corrected = withPoints(rolled);
    expect(byId(corrected, "canthal_tilt_right").value).toBeCloseTo(26.565, 1);
    expect(byId(corrected, "canthal_tilt_left").value).toBeCloseTo(26.565, 1);
    expect(byId(level, "canthal_tilt_right").formula).toMatch(/image-plane/i);
    expect(byId(level, "canthal_tilt_right").caveat).toMatch(/not a clinical cephalometric/i);
  });

  it("measures palpebral aspect and the intercanthal ratio", () => {
    const metrics = withPoints({
      [FACE_INDEX.rightUpperLid]: { x: 90, y: 90 },
      [FACE_INDEX.rightLowerLid]: { x: 90, y: 110 },
      [FACE_INDEX.rightExocanthion]: { x: 70, y: 100 },
      [FACE_INDEX.rightEndocanthion]: { x: 110, y: 100 },
      [FACE_INDEX.leftUpperLid]: { x: 190, y: 90 },
      [FACE_INDEX.leftLowerLid]: { x: 190, y: 110 },
      [FACE_INDEX.leftExocanthion]: { x: 210, y: 100 },
      [FACE_INDEX.leftEndocanthion]: { x: 170, y: 100 },
    });
    expect(byId(metrics, "palpebral_aspect_right").value).toBeCloseTo(0.5, 5);
    expect(byId(metrics, "palpebral_aspect_left").value).toBeCloseTo(0.5, 5);
    expect(byId(metrics, "intercanthal_biocular").value).toBeCloseTo(60 / 140, 5);
  });

  it("splits zygion-proxy fifths and omits them when the face is crossed", () => {
    const metrics = withPoints({
      [FACE_INDEX.rightZygion]: { x: 0, y: 50 },
      [FACE_INDEX.rightExocanthion]: { x: 10, y: 50 },
      [FACE_INDEX.rightEndocanthion]: { x: 30, y: 50 },
      [FACE_INDEX.leftEndocanthion]: { x: 50, y: 50 },
      [FACE_INDEX.leftExocanthion]: { x: 70, y: 50 },
      [FACE_INDEX.leftZygion]: { x: 100, y: 50 },
    });
    expect(byId(metrics, "fifth_1").value).toBeCloseTo(0.1, 5);
    expect(byId(metrics, "fifth_2").value).toBeCloseTo(0.2, 5);
    expect(byId(metrics, "fifth_3").value).toBeCloseTo(0.2, 5);
    expect(byId(metrics, "fifth_4").value).toBeCloseTo(0.2, 5);
    expect(byId(metrics, "fifth_5").value).toBeCloseTo(0.3, 5);
    expect(byId(metrics, "fifth_1").caveat).toMatch(/not a target of equality/i);

    const crossed = withPoints({
      [FACE_INDEX.rightZygion]: { x: 0, y: 50 },
      [FACE_INDEX.rightExocanthion]: { x: 40, y: 50 },
      [FACE_INDEX.rightEndocanthion]: { x: 20, y: 50 },
      [FACE_INDEX.leftEndocanthion]: { x: 50, y: 50 },
      [FACE_INDEX.leftExocanthion]: { x: 70, y: 50 },
      [FACE_INDEX.leftZygion]: { x: 100, y: 50 },
    });
    expect(crossed.some((metric) => metric.id.startsWith("fifth_"))).toBe(false);
  });

  it("reports facial thirds only after a hairline is placed", () => {
    const points = {
      [FACE_INDEX.rightExocanthion]: { x: 0, y: 50 },
      [FACE_INDEX.leftExocanthion]: { x: 100, y: 50 },
      [FACE_INDEX.glabella]: { x: 0, y: 30 },
      [FACE_INDEX.subnasale]: { x: 0, y: 60 },
      [FACE_INDEX.menton]: { x: 0, y: 90 },
    };
    const missing = withPoints(points);
    expect(missing.some((metric) => metric.id.startsWith("third_"))).toBe(false);

    const thirds = withPoints(points, { x: 0, y: 0 });
    expect(byId(thirds, "third_upper").value).toBeCloseTo(1 / 3, 5);
    expect(byId(thirds, "third_middle").value).toBeCloseTo(1 / 3, 5);
    expect(byId(thirds, "third_lower").value).toBeCloseTo(1 / 3, 5);
    expect(byId(thirds, "third_upper").caveat).toMatch(/equal thirds are not a target/i);
  });

  it("measures symmetry and the jaw-to-cheek proxy", () => {
    const symmetric = {
      [FACE_INDEX.rightEndocanthion]: { x: 40, y: 50 },
      [FACE_INDEX.leftEndocanthion]: { x: 60, y: 50 },
      [FACE_INDEX.rightExocanthion]: { x: 20, y: 50 },
      [FACE_INDEX.leftExocanthion]: { x: 80, y: 50 },
      [FACE_INDEX.rightUpperLid]: { x: 30, y: 40 },
      [FACE_INDEX.leftUpperLid]: { x: 70, y: 40 },
      [FACE_INDEX.rightLowerLid]: { x: 30, y: 60 },
      [FACE_INDEX.leftLowerLid]: { x: 70, y: 60 },
      [FACE_INDEX.rightZygion]: { x: 0, y: 50 },
      [FACE_INDEX.leftZygion]: { x: 100, y: 50 },
      [FACE_INDEX.rightGonion]: { x: 10, y: 80 },
      [FACE_INDEX.leftGonion]: { x: 90, y: 80 },
    };
    const even = withPoints(symmetric);
    expect(byId(even, "symmetry_residual").value).toBeCloseTo(0, 5);
    const jaw = byId(even, "jaw_cheek_ratio");
    expect(jaw.value).toBeCloseTo(0.8, 5);
    expect(jaw.proxy).toBe(true);
    expect(jaw.caveat).toMatch(/not palpated/i);

    const shifted = withPoints({
      ...symmetric,
      [FACE_INDEX.leftZygion]: { x: 110, y: 50 },
    });
    expect(byId(shifted, "symmetry_residual").value).toBeGreaterThan(0);
  });
});

describe("perspectiveWarning", () => {
  it("warns only when the face fills more than half the frame", () => {
    const narrow = blank();
    narrow[FACE_INDEX.rightZygion] = { x: 0, y: 0 };
    narrow[FACE_INDEX.leftZygion] = { x: 40, y: 0 };
    expect(perspectiveWarning({ landmarks: narrow, imageWidth: 100, imageHeight: 100 })).toBeNull();

    const wide = blank();
    wide[FACE_INDEX.rightZygion] = { x: 0, y: 0 };
    wide[FACE_INDEX.leftZygion] = { x: 60, y: 0 };
    expect(perspectiveWarning({ landmarks: wide, imageWidth: 100, imageHeight: 100 })).toMatch(/perspective/i);
    expect(perspectiveWarning({ landmarks: [], imageWidth: 100, imageHeight: 100 })).toBeNull();
  });
});

describe("measureProfile", () => {
  it("measures a right nasolabial angle", () => {
    const metrics = measureProfile({
      subnasale: { x: 0, y: 0 },
      pronasale: { x: 0, y: -10 },
      labraleSuperius: { x: 10, y: 0 },
    });
    expect(byId(metrics, "nasolabial_angle").value).toBeCloseTo(90, 5);
    expect(byId(metrics, "nasolabial_angle").caveat).toMatch(/not a 3D cephalometric/i);
  });

  it("signs the E-line and pogonion against the anterior direction", () => {
    const base: ProfilePoints = {
      subnasale: { x: 0, y: 0 },
      menton: { x: 0, y: 100 },
      pronasale: { x: 20, y: 10 },
      pogonion: { x: 0, y: 80 },
    };
    const onLine = measureProfile({ ...base, labraleSuperius: { x: 80 / 7, y: 40 } });
    expect(byId(onLine, "eline_upper_lip").value).toBeCloseTo(0, 5);

    const anterior = measureProfile({ ...base, labraleSuperius: { x: 80 / 7 + 10, y: 40 } });
    expect(byId(anterior, "eline_upper_lip").value).toBeCloseTo(0.1, 5);

    const posterior = measureProfile({ ...base, labraleInferius: { x: 80 / 7 - 10, y: 40 } });
    expect(byId(posterior, "eline_lower_lip").value).toBeCloseTo(-0.1, 5);

    const projection = measureProfile({
      subnasale: { x: 0, y: 0 },
      pronasale: { x: 10, y: -5 },
      pogonion: { x: -4, y: 20 },
      menton: { x: 0, y: 40 },
    });
    expect(byId(projection, "pogonion_projection").value).toBeCloseTo(-0.1, 5);
    expect(byId(projection, "pogonion_projection").caveat).toMatch(/not millimeters/i);
  });

  it("measures the gonial angle only when both tangents are placed", () => {
    const full = measureProfile({
      gonion: { x: 0, y: 0 },
      ramusTangent: { x: 0, y: -10 },
      bodyTangent: { x: 10, y: 0 },
    });
    expect(byId(full, "gonial_angle").value).toBeCloseTo(90, 5);

    const missing = measureProfile({
      subnasale: { x: 0, y: 0 },
      pronasale: { x: 0, y: -10 },
      labraleSuperius: { x: 10, y: 0 },
      gonion: { x: 0, y: 0 },
      bodyTangent: { x: 10, y: 0 },
    });
    expect(missing.some((metric) => metric.id === "gonial_angle")).toBe(false);
    expect(missing.some((metric) => metric.id === "nasolabial_angle")).toBe(true);
  });
});
