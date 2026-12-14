/**
 * OpenAI proxy. Do not console.log the request, its headers, or its body.
 * The key and the measurement JSON must not be written to KV, logs, or traces.
 */
export async function handleChat(_request: Request): Promise<Response> {
  return Response.json({ error: "Chat proxy is not configured." }, { status: 501 });
}
