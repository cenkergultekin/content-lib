# Codex görevi: TikTok'ta viral AI video taraması (2026-11-28)

Cenker'in isteği: tarayıcıyla TikTok'u gez, izlenmesi yüksek AI üretimi videoları ve viral olmuş garip videoları bul, arşive (havuz) ekle. Hedef template sayısını 20'den 40'a çıkaracak yeni türleri bulmak.

## Bağlam

- Repo: `C:/Users/gulte/Desktop/hackathon`, çalışma klasörü `backend/`. Havuz `backend/havuz/viral.jsonl` (her satır bir kayıt, alanlar `backend/lib/kaynak.ts` içindeki `Kayit` tipi). Mevcut 20 template `backend/lib/sablonlar.ts` (okumak serbest, değiştirme).
- vidIQ ve ScrapeCreators kredisi bitti; bu yüzden tarayıcı kullanılıyor.

## Tarayıcı

- Playwright ile headed Chromium, kalıcı profil `backend/havuz/tarayici-profil/` (git'e girmez; `.gitignore`'a ekle). Kurulum gerekiyorsa `backend` dışında global değil, `backend` içinde `npm i -D playwright` ve `npx playwright install chromium`.
- TikTok girişi: tarayıcıyı tiktok.com'da açık bırak, Cenker kendi hesabıyla kendisi girecek. Şifre, kod ya da çerez yazma, okuma, kaydetme yok. Girişi 5 dakika bekle; girilmezse girişsiz arama sayfalarıyla devam et.
- Yalnız okuma: beğeni, takip, yorum, paylaşım, mesaj, gönderi yok. Hesap ayarına dokunma.
- Kaynaklar: TikTok arama (`/search/video?q=`), For You akışı, hashtag sayfaları (#aivideo #aistory #aianimation #brainrot #fruitstory #aicat #cockroach #aiasmr vb.). İstersen Instagram Reels'te aynı yolla (girişsizse atla).

## Ne toplanacak

- İzlenmesi en az 300 bin, son 60 gün, AI üretimi ya da "garip viral" kısa videolar. İnsan oyunculu vlog, dans, dudak senkronu, ürün reklamı, UGC hariç (3D çizgi film insanlar olabilir).
- Her video için: id, url, platform, creator, caption, views (metin, ör. 3.9M), varsa takipçi ve outlier (izlenme / takipçi), tarih, süre, kısa İngilizce concept (ekranda gördüğüne göre), hook_0_3s.visual, format.template (tek cümle), execution.text_overlays (altyazı var mı).
- Kayıtları `backend/havuz/viral.jsonl` sonuna ekle, `id` tekrarı yok. `kategori` alanı: 20 mevcut template id'lerinden biri ya da yeni aday id (`aday-<kisa-ad>`). `ref_kaynagi` "uretilen" ya da "yok". `gun1: true`.
- Videoları `python backend/havuz/indir.py` ile indir (eksikleri indirir).

## Yeni template adayları

`backend/havuz/tur-adaylari.md` dosyasına 20 yeni tür yaz (mevcut 20'yle çakışmayan). Her tür için: id, Türkçe kısa ad, bir cümle kalıp, en az 2 örnek (id + izlenme), hareket yoğunluğu (yogun / orta / dusuk), altyazı var mı, insan var mı, AI ile tek 10-15 sn çağrıda üretilebilir mi.

## Yapma

- `.env` ya da anahtar değeri okuma, yazdırma. Ücretli API çağırma, medya üretme.
- `backend/lib/sablonlar.ts`, `backend/lib/brain.ts`, `backend/beyin/`, `frontend/` dosyalarına dokunma (Claude aynı anda bunlarda çalışıyor).
- Commit atma.

Bitince kısa rapor: kaç kayıt eklendi, kaç video indi, 20 aday türün adları.
