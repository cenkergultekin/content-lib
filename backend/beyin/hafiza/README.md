# Anlam hafızası (beyin/hafiza)

Elimizdeki her viral video bir **kart**. Her kartın iki anlamı var:

- **Format**: video nasıl yapılmış. Tek kalıpta yazılır: ana fikir, görünüm, yapı, kamerada insan, yazı, ses.
- **Konu**: video ne hakkında.

Her anlam bir parmak izine (embedding) çevrilir. Aynı şeyi anlatan videolar, altyazıları ya da dilleri farklı olsa da aynı gruba düşer. Her grup için şunlar tutulur: kaç kez görüldü, kaç üretici, haftalık sayım, yayılıyor mu, 3+ haftadır sürüyor mu, AI ile yeniden yapılabilir mi, en iyi örnekler. Hashtag'ler de konu grubuna bağlanır, yani #jensenhuang ile #nvidia aynı konu sayılır.

## Dosyalar

| Dosya | Ne |
| --- | --- |
| `kartlar.mjs` | Havuz videosu → kart. Kapak varsa görselden, yoksa analiz notundan açıklar (gemini-2.5-flash-lite). Açıklanamayan video bir sonraki turda yeniden denenir. |
| `kartlar.ndjson` | Bütün kartlar, yalnız metin, repoda. Yeniden kurulumda açıklamalar tekrar ödenmez. |
| `hafiza.mjs` | Parmak izleri, gruplama, sayımlar, takma adlar, klasik adaylar. Komutlar: `kur`, `ekle`, `ozet`. |
| `ara.mjs` | "Bu bende var mı, ne sıklıkla?" Link, video id ya da cümleyle sorulur. |
| `klasik-kutuphane.json` | Güvenli klasik konu kütüphanesi, **taslak**, 24 madde. 4 madde format olduğu için `cikar` işaretli. |
| `hafiza.test.mjs` | Ağsız test, sahte parmak izleriyle. |
| `veri/hafiza/memory.db` | Parmak izleri ve gruplar (SQLite, `node:sqlite`). **Repoda değil**, kartlardan yeniden kurulur. |

## Komutlar (backend klasöründen)

```bash
npm run hafiza:kur                  # tam kurulum: tüm kartlar sıfırdan gruplanır
npm run hafiza:ekle                 # yalnız yeni havuz videoları: açıkla, parmak izi çıkar, en yakın gruba koy
npm run hafiza:ozet                 # en büyük format ve konu grupları
npm run hafiza:ara -- "<link | metin>"
npm run test:hafiza                 # ağsız test
```

`havuz:feed` (feed_topla.mjs) topladıktan sonra `ekle`'yi kendisi çalıştırır. `--hafizasiz` bunu atlar.

## Ayarlar

- Parmak izi modeli: `openai/text-embedding-3-small`, fal OpenRouter üzerinden, `FAL_KEY` ile.
- Eşikler: format 0.5, konu 0.4. 60 videodan büyük format ailesi 0.6 eşikle bir kez daha bölünür.
- Bu eşikler 2026-11-28 testinde bilinen örneklerle ayarlandı: metro penceresi, taş kesme ve dilimleme ayrı gruplar; Jensen ile Nvidia aynı konu; Kızılcık Şerbeti, derbi ve Derya Uluğ ayrı konular.
- Ücretsiz yerel model (multilingual-e5-small) da denendi, ama Türkçe konuları birbirine karıştırdı.
- Yeni bir eşleşmede grup merkezi o anda güncellenir. Grup adları yalnız `kur`'da verilir; `ekle` ile açılan yeni grup, kısa açıklamasıyla adlanır.

## Maliyet

- Tam kurulum: ~$0.002 parmak izi (kartlar zaten açıklıysa) + ~$0.0015 grup adları.
- Yeni video başına: ~$0.0001 (açıklama + parmak izi).
- `--limit=0.02` gibi bir sınır verilebilir; sınır dolunca kalan videolar bir sonraki tura kalır.

## Kurallar

- **14 (keşif geniş):** İnsanlı videolar keşiften ve eşleştirmeden çıkarılmaz. Her format için "AI ile yapılabilir mi" (yes / partly / no) ayrıca işaretlenir. Üretim yine AI karakterlerle yapılır.
- **15 (klasikler dinamik):** 3+ haftadır süren bir konu grubu, klasik kütüphanede bir maddeye yakınsa `klasik: <madde>` adayı olarak işaretlenir. Kütüphaneye terfi elle onaylanır.
- Siyaset gündem tarafından elenmez. Yalnız klasik kütüphane siyasetsizdir.

## Dikkat

- "Yayılıyor" işareti şimdilik güvenilir değil. Arşivin çoğu tek haftada toplandı; gerçek büyüme sayımları günlük feed birkaç hafta çalıştıktan sonra anlam kazanır.
- Formatların yaklaşık üçte biri yalnız kapaktan okundu, bu yüzden bazı gruplar geniş. Konu aramalarından gelen ~800 video yalnız altyazılı: konu sayımına girer, format sayımına girmez.

---

**English summary.** A semantic memory of every viral video we have. Each video becomes a card with a *format* description (how it's made, fixed shape) and a *topic* description. Both are embedded with openai/text-embedding-3-small via fal, then grouped: average-linkage, thresholds 0.5 for format and 0.4 for topic. Each group carries counts, distinct creators, weekly counts, a spreading flag, a 3+ weeks flag, AI-remake feasibility and examples. Hashtags map to topic groups as aliases. Run `kur` for a full rebuild, `ekle` for an incremental add of new archive videos (the daily feed collector calls it), and `ara.mjs` for a "have I seen this?" lookup. Cards (text only) live in `kartlar.ndjson`; vectors and groups live in `veri/hafiza/memory.db`, which is not committed. Cost: about $0.002 per rebuild and about $0.0001 per new video.
