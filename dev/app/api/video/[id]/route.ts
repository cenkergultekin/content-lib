import { readFileSync } from "node:fs";
import { videoYolu } from "@/lib/kaynak";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const yol = videoYolu((await params).id);
  if (!yol) return new Response(null, { status: 404 });
  return new Response(readFileSync(yol), { headers: { "Content-Type": "video/mp4", "Cache-Control": "max-age=3600" } });
}
