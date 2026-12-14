import {
  FACE_INDEX,
  PRIORITIES,
  PROFILE_POINT_IDS,
  type PriorityId,
  type ProfilePointId,
} from "@gesso/schema";
import { captureFrame, detectFace, readImage } from "./landmarker";
import { PhotoStage, type Handle } from "./stage";
import {
  addProfilePoint,
  moveLandmark,
  moveProfilePoint,
  moveTrichion,
  placeHairline,
  setBudget,
  setBusy,
  setDowntime,
  setFaceMessage,
  setFrontal,
  setProfile,
  setSelfDescribed,
  togglePriority,
  useSession,
} from "../session";

const NAMED_LANDMARKS = (Object.entries(FACE_INDEX) as [string, number][]).filter(
  ([name]) => name !== "count",
);

const PROFILE_LABELS: Record<ProfilePointId, string> = {
  glabella: "Glabella",
  pronasale: "Pronasale",
  subnasale: "Subnasale",
  labraleSuperius: "Upper lip",
  labraleInferius: "Lower lip",
  pogonion: "Pogonion",
  menton: "Menton",
  gonion: "Gonion",
  ramusTangent: "Ramus",
  bodyTangent: "Jaw body",
};

function landmarkLabel(name: string): string {
  return name.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase());
}

async function takeFrontal(blob: Blob) {
  setBusy(true);
  setFaceMessage(null);
  try {
    const { image, url } = await readImage(blob);
    try {
      const landmarks = await detectFace(image);
      setFrontal(blob, image, landmarks, landmarks ? null : "No face found.");
    } finally {
      URL.revokeObjectURL(url);
    }
  } catch (error) {
    setFaceMessage(error instanceof Error ? error.message : "Could not read that image.");
  } finally {
    setBusy(false);
  }
}

async function takeProfile(blob: Blob) {
  setBusy(true);
  try {
    const { image, url } = await readImage(blob);
    setProfile(blob, image);
    URL.revokeObjectURL(url);
  } catch (error) {
    setFaceMessage(error instanceof Error ? error.message : "Could not read that image.");
  } finally {
    setBusy(false);
  }
}

