import "./config.mjs";
import { createServer, type IncomingMessage } from "node:http";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { panel, trends } from "./routes/panel";
import { GET as health } from "./routes/saglik/route";
import { GET as balance } from "./routes/bakiye/route";
import { POST as collect } from "./routes/cek/route";
import { GET as productions, POST as produce } from "./routes/uret/route";
import { GET as readBrain, POST as writeBrain } from "./routes/beyin/[tur]/route";
import { GET as video } from "./routes/video/[id]/route";
import { POST as scan } from "./routes/trendler/tara/route";
import { studio } from "./routes/studio/route";
import { social } from "./routes/social/route";

import { createAgentRoute } from "./lib/ajan";

const agent = createAgentRoute();
const maxBodyBytes = 1024 * 1024;
class BodyTooLarge extends Error {}

async function toRequest(message: IncomingMessage) {
  const headers = new Headers();
  for (const [key, value] of Object.entries(message.headers)) {
    if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
  }
  const method = message.method ?? "GET";
  let body: Uint8Array<ArrayBuffer> | undefined;
  if (method !== "GET" && method !== "HEAD") {
    const parts: Buffer[] = [];
    let bytes = 0;
    for await (const part of message.iterator({ destroyOnReturn: false })) {
      bytes += part.length;
      if (bytes > maxBodyBytes) throw new BodyTooLarge();
      parts.push(part);
    }
    if (bytes) body = Uint8Array.from(Buffer.concat(parts));
  }
  const requestUrl = "http://" + (headers.get("host") ?? "localhost") + (message.url ?? "/");
  return new Request(requestUrl, { method, headers, body });
}

async function dispatch(request: Request) {
  const path = new URL(request.url).pathname;
  const route = request.method + " " + path;
  switch (route) {
    case "GET /api/saglik": return health();
    case "GET /api/bakiye": return balance();
    case "GET /api/panel": return panel();
    case "GET /api/trendler": return trends(request);
    case "GET /api/ajan":
    case "POST /api/ajan": return agent(request);
    case "GET /api/uret": return productions(request);
    case "POST /api/uret": return produce(request);
    case "POST /api/cek": return collect(request);
    case "POST /api/trendler/tara": return scan(request);
  }
  if (path.startsWith("/api/studio/")) return studio(request, path);
  if (path.startsWith("/api/integrations/") || path.startsWith("/api/publish-jobs/") || path.startsWith("/api/media/")) return social(request, path);
  const brain = path.match(/^\/api\/beyin\/([a-z0-9-]+)$/);
  if (brain && ["GET", "POST"].includes(request.method)) {
    const handler = request.method === "GET" ? readBrain : writeBrain;
    return handler(request, { params: Promise.resolve({ tur: brain[1] }) });
  }
  const id = path.match(/^\/api\/video\/([\w-]+)$/);
  if (id && request.method === "GET") return video(request, { params: Promise.resolve({ id: id[1] }) });
  return Response.json({ hata: "Uç nokta bulunamadı." }, { status: 404 });
}

const host = process.env.BACKEND_HOST || "127.0.0.1";
const port = Number(process.env.BACKEND_PORT || 3241);

createServer(async (incoming, outgoing) => {
  try {
    const response = await dispatch(await toRequest(incoming));
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) await pipeline(Readable.from(response.body as unknown as AsyncIterable<Uint8Array>), outgoing);
    else outgoing.end();
  } catch (error) {
    if (outgoing.headersSent) return outgoing.destroy();
    const tooLarge = error instanceof BodyTooLarge;
    if (!tooLarge) console.error(error instanceof Error ? error.name : "Backend error");
    outgoing.writeHead(tooLarge ? 413 : 500, { "Content-Type": "application/json; charset=utf-8" });
    outgoing.end(JSON.stringify({ hata: tooLarge ? "İstek çok büyük." : "Backend işlemi tamamlanamadı." }));
  }
}).listen(port, host, () => console.log(`Content Play backend http://${host}:${port}`));
