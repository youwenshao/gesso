import { buildConsultationPayload } from "@gesso/schema";
import { useEffect, useState } from "react";
import { useSession } from "../session";
import {
  DEFAULT_ANTHROPIC_MODEL,
  DEFAULT_OPENAI_MODEL,
  anthropicBody,
  openaiBody,
  readAnthropicText,
  readOpenAIText,
  readProviderError,
} from "./prompt";

type Provider = "anthropic" | "openai";

const KEY = "gesso.byok";
const PROVIDER = "gesso.provider";
const MODEL_ANTHROPIC = "gesso.model.anthropic";
const MODEL_OPENAI = "gesso.model.openai";
const DISCLOSED = "gesso.chatDisclosed";

function stored(name: string): string {
  try {
    return localStorage.getItem(name) ?? "";
  } catch {
    return "";
  }
}

export function Consult() {
  const session = useSession();
  const [provider, setProvider] = useState<Provider>("anthropic");
  const [anthropicModel, setAnthropicModel] = useState(DEFAULT_ANTHROPIC_MODEL);
  const [openaiModel, setOpenaiModel] = useState(DEFAULT_OPENAI_MODEL);
  const [key, setKey] = useState("");
  const [disclosed, setDisclosed] = useState(false);
  const [question, setQuestion] = useState("Explain these measurements in plain language.");
  const [reply, setReply] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const savedProvider = stored(PROVIDER);
    if (savedProvider === "anthropic" || savedProvider === "openai") setProvider(savedProvider);
    setAnthropicModel(stored(MODEL_ANTHROPIC) || DEFAULT_ANTHROPIC_MODEL);
    setOpenaiModel(stored(MODEL_OPENAI) || DEFAULT_OPENAI_MODEL);
    setKey(stored(KEY));
    try {
      setDisclosed(sessionStorage.getItem(DISCLOSED) === "yes");
    } catch {
      setDisclosed(false);
    }
  }, []);

  function remember(name: string, value: string) {
    try {
      if (value) localStorage.setItem(name, value);
      else localStorage.removeItem(name);
    } catch {
      /* private mode */
    }
  }

  const model = provider === "anthropic" ? anthropicModel : openaiModel;
  const profile =
    session.selfDescribed.ageBand || session.selfDescribed.sex ? session.selfDescribed : undefined;

  async function send() {
    if (!key.trim() || !disclosed || sending) return;
    setSending(true);
    setError(null);
    const payload = buildConsultationPayload({
      measurements: session.measurements,
      constraints: session.constraints,
      recommendation: session.recommendation,
      profile,
    });
    try {
      const response =
        provider === "anthropic"
          ? await fetch("https://api.anthropic.com/v1/messages", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "x-api-key": key.trim(),
                "anthropic-version": "2023-06-01",
                "anthropic-dangerous-direct-browser-access": "true",
              },
              body: JSON.stringify(anthropicBody(payload, question, model)),
            })
          : await fetch("/api/chat", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${key.trim()}`,
              },
              body: JSON.stringify(openaiBody(payload, question, model)),
            });
      const body: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        setReply("");
        setError(readProviderError(body, response.status));
        return;
      }
      const text = provider === "anthropic" ? readAnthropicText(body) : readOpenAIText(body);
      setReply(text || "The provider returned no text.");
    } catch (caught) {
      setReply("");
      setError(caught instanceof Error ? caught.message : "The request did not complete.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="consult" id="consult" aria-label="Consultation">
      <header className="section-head">
        <p className="eyebrow">Consult</p>
        <h2>Explain the JSON. Do not replace the table.</h2>
      </header>
      <p>The reply sits beside the measurements above. It cannot add a number that was not measured.</p>

      <div className="fields">
        <label>
          Provider
          <select
            value={provider}
            onChange={(event) => {
              const next = event.target.value as Provider;
              setProvider(next);
              remember(PROVIDER, next);
            }}
          >
            <option value="anthropic">Anthropic</option>
            <option value="openai">OpenAI</option>
          </select>
        </label>
        <label>
          Model
          <input
            value={model}
            spellCheck={false}
            onChange={(event) => {
              if (provider === "anthropic") {
                setAnthropicModel(event.target.value);
                remember(MODEL_ANTHROPIC, event.target.value);
              } else {
                setOpenaiModel(event.target.value);
                remember(MODEL_OPENAI, event.target.value);
              }
            }}
          />
        </label>
        <label>
          API key
          <input
            type="password"
            autoComplete="off"
            value={key}
            placeholder="Stored only in this browser"
            onChange={(event) => {
              setKey(event.target.value);
              remember(KEY, event.target.value);
            }}
          />
        </label>
      </div>
      <div className="actions">
        <button
          type="button"
          onClick={() => {
            setKey("");
            remember(KEY, "");
          }}
        >
          Forget key
        </button>
      </div>

      <label className="ack">
        <input
          type="checkbox"
          checked={disclosed}
          onChange={(event) => {
            setDisclosed(event.target.checked);
            try {
              sessionStorage.setItem(DISCLOSED, event.target.checked ? "yes" : "no");
            } catch {
              /* ignore */
            }
          }}
        />
        <span>The measurement JSON and this message go to the chosen provider. The photo is not included.</span>
      </label>

      <label className="question">
        Question
        <textarea value={question} rows={4} onChange={(event) => setQuestion(event.target.value)} />
      </label>

      {!key.trim() ? <p className="notice">A key saved in this browser is required.</p> : null}
      {error ? <p className="notice">{error}</p> : null}

      <div className="actions">
        <button type="button" disabled={!key.trim() || !disclosed || sending} onClick={() => void send()}>
          {sending ? "Sending" : "Ask"}
        </button>
      </div>
      {reply ? <p className="reply">{reply}</p> : null}
    </section>
  );
}
