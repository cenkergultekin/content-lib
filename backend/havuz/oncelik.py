# python havuz/oncelik.py
# Gün 1 önceliği: ürün yok, insan yok; en çok izlenen ve AI ile en kolay üretilen konsept öne.
# Bu yalnızca ÜRETİM sırasıdır. Keşfi (trend/template bulma) filtrelemez: gun1=false kayıtlar havuzda kalır,
# indirilir ve template tespitinde kullanılır (Sude, 2026-11-28).
import json, math, re
from pathlib import Path

KOK = Path(__file__).parent
INSAN = re.compile(r"\b(person|man|woman|men|women|girl|boy|guy|creator|people|human|influencer|couple|mother|father|child|kid|host|he|she|her|his)\b", re.I)


def sayi(s):
    m = re.match(r"([\d.]+)\s*([KMB]?)", str(s or "0"))
    return float(m[1]) * {"": 1, "K": 1e3, "M": 1e6, "B": 1e9}[m[2]] if m else 0


def puan(x):
    metin = " ".join([x.get("concept", ""), x["hook_0_3s"].get("visual", "")])
    x["insan"] = bool(INSAN.search(metin))
    x["gun1"] = x["ref_kaynagi"] in ("yok", "uretilen") and not x["insan"]
    if not x["gun1"]:
        x["oncelik"] = 0
        return x
    kolay = 1.0 if x["ref_kaynagi"] == "yok" else 0.8
    hiz = 1.0 if "day" in str(x["effort"].get("time", "")) or "hour" in str(x["effort"].get("time", "")) else 0.9
    # izlenme ana sinyal, outlier (hesap medyanına göre patlama) ikinci
    x["oncelik"] = round(math.log10(max(sayi(x["views"]), 1)) * (1 + math.log10(max(x.get("outlier") or 1, 1))) * kolay * hiz, 2)
    return x


kayitlar = [puan(json.loads(l)) for l in open(KOK / "viral.jsonl", encoding="utf-8")]
kayitlar.sort(key=lambda x: -x["oncelik"])
with open(KOK / "viral.jsonl", "w", encoding="utf-8") as f:
    for x in kayitlar:
        f.write(json.dumps(x, ensure_ascii=False) + "\n")

gun1 = [x for x in kayitlar if x["gun1"]]
satir = ["# Gün 1 sırası", "", "Ürün ve insan yok; izlenme ve yapılabilirlik öne. `python havuz/oncelik.py` yeniden üretir.", "",
         "| puan | izlenme | outlier | kategori | ref | konsept | video |", "| --- | --- | --- | --- | --- | --- | --- |"]
for x in gun1:
    satir.append(f"| {x['oncelik']} | {x['views']} | {x.get('outlier')} | {x['kategori']} | {x['ref_kaynagi']} | {x['concept'][:110]} | [{x['id']}]({x['url']}) |")
(KOK / "gun1.md").write_text("\n".join(satir) + "\n", encoding="utf-8")
print(f"{len(gun1)} / {len(kayitlar)} gün 1 adayı")
for x in gun1[:15]:
    print(x["oncelik"], x["views"], x["kategori"], x["concept"][:90])
