import { backendUrl } from "@/lib/backend";

async function proxy(request: Request) {
  const url = new URL(request.url);
  const sameOriginRequired = ["/api/trendler/tara", "/api/ajan"].includes(url.pathname);
  const origin = request.headers.get("origin");
  if (request.method !== "GET" && (origin || sameOriginRequired)) {
    const host = request.headers.get("host") ?? url.host;
    const site = request.headers.get("sec-fetch-site");
    if (!origin || !URL.canParse(origin) || new URL(origin).host !== host || (site && site !== "same-origin")) {
      return new Response(null, { status: 403 });
    }
  }

  const instagramCallback = url.pathname === "/api/integrations/instagram/callback";
  const instagramConnect = url.pathname === "/api/integrations/instagram/connect";
  const instagramFailure = () => {
    const home = instagramCallback || url.searchParams.get("return") === "home";
    const location = home ? "/studio/home?net=instagram&ig=error" : "/studio/settings?net=instagram&ig=error#social";
    return new Response(null, { status: 302, headers: { location, "cache-control": "no-store" } });
  };
  const headers = new Headers();
  for (const key of ["accept", "content-type", "range", "sec-fetch-site", "cookie"]) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }
  try {
    const target = backendUrl(url.pathname + url.search);
    if (origin) headers.set("origin", target.origin);
    const options: RequestInit & { duplex: "half" } = { method: request.method, headers, body: request.body,
      cache: "no-store", redirect: "manual", duplex: "half", signal: request.signal };
    const upstream = await fetch(target, options);
    if (request.method === "GET" && (instagramConnect || instagramCallback) && upstream.status >= 500) {
      await upstream.body?.cancel();
      return instagramFailure();
    }
    const forwarded = new Headers();
    for (const key of ["content-type", "content-range", "accept-ranges", "content-length", "cache-control", "location", "set-cookie"]) {
      const value = upstream.headers.get(key);
      if (value) forwarded.set(key, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: forwarded });
  } catch {
    if (request.method === "GET" && (instagramConnect || instagramCallback)) return instagramFailure();
    return Response.json({ hata: "Backend bağlantısı kurulamadı." }, { status: 502 });
  }
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const HEAD = proxy;
