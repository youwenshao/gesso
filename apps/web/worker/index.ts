import { handleChat } from "./chat";

export interface Env {
  ASSETS: Fetcher;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/api/chat") {
      return handleChat(request);
    }
    return env.ASSETS.fetch(request);
  },
};
