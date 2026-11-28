import { talepOlustur } from "@/lib/talepler";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new Error("Talep bilgisi geçersiz.");
    const { id } = talepOlustur(body);
    return Response.json({ id }, { status: 201 });
  } catch (error) {
    const failed = error as NodeJS.ErrnoException;
    const status = failed.code ? 500 : 400;
    return Response.json({ hata: status === 500 ? "Talep kaydedilemedi." : failed.message }, { status });
  }
}
