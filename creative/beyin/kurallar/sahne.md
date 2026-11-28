---
tip: kural
ad: sahne
uygulanir: tumu
asama: [storyboard, kare, klip]
---

# Sahne

Kaynak: fal `fal-shot-craft`, `cinematography`.

- **Bir klip, tek durum ve tek kesintisiz hareket.** Durum karede, hareket klipte. Görünmesi gereken değişim iki klip ve aralarında bir kesme ister.
- **Geçiş fiili yasak:** becomes, turns into, transforms, morphs, shifts to, resolves into, dönüşür, haline gelir. Model bunları karışım ya da kare içi sıfırlama olarak çizer, glitch gibi okunur.
- **Bir satır, bir fiziksel vuruş.** İki eylem varsa iki satır.
- **Çerçeve slotlardan kurulur:** `[SIZE?] [MOVE?] [ANGLE?] [TIME-OF-DAY?] [OTHER?] shot`; bir iki niteleyici yeter. Hazır çekim adı listesinden seçilmez.
- **Kamera ya gerekçeli hareket eder ya kilitlidir.** Gerekçe yoksa "locked off, no camera move" açıkça yazılır.
- **Her karede üç somut mekân detayı.** Az olursa model her karede başka şey uydurur.
- **Duygu değil davranış:** kameranın gördüğü yazılır.
- **Şimdiki zaman, etken çatı, ekrandaki sıra.**
- **Komşu iki çekim aynı boyut ve açıda olmaz.** En sıkı kadraj ödül anına (en geri dönülmez bilgi) saklanır.
- **Kesme ancak bir şey değişince:** bilgi, eylem evresi, konum ya da bakış. Değişmiyorsa satırlar birleşir.