export function Capture() {
  const session = useSession();
  const frontalHandles: Handle[] = [];
  if (session.landmarks) {
    for (const [name, index] of NAMED_LANDMARKS) {
      const point = session.landmarks[index];
      if (point) frontalHandles.push({ id: `lm-${index}`, point, label: landmarkLabel(name) });
    }
  }
  if (session.trichion) {
    frontalHandles.push({ id: "trichion", point: session.trichion, label: "Hairline" });
  }

  const profileHandles: Handle[] = PROFILE_POINT_IDS.flatMap((id) => {
    const point = session.profilePoints[id];
    return point ? [{ id, point, label: PROFILE_LABELS[id] }] : [];
  });

  return (
    <section className="capture" id="capture" aria-label="Capture">
      <header className="mast">
        <p className="eyebrow">Gesso · on this device</p>
        <h1>A measurement, not a score.</h1>
        <p className="lede">
          Two photos stay in this browser. The numbers are angles and ratios on the picture you took. A phone frame has no millimeter scale.
        </p>
        <nav className="jumps" aria-label="Sections">
          <a href="#capture">Capture</a>
          <a href="#report">Report</a>
          <a href="#consult">Consult</a>
        </nav>
      </header>

      <div className="plates">
        <article className="plate">
          <div className="plate-head">
            <h2>Frontal</h2>
            <p>Step back so the face does not fill the frame. A front camera at arm’s length exaggerates the nose and jaw.</p>
          </div>
          {session.frontalUrl ? (
            <PhotoStage
              url={session.frontalUrl}
              width={session.frontalWidth}
              height={session.frontalHeight}
              dots={session.landmarks ?? []}
              handles={frontalHandles}
              onMove={(id, point) => {
                if (id === "trichion") moveTrichion(point);
                else moveLandmark(Number(id.slice(3)), point);
              }}
            />
          ) : (
            <div className="stage empty-stage">
              <p>No frontal photo yet.</p>
            </div>
          )}
          <div className="actions">
            <label className="file">
              Choose frontal photo
              <input
                type="file"
                accept="image/*"
                capture="user"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void takeFrontal(file);
                  event.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              disabled={session.busy}
              onClick={() => {
                void captureFrame("user")
                  .then((blob) => takeFrontal(blob))
                  .catch((error: unknown) => {
                    setFaceMessage(error instanceof Error ? error.message : "Camera unavailable.");
                  });
              }}
            >
              Use front camera
            </button>
            <button type="button" disabled={!session.landmarks || session.busy} onClick={placeHairline}>
              Place hairline
            </button>
          </div>
          <p className="fine">The hairline is placed by hand. The mesh has no trichion.</p>
          {session.faceMessage ? <p className="notice">{session.faceMessage}</p> : null}
          {session.perspective ? <p className="notice">{session.perspective}</p> : null}
        </article>

        <article className="plate">
          <div className="plate-head">
            <h2>Profile</h2>
            <p>Hold the profile upright. Angles use the image vertical. This is not a millimeter scan.</p>
          </div>
          {session.profileUrl ? (
            <PhotoStage
              url={session.profileUrl}
              width={session.profileWidth}
              height={session.profileHeight}
              dots={[]}
              handles={profileHandles}
              onMove={(id, point) => moveProfilePoint(id as ProfilePointId, point)}
            />
          ) : (
            <div className="stage empty-stage">
              <p>No profile photo yet.</p>
            </div>
          )}
          <div className="actions">
            <label className="file">
              Choose profile photo
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void takeProfile(file);
                  event.target.value = "";
                }}
              />
            </label>
            <button
              type="button"
              disabled={session.busy}
              onClick={() => {
                void captureFrame("environment")
                  .then((blob) => takeProfile(blob))
                  .catch((error: unknown) => {
                    setFaceMessage(error instanceof Error ? error.message : "Camera unavailable.");
                  });
              }}
            >
              Use camera
            </button>
          </div>
          <p className="fine">Marks start in a column. Drag each one onto the profile before reading the numbers.</p>
          <div className="actions">
            <button type="button" disabled={!session.profileUrl || Boolean(session.profilePoints.gonion)} onClick={() => addProfilePoint("gonion")}>
              Add gonion
            </button>
            <button type="button" disabled={!session.profileUrl || Boolean(session.profilePoints.ramusTangent)} onClick={() => addProfilePoint("ramusTangent")}>
              Add ramus point
            </button>
            <button type="button" disabled={!session.profileUrl || Boolean(session.profilePoints.bodyTangent)} onClick={() => addProfilePoint("bodyTangent")}>
              Add jaw body point
            </button>
          </div>
        </article>
      </div>

      <fieldset className="priorities">
        <legend>What you want to look at</legend>
        <div className="choice-row">
          {PRIORITIES.map((priority) => {
            const pressed = session.constraints.priorities.includes(priority.id as PriorityId);
            return (
              <button
                key={priority.id}
                type="button"
                aria-pressed={pressed}
                onClick={() => togglePriority(priority.id)}
              >
                {priority.label}
              </button>
            );
          })}
        </div>
        <div className="fields">
          <label>
            Downtime
            <select
              value={session.constraints.downtime}
              onChange={(event) => setDowntime(event.target.value as typeof session.constraints.downtime)}
            >
              <option value="none">None</option>
              <option value="short">Short</option>
              <option value="open">Open</option>
            </select>
          </label>
          <label>
            Budget
            <select
              value={session.constraints.budget}
              onChange={(event) => setBudget(event.target.value as typeof session.constraints.budget)}
            >
              <option value="free">Free</option>
              <option value="modest">Modest</option>
              <option value="open">Open</option>
            </select>
          </label>
          <label>
            Age band
            <select
              value={session.selfDescribed.ageBand ?? ""}
              onChange={(event) =>
                setSelfDescribed({
                  ageBand: event.target.value
                    ? (event.target.value as NonNullable<typeof session.selfDescribed.ageBand>)
                    : undefined,
                })
              }
            >
              <option value="">Leave blank</option>
              <option value="18_24">18–24</option>
              <option value="25_34">25–34</option>
              <option value="35_44">35–44</option>
              <option value="45_54">45–54</option>
              <option value="55_plus">55+</option>
            </select>
          </label>
          <label>
            Sex
            <select
              value={session.selfDescribed.sex ?? ""}
              onChange={(event) =>
                setSelfDescribed({
                  sex: event.target.value
                    ? (event.target.value as NonNullable<typeof session.selfDescribed.sex>)
                    : undefined,
                })
              }
            >
              <option value="">Leave blank</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="unspecified">Unspecified</option>
            </select>
          </label>
        </div>
        <p className="fine">Age and sex are sent only if you fill them in and open the chat. They are not a population norm.</p>
      </fieldset>
    </section>
  );
}
