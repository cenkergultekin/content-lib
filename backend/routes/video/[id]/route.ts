import { readFileSync } from "node:fs";
import { videoYolu } from "../../../lib/kaynak";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const yol = videoYolu((await params).id);
  if (!yol) return new Response(null, { status: 404 });
  const veri = readFileSync(yol);
  const aralik = req.headers.get("range")?.match(/bytes=(\d+)-(\d*)/);
  const ortak = { "Content-Type": "video/mp4", "Accept-Ranges": "bytes", "Cache-Control": "max-age=3600" };
  if (!aralik) return new Response(veri, { headers: { ...ortak, "Content-Length": String(veri.length) } });
  const bas = Number(aralik[1]);
  const son = aralik[2] ? Number(aralik[2]) : veri.length - 1;
  return new Response(veri.subarray(bas, son + 1), {
    status: 206,
    headers: { ...ortak, "Content-Range": `bytes ${bas}-${son}/${veri.length}`, "Content-Length": String(son - bas + 1) },
  });
}
