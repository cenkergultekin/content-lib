import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { CREATIVE, havuz } from "./kaynak";
import { oku, TURLER } from "./brain";
import { grupAl, type Konu, type Talep } from "./akis";

const DIZIN = path.join(CREATIVE, "uretim", "talepler");
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export function konular(): Konu[] {
  return havuz().map(oku)
    .filter((b) => b.gun1 && TURLER.some((tur) => tur === b.kayit.kategori))
    .sort((a, b) => b.oncelik - a.oncelik || b.izlenme - a.izlenme)
    .map(({ kayit }) => ({ id: kayit.id, tur: kayit.kategori, ad: kayit.concept, izlenme: kayit.views }));
}

export function talepOku(id: string): Talep | null {
  if (!UUID.test(id)) return null;
  try {
    return JSON.parse(readFileSync(path.join(DIZIN, id + ".json"), "utf8")) as Talep;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

export function talepler(): Talep[] {
  try {
    return readdirSync(DIZIN).flatMap((file) => {
      if (!file.endsWith(".json")) return [];
      const talep = talepOku(file.slice(0, -5));
      return talep ? [talep] : [];
    }).sort((a, b) => b.zaman.localeCompare(a.zaman));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export function talepOlustur(input: Record<string, unknown>): Talep {
  const grup = grupAl(input.grup);
  if (grup === "genel") throw new Error("Hesap türünü seç.");
  const metin = (value: unknown, max: number) => typeof value === "string" ? value.trim().slice(0, max) : "";
  const marka = grup === "kurumsal" ? metin(input.marka, 100) : "";
  const kitle = grup === "kurumsal" ? metin(input.kitle, 160) : "";
  const amac = grup === "kurumsal" ? metin(input.amac, 500) : "";
  if (grup === "kurumsal" && (!marka || !kitle || !amac)) throw new Error("Marka, hedef kitle ve amacı yaz.");
  const secim = Array.isArray(input.konseptler) ? input.konseptler : [];
  const konseptler = [...new Set(TURLER.filter((tur) => secim.includes(tur)))];
  if (!konseptler.length || konseptler.length > (grup === "kurumsal" ? 1 : 2) || konseptler.length !== secim.length) {
    throw new Error("Geçerli bir konsept seç.");
  }
  const konu = konular().find((k) => k.id === input.konu && konseptler.some((tur) => tur === k.tur));
  if (!konu) throw new Error("Seçtiğin konseptlerden bir konu belirle.");
  const talep = { id: crypto.randomUUID(), grup, marka, kitle, amac, konseptler, konu, zaman: new Date().toISOString() };
  mkdirSync(DIZIN, { recursive: true });
  writeFileSync(path.join(DIZIN, talep.id + ".json"), JSON.stringify(talep), { flag: "wx" });
  return talep;
}
