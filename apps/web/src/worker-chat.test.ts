import { afterEach, describe, expect, it, vi } from "vitest";
import { handleChat } from "../worker/chat";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("OpenAI proxy", () => {
  it("rejects anything that is not a POST with a key", async () => {
    const get = await handleChat(new Request("https://gesso.test/api/chat"));
    expect(get.status).toBe(405);
    const missing = await handleChat(
      new Request("https://gesso.test/api/chat", { method: "POST", body: "{}" }),
    );
    expect(missing.status).toBe(401);
  });

  it("forwards the body and does not log the key", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const seen: { url?: string; authorization?: string; body?: string } = {};
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        const headers = new Headers(init?.headers);
        seen.url = url;
        seen.authorization = headers.get("Authorization") ?? undefined;
        seen.body = typeof init?.body === "string" ? init.body : undefined;
        return new Response(JSON.stringify({ choices: [] }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }),
    );
    const response = await handleChat(
      new Request("https://gesso.test/api/chat", {
        method: "POST",
        headers: { Authorization: "Bearer secret-key", "Content-Type": "application/json" },
        body: JSON.stringify({ model: "gpt-4.1", messages: [] }),
      }),
    );
    expect(response.status).toBe(200);
    expect(seen.url).toBe("https://api.openai.com/v1/chat/completions");
    expect(seen.authorization).toBe("Bearer secret-key");
    expect(seen.body).toContain("gpt-4.1");
    expect(log).not.toHaveBeenCalled();
  });
});
