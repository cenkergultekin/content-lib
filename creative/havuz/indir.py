# python havuz/indir.py  ->  gün 1 adaylarının eksik videolarını indirir (TikTok için curl_cffi taklidi)
import json, subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

KOK = Path(__file__).parent
HAVUZ = KOK / "viral.jsonl"
VIDEO = KOK.parent / "ciktilar" / "havuz-video"
VIDEO.mkdir(parents=True, exist_ok=True)


def indir(x):
    hedef = VIDEO / f"{x['platform']}-{x['id']}.mp4"
    if hedef.exists():
        return x["id"], hedef.name
    komut = ["yt-dlp", "-q", "--no-warnings", "-f", "b[height<=1080]/b", "-o", str(hedef), x["url"]]
    if x["platform"] == "tiktok":
        komut[1:1] = ["--impersonate", "chrome"]
    subprocess.run(komut, capture_output=True, timeout=180)
    return x["id"], hedef.name if hedef.exists() else None


kayitlar = [json.loads(l) for l in open(HAVUZ, encoding="utf-8")]
eksik = [x for x in kayitlar if x.get("gun1") and not x.get("video_dosyasi")]
with ThreadPoolExecutor(8) as ex:
    sonuc = dict(ex.map(indir, eksik))
for x in kayitlar:
    if sonuc.get(x["id"]):
        x["video_dosyasi"] = sonuc[x["id"]]
with open(HAVUZ, "w", encoding="utf-8") as f:
    for x in kayitlar:
        f.write(json.dumps(x, ensure_ascii=False) + "\n")
print(f"{sum(bool(v) for v in sonuc.values())} / {len(eksik)} indi")
