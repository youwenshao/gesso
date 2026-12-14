import { CONSULTATION_DISCLAIMER, CONSULTATION_RULES, type ConsultationPayload } from "@gesso/schema";

export const DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-4-5";
export const DEFAULT_OPENAI_MODEL = "gpt-4.1";

function systemText(): string {
  return `${CONSULTATION_RULES}\n${CONSULTATION_DISCLAIMER}`;
}

export function anthropicBody(payload: ConsultationPayload, question: string, model: string) {
  return {
    model,
    max_tokens: 1024,
    system: systemText(),
    messages: [{ role: "user" as const, content: `${question.trim()}\n${JSON.stringify(payload)}` }],
  };
}

export function openaiBody(payload: ConsultationPayload, question: string, model: string) {
  return {
    model,
    messages: [
      { role: "system" as const, content: systemText() },
      { role: "user" as const, content: `${question.trim()}\n${JSON.stringify(payload)}` },
    ],
  };
}

export function readProviderError(body: unknown, status: number): string {
  if (body && typeof body === "object" && "error" in body) {
    const error = (body as { error?: { message?: string } | string }).error;
    if (typeof error === "string" && error.trim()) return error;
    if (error && typeof error === "object" && typeof error.message === "string" && error.message.trim()) {
      return error.message;
    }
  }
  return `The provider returned ${status}.`;
}

export function readAnthropicText(body: unknown): string {
  if (!body || typeof body !== "object" || !("content" in body)) return "";
  const content = (body as { content?: { type?: string; text?: string }[] }).content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((block) => block.type === "text" && typeof block.text === "string")
    .map((block) => block.text)
    .join("\n");
}

export function readOpenAIText(body: unknown): string {
  if (!body || typeof body !== "object" || !("choices" in body)) return "";
  const choices = (body as { choices?: { message?: { content?: string } }[] }).choices;
  const content = choices?.[0]?.message?.content;
  return typeof content === "string" ? content : "";
}
