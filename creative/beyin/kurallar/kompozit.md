---
tip: kural
ad: kompozit
uygulanir: tumu
asama: [storyboard, kompozit]
---

# Kompozit

Kaynak: fal `video-compositing`, `fal-motion-graphics`, `fal-shot-craft` Step 7.

- Ekran yazısı, sayaç, başlık ve altyazı **modelle üretilmez**; prompt temiz plakayı betimler, yazı kurguda en son basılır. Modeller yazıyı güvenilmez çizer.
- Storyboard'da her sahnenin `ekran_yazisi` alanı kompozit katmanına gider, kare ve klip prompt'una girmez.
- Sayaç bir zaman çizelgesidir: her değer bir zaman damgasına bağlanır (ör. `00:01.5 → 1`, `00:03.0 → 4`).
- Dikey teslimde yazı platform arayüzünün altında kalmaz: üst %15 ve alt %20 dışında durur.
- Birleştirme fal sandbox'ında (Hyperframes) ya da ffmpeg ile yapılır; henüz kurulmadı.
