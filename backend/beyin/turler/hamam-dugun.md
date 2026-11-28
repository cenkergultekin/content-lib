---
tip: tur
ad: hamam-dugun
etiket: hamam böceği düğün
grup: hamam böceği
rota:
  kare: seedream-5-5
  klip: omni-flash-1-2-reference
  yedek_klip: h3-reference
  ses: yerlesik
hareket: yogun
altyazi: false
sure: 10
insan: false
kurallar:
  - sahne
  - sureklilik
  - gercekcilik
  - kompozit
  - maliyet
  - senaryo
durum: kenarda
kalip_kaynak:
  - DdB_ZtjMJeB
karakter_tipi: gercekci-giydirilmis
anlatim: sessiz
viral_sure: '~10 sn, 6 çekim'
---

# hamam böceği düğün

## Senaryo kalıbı

Not: Elimizde tek örnek var (1M izlenme, "hamam-dugun" türü). Aşağıdakiler tek videodan çıkarıldı. Örnekler arası çelişki veya karşılaştırma yapılamaz, kalıbın genellenebilirliği doğrulanmadı.

### Süre ve tempo
- Toplam süre: yaklaşık 10 sn (örnek: 10,1 sn).
- Çekim sayısı: 6.
- Ortalama çekim: 1,68 sn.
- Hızlanma: Çekimler 1,4-1,97 sn arasında. İlk çekim en uzun (1,97), ikinci 1,76, üçüncü 1,74, dördüncü 1,56, beşinci 1,40, son 1,65 sn. Tempo ilk beşte hafifçe hızlanıyor, kapanışta biraz gevşiyor.

### Vuruşlar
1. **Kanca (0-1,97 sn, ~%20):** Geniş kadrajda gelinlikli ve damatlıklı gerçekçi hamam böcekleri kibrit kutusu kürsülerde oturur. Girlandlar ve çevredeki böcekler tuhaf düğün atmosferini anında verir.
2. **Kurulum (1,97-3,73, ~%17):** Daha yakın planda damat jest yapıp gelinle konuşur.
3. **Dönüş (3,73-5,47, ~%17):** Mekân ve eylem değişir. Smokinli böcekler halka olup dans eder, kırmızı bayraklı lider öndedir.
4. **Tırmanma (5,47-7,03, ~%16):** Baş dansçıya makro yakın plan.
5. **Ödül (7,03-8,43, ~%14):** Bayraklı dansçılar önde, çift arka planda odak dışı.
6. **Kapanış (8,43-10,08, ~%16):** Geniş kadrajda böcekler çifti daire içine alıp dans eder.

### İlerleme
- Tip: anlatı. Basamak yok.
- Mantık: Nikâh (sakin) → resepsiyon (kalabalık dans) → çift ve kalabalığın tek karede birleşmesi. Plan boyutu yakın-geniş arasında gidip gelir: geniş, yakın, dans, makro, ön/arka plan, geniş.

### Kesme dili
- **Açılım (1,97 ve 8,43):** Geniş kadrajdan yaklaşma ya da yakından genişe çıkma. Önce tanıtır, sonda tüm sahneyi toplar.
- **Zaman atlama (3,73):** Nikâhtan resepsiyona geçiş; mekân ve eylem değişir.
- **Sert kesme (5,47):** Baş dansçıya makro vurgu.
- **Eşleşme (7,03):** Bayrak hareketi devam ederken arka planda çiftle bağ kurulur.

### Anlatım
- Altyazı, ekran yazısı, sayaç: yok.
- Seslendirme: bilgi yok (dil ve ses belirsiz).
- Kelime yoğunluğu: sıfır. Anlatımı tamamen görsel ve hareket taşır.

### Kopyalanacak çekirdek
Böcek, hayvan veya nesneleri insan düğünü kıyafetleriyle, gerçekçi bir mutfak dekorunda göster. İlk 2 sn'de geniş kadrajda çifti iki kürsüde ya da kibrit kutusunda oturtup tanıt. Sonra yakın planla jest ver. Yaklaşık 3,7. sn'de resepsiyona atla: kalabalığı dans ettir, bayraklı bir lider belirle ve ona makro yakın plan yap. Ardından lideri önde, çifti arkada tutarak ikisini ilişkilendir. Çifti çevreleyen daire kadrajla bitir. Toplam 6 çekim, her biri ~1,4-2 sn, yazısız.

### Kaçın
- Yazı veya altyazıyla anlatmak. Örnekte hiç yok, görsel yeterli.
- Çekimleri 2 sn'nin üstüne uzatmak.
- Gelin ve damadı resepsiyondan sonra tamamen unutmak. Çift arka planda ya da çevrelenmiş olarak görünür kalıyor.
- Kapanışı yeni bir olayla bitirmek. Örnekte kapanış, çifti saran dans halkasıyla yapılıyor.

## Şablon

Gerçekçi böcekler kibrit kutusu kürsülerde nikah, sonra Latin müziğiyle toplu dans.

- Grup: hamam böceği. Hareket: yogun. Süre: 10 sn, 4 çekim. Altyazı: yok. Karakter tipi: gercekci-giydirilmis. Anlatım: sessiz. Viral örnek uzunluğu: ~10 sn, 6 çekim. İnsan yok.
- Klip: `omni-flash-1-2-reference`, yedek `h3-reference`. Karakter görseli seedream 5.5 (0,05 $): gelinlik ve smokinli gerçekçi hamam böcekleri; damat Rocky olabilir. Storyboard karesi yok.
- Viral örnekler: DdB_ZtjMJeB 1M.

### Senaryo

- Çekim 1, 0-2.5 sn: Gelin ve damat kibrit kutularında oturur, 'You look beautiful'
- Çekim 2, 2.5-5 sn: Müzik başlar, misafir böcekler toplanır
- Çekim 3, 5-7.5 sn: Toplu dans, şişe kapağı pist
- Çekim 4, 7.5-10 sn: Geniş plan: tüm salon dans ediyor

### Prompt iskeleti

LLM senaryodaki süslü parantezleri (`{kahraman}` vb.) doldurur, her çekimi tek eylem ve bitiş pozuyla İngilizce yazar.

```text
Vertical 9:16 hyperrealistic or Pixar-quality 3D video, 10 seconds, exactly 4 shots in this order with hard cuts. Characters look exactly like the reference images (Image 1, Image 2, ...) in every shot. No humans. No speech, no lip movement.
Shot 1, 0 to 2.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 2, 2.5 to 5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 3, 5 to 7.5 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Shot 4, 7.5 to 10 seconds. [who is in / who is not] [place] [one action, cause and effect]. Ends on [pose].
Sound: [diegetic sounds in order], [music].
```

Omni filtresi: çocuk ya da kız görünümlü karakter tehlikedeyse ad cinsiyetsiz, tehlike çizgi film diliyle; ambalajda "plain unbranded".

### Altyazı

Yazı yok; anlam görüntüden. Varyant olarak yavaş çekim siyah-beyaz son kullanılabilir.

### Varyantlar

- **yavaş çekim siyah-beyaz son:** Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.
- **terlik baskını:** Dans ortasında terlik iner, herkes dağılır
