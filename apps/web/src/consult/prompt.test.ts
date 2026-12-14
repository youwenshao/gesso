import { buildConsultationPayload, CONSULTATION_RULES } from "@gesso/schema";
import { describe, expect, it } from "vitest";
import { anthropicBody, openaiBody, readAnthropicText, readOpenAIText, readProviderError } from "./prompt";

const payload = buildConsultationPayload({
  measurements: [],
  constraints: {
    priorities: ["chin"],
    downtime: "none",
    budget: "free",
    tier34Acknowledged: false,
  },
  recommendation: { bundles: [], lockedTiers: [] },
});

describe("consultation requests", () => {
  it("keeps the photo out and includes the measurement rules", () => {
    const anthropic = anthropicBody(payload, "What can the ratios support?", "claude-sonnet-4-5");
    const openai = openaiBody(payload, "What can the ratios support?", "gpt-4.1");
    expect(payload.photoIncluded).toBe(false);
    expect(anthropic.system).toContain(CONSULTATION_RULES);
    expect(anthropic.messages[0].content).toContain('"photoIncluded":false');
    expect(openai.messages[0].content).toContain(CONSULTATION_RULES);
    expect(openai.messages[1].content).toContain('"photoIncluded":false');
  });

  it("reads provider text and hides nothing but the error message", () => {
    expect(readAnthropicText({ content: [{ type: "text", text: "The table already has the ratio." }] })).toBe(
      "The table already has the ratio.",
    );
    expect(readOpenAIText({ choices: [{ message: { content: "No new number." } }] })).toBe("No new number.");
    expect(readProviderError({ error: { message: "Invalid API key." } }, 401)).toBe("Invalid API key.");
    expect(readProviderError({}, 500)).toBe("The provider returned 500.");
  });
});
