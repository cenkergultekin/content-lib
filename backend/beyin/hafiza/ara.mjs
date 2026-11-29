// "Bu bende var mı, ne sıklıkla?"  node beyin/hafiza/ara.mjs "<tiktok linki | video id | metin>" [--json]
// Hafızadaki video -> kayıtlı parmak izi (ücretsiz). Metin -> bir parmak izi çıkarılır (~$0.000002).
import "../../config.mjs";
import { pathToFileURL } from "node:url";
import { ac, gruplariOku, enYakin, metniGom, f32, ESIK } from "./hafiza.mjs";

export function sirala(vec, gruplar, tur, esik, kac = 3) {
  const liste = enYakin(vec, gruplar.filter((g) => g.tur === tur && g.size >= 2)).slice(0, kac);
  return { var: !!liste[0] && liste[0].s >= esik, liste };
}

export async function ara(sorgu) {
  const db = await ac();
  try {
    const gruplar = await gruplariOku(db);
    const id = (sorgu.match(/video\/(\d+)/) || sorgu.match(/reel\/([\w-]+)/) || sorgu.match(/^(\d{15,}|[\w-]{11})$/) || [])[1];
    const kayit = id ? Object.fromEntries(db.prepare("SELECT tur, vec FROM vektor WHERE id = ?").all(id).map((r) => [r.tur, f32(r.vec)])) : {};
    let vec = kayit, usd = 0, kaynak = "hafıza";
    if (!kayit.format && !kayit.konu) {
      const g = await metniGom(sorgu); usd = g.usd; kaynak = "metin";
      vec = { format: g.vec, konu: g.vec };
    }
    // kısa metin sorguları kart-kart benzerliğinden düşük çıkar: metinde eşik 0.1 gevşek
    const pay = kaynak === "metin" ? 0.1 : 0;
    const sonuc = { sorgu, kaynak, usd };
    for (const tur of ["format", "konu"]) sonuc[tur] = vec[tur] ? sirala(vec[tur], gruplar, tur, ESIK[tur] - pay) : null;
    return sonuc;
  } finally { db.close(); }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const json = process.argv.includes("--json");
  const sorgu = process.argv.slice(2).filter((a) => a !== "--json").join(" ").trim();
  if (!sorgu) { console.log('kullanım: node beyin/hafiza/ara.mjs "<link | id | metin>" [--json]'); process.exit(1); }
  const r = await ara(sorgu);
  if (json) console.log(JSON.stringify({ ...r, format: r.format && { var: r.format.var, liste: r.format.liste.map(({ g, s }) => ({ id: g.id, name: g.name, s: +s.toFixed(3), size: g.size, creators: g.creators, this_week: g.this_week })) }, konu: r.konu && { var: r.konu.var, liste: r.konu.liste.map(({ g, s }) => ({ id: g.id, name: g.name, s: +s.toFixed(3), size: g.size, creators: g.creators, this_week: g.this_week })) } }));
  else for (const tur of ["format", "konu"]) {
    const x = r[tur];
    console.log(`\n${tur.toUpperCase()}: ${!x ? "parmak izi yok" : x.var ? "BENDE VAR" : "YENİ (yakın grup yok)"}`);
    for (const { g, s } of x?.liste ?? [])
      console.log(`  ${g.name}  [${g.id}, benzerlik ${s.toFixed(2)}] — ${g.size} kez, ${g.creators} üretici, bu hafta +${g.this_week} (geçen hafta ${g.last_week})${g.spreading ? ", YAYILIYOR" : ""}${g.classic ? ", klasik aday: " + g.classic : ""}${tur === "format" ? ", AI ile: " + (g.remake ?? "?") : ""}`);
  }
}
