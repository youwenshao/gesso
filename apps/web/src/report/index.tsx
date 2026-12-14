import { CONSULTATION_DISCLAIMER, PRIORITIES, type Measurement, type StoredScan } from "@gesso/schema";
import { useEffect, useState } from "react";
import { clearScans, listScans, saveScan } from "../history";
import { setAcknowledged, useSession } from "../session";

function formatValue(metric: Measurement): string {
  return metric.unit === "deg" ? metric.value.toFixed(1) : metric.value.toFixed(3);
}

function priorityLabel(id: string): string {
  return PRIORITIES.find((item) => item.id === id)?.label ?? id;
}

export function Report() {
  const session = useSession();
  const [scans, setScans] = useState<StoredScan[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  async function refresh() {
    try {
      setScans(await listScans());
      setHistoryError(null);
    } catch (error) {
      setHistoryError(error instanceof Error ? error.message : "Could not read scans on this device.");
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const selected = scans.find((scan) => scan.id === selectedId) ?? null;
  const deltas = selected
    ? session.measurements.flatMap((metric) => {
        const previous = selected.measurements.find((item) => item.id === metric.id);
        if (!previous) return [];
        return [{ ...metric, delta: metric.value - previous.value }];
      })
    : [];

  return (
    <section className="report" id="report" aria-label="Report">
      <header className="section-head">
        <p className="eyebrow">Report</p>
        <h2>The table is the measurement.</h2>
      </header>
      <p className="disclaimer">{CONSULTATION_DISCLAIMER}</p>

      {session.measurements.length === 0 ? (
        <p className="empty">Measurements appear after a frontal face is found or profile points are placed.</p>
      ) : (
        <ol className="metrics">
          {session.measurements.map((metric, index) => (
            <li key={metric.id}>
              <span className="metric-index">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <div className="metric-line">
                  <h3>{metric.label}</h3>
                  {metric.proxy ? <span className="proxy">Proxy</span> : null}
                  <span className="metric-value">
                    {formatValue(metric)}
                    <span className="unit">{metric.unit === "deg" ? "°" : ""}</span>
                  </span>
                </div>
                <p>{metric.formula}</p>
                <p className="fine">{metric.caveat}</p>
              </div>
            </li>
          ))}
        </ol>
      )}

      <label className="ack">
        <input
          type="checkbox"
          checked={session.constraints.tier34Acknowledged}
          onChange={(event) => setAcknowledged(event.target.checked)}
        />
        <span>
          Tier 3 and 4 are higher-risk clinical procedures. Checking this only reveals their names. It is not a medical assessment. If distress about appearance is hard to put down, talk with a clinician.
        </span>
      </label>
      {session.recommendation.withheldNote ? <p className="notice">{session.recommendation.withheldNote}</p> : null}

      {!session.constraints.tier34Acknowledged && session.recommendation.lockedTiers.length > 0 ? (
        <ul className="locked">
          {session.recommendation.lockedTiers.map((tier) => (
            <li key={`${tier.tier}-${tier.region}`}>
              Tier {tier.tier} · {priorityLabel(tier.region)} · {tier.count} {tier.count === 1 ? "option" : "options"} hidden
            </li>
          ))}
        </ul>
      ) : null}

      <div className="bundles">
        {session.recommendation.bundles.map((bundle) => (
          <article key={bundle.id}>
            <h3>{bundle.title}</h3>
            <p>{bundle.summary}</p>
            {bundle.notes.map((note) => (
              <p key={note} className="fine">
                {note}
              </p>
            ))}
            {bundle.items.length > 0 ? (
              <ol>
                {bundle.items.map((item) => (
                  <li key={item.id}>
                    <span className="tier">
                      Tier {item.tier} · {item.venue}
                    </span>
                    <strong>{item.name}</strong>
                    <p>{item.summary}</p>
                    <p className="fine">
                      Risk: {item.risk} Reversibility: {item.reversibility}
                    </p>
                  </li>
                ))}
              </ol>
            ) : null}
          </article>
        ))}
      </div>

      <div className="history">
        <h3>On this device</h3>
        <div className="actions">
          <button
            type="button"
            disabled={!session.frontalBlob && !session.profileBlob && session.measurements.length === 0}
            onClick={() => {
              void saveScan({
                id: crypto.randomUUID(),
                createdAt: new Date().toISOString(),
                measurements: session.measurements,
                constraints: session.constraints,
                recommendation: session.recommendation,
                selfDescribed: session.selfDescribed,
                frontal: session.frontalBlob,
                profilePhoto: session.profileBlob,
              }).then(refresh);
            }}
          >
            Save on this device
          </button>
          <button
            type="button"
            onClick={() => {
              void clearScans().then(() => {
                setSelectedId(null);
                return refresh();
              });
            }}
          >
            Clear scans
          </button>
        </div>
        {historyError ? <p className="notice">{historyError}</p> : null}
        {scans.length === 0 ? <p className="fine">No saved scans yet.</p> : null}
        <ul className="scan-list">
          {scans.map((scan) => (
            <li key={scan.id}>
              <button type="button" aria-pressed={scan.id === selectedId} onClick={() => setSelectedId(scan.id)}>
                {new Date(scan.createdAt).toLocaleString()}
              </button>
            </li>
          ))}
        </ul>
        {selected && deltas.length > 0 ? (
          <ul className="deltas">
            {deltas.map((metric) => (
              <li key={metric.id}>
                <span>{metric.label}</span>
                <span className="metric-value">
                  {metric.delta > 0 ? "+" : ""}
                  {metric.unit === "deg" ? metric.delta.toFixed(1) : metric.delta.toFixed(3)}
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        {selected && deltas.length === 0 ? <p className="fine">No shared measurements to compare.</p> : null}
      </div>
    </section>
  );
}
