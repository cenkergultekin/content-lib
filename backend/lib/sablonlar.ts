// Video template'leri (Cenker, 2026-11-28 revizyonu). Tek kaynak: brain.ts TURLER buradan, beyin/turler/*.md `sablon-yaz.ts` ile buradan.
// Kenarda (Cenker çıkardı ya da kodla üretiliyor): kesim sayacı, ASMR pres, fizik, 3D bilgi, aile skeçleri, fail reklamı, absürt (mor kaplan),
// hamam böceği düğünü, hayvan aksiyon parodisi, genel hayvan girişimi (yerine güvercin cantina).
// Model kuralı: Omni Flash 1.2 reference (konuşmalı, yoğun hareket) ya da FLUX 3 Max image-to-video (storyboard karesinden); H3 kaldırıldı (Cenker, 2026-11-28).
// Karakter görseli seedream 5.5 (0,05 $). Storyboard varsayılan kapalı; açılırsa yalnız onay için.
// Viral hikaye dili: beyin/kurallar/viral-hikaye.md (saçma kanca, statü, ihanet ya da şans, sembol montajı, rol değişimi, ilk karenin aynası).
// `hikaye` ve `cekimler` teknik prompt değil, hikaye dilinde yazılır ("iki kız birbirini kıskanır..."); prompt ajanı bunu çekim diline çevirir.

export type Hareket = "yogun" | "orta" | "dusuk";
// Karakter tipi viral örneklerden: stilize-insansi (Pixar tarzı, büyük parlak gözlü, abartılı yüz ifadeli hayvan/böcek, statüye göre giyimli),
// gercekci-giydirilmis (gerçek doku, minik insan kıyafeti), gercekci-dogal (belgesel, kıyafetsiz), obje-kafali (yiyecek/eşya kafalı insansı),
// cizgi-insan (3D çizgi film insan).
export type KarakterTipi = "stilize-insansi" | "gercekci-giydirilmis" | "gercekci-dogal" | "obje-kafali" | "cizgi-insan";
// Anlatım: seslendirme-diyalog (anlatıcı + replik, 2-4 kelimelik vurgulu altyazı), altyazi (sahne içi yazı ve kısa yol gösteren yazı + müzik), sessiz (yalnız ses ve müzik).
export type Anlatim = "seslendirme-diyalog" | "altyazi" | "sessiz";
export type Varyant = { ad: string; ne: string };
export type Sablon = {
  id: string;
  etiket: string;
  grup: "hayvan hikayesi" | "karakter dramı" | "hamam böceği" | "absürt" | "oyun reklamı" | "yeni konsept";
  klip: "flux-3-max-i2v" | "omni-flash-1-2-reference";
  yedek: "flux-3-max-i2v" | "omni-flash-1-2-reference";
  hareket: Hareket;
  altyazi: boolean;
  sure: number; // bir klip çağrısı, en çok 15 sn
  parca: number; // hikaye kaç klipten oluşur (15 sn x parca); viral hikayeler 45-130 sn
  insan: boolean;
  karakter_tipi: KarakterTipi;
  anlatim: Anlatim;
  viral_sure: string;
  karakter: string; // karakter tasarımı, karakter sayfası buradan
  ornekler: string[];
  kalip: string;
  hikaye: string; // tek paragraf, hikaye dilinde örnek
  kurgu: string; // edit mantığı: çekim sayısı, çekim süresi, sahne içi yazı, müzik
  cekimler: string[]; // hikaye vuruşları, sırayla; parça başına 3-4
  varyantlar: Varyant[];
};

const OMNI = "omni-flash-1-2-reference" as const;
const FLUX = "flux-3-max-i2v" as const; // H3 yerine (Cenker, 2026-11-28: H3 saçmalıyor)
const SB_SON: Varyant = {
  ad: "yavaş çekim siyah-beyaz son",
  ne: "Son çekim 2-3 sn yavaş çekime iner, siyah-beyaza döner, ses kısılır; yazı yok (lib/kurgu.ts sbSon).",
};
const DEVAMI: Varyant = { ad: "son vuruş", ne: "Son vuruş tuhaflığın beklenmedik sonucunu gösterir; hikâye kapanır, 'to be continued' yok." };
// Pixar sabun operası kurgusu: 1,5-4 sn'lik çekimler, durumu sahne içindeki yazılı nesneler anlatır (ilan, mesaj, davetiye, tabela), sürekli müzik.
const SABUN_KURGU = "Çok kısa çekimler (1,5-4 sn), her çekim tek olay. Hikayeyi sahne içindeki yazılı nesneler taşır: telefon mesajı, ilan, davetiye, tabela, haber manşeti. Müzik baştan sona; duygu yakın plan yüz ve gözyaşıyla.";

export const SABLONLAR: Sablon[] = [
  // Hayvan hikayesi
  {
    id: "ai-hayvan-hikaye", etiket: "kedi hikayesi", grup: "hayvan hikayesi", klip: FLUX, yedek: OMNI, hareket: "orta", altyazi: true, sure: 15, parca: 4, insan: false,
    karakter_tipi: "stilize-insansi", anlatim: "altyazi", viral_sure: "60-140 sn",
    karakter: "İki yavru kedi: turuncu tekir ağabey ve beyaz yavru; Pixar tarzı, iri yaşlı gözler, yırtık örgü kazak (yoksulluk), sonra temiz kıyafet. Yetişkin kediler ve diğer hayvanlar figüran.",
    ornekler: ["Dfaal04NcRF 27.2M", "DfRkvMcvaH5 10.8M", "7705757016886742285 10M"],
    kalip: "Yoksul iki kardeş kedi, içeriden ışık sızan bir evi dışarıdan izler; biri çalışıp küçük bir mucize yaratır; son kare ilk karenin tersidir.",
    hikaye: "Karlı bir Noel gecesi beyaz yavru kedi, camın ardında televizyon izleyen mutlu kedi ailesine bakar. Ağabeyi turuncu kedi ona sarılır, 'bir gün bizim de olacak' der. Harap evde yavruyu uyutup gece işe çıkar; kapıda 'We are hiring' ilanı. Kafede garsonluk, ilk maaş. Eve dönüp kardeşinin gözlerini kapatır: küçük bir televizyon ve Noel ağacı. Son kare: ikisi kendi televizyonlarının başında, artık içeridedirler.",
    kurgu: SABUN_KURGU,
    cekimler: ["Kar altında yavru, camdan sıcak evi izler", "Ağabeyi ona sarılır, söz verir", "Gece işe çıkar, 'We are hiring' ilanı", "Kafede çalışır, ilk maaşı alır", "Eve döner, kardeşinin gözlerini kapatır", "Hediye: küçük TV ve Noel ağacı", "İkisi kendi TV'lerinin başında; ilk karenin tersi"],
    varyantlar: [DEVAMI, { ad: "sessiz", ne: "Yazısız, yalnız müzik; duygu yüzden" }],
  },
  {
    id: "hayvan-pembe-dizi", etiket: "hayvan pembe dizi", grup: "hayvan hikayesi", klip: OMNI, yedek: FLUX, hareket: "yogun", altyazi: true, sure: 15, parca: 4, insan: false,
    karakter_tipi: "stilize-insansi", anlatim: "altyazi", viral_sure: "65-110 sn",
    karakter: "İnsan gibi giyinmiş köpek ve kedi karakterler: emekçi kahraman (iş tulumu), hain sevgili (pembe tayt, telefon), zengin rakip (takım elbise, spor araba), güvenlik görevlisi sırtlanlar.",
    ornekler: ["7703264171399433504 4.4M", "7708848375310945558 4.3M", "DgJeMa3JDsR 3.3M"],
    kalip: "Emekçi kahraman aldatılır ve kovulur; tesadüfen zengin birine iyilik eder, evlenip patron olur; hainler onun işçisi olur.",
    hikaye: "Temizlikçi chihuahua işe giderken sevgilisi kapıda el sallar, kapı kapanır kapanmaz patron husky'ye 'Baby, he's gone! Come now' yazar. Temizlikçi gökdelenin camını silerken içeride ikisini görür, camı kırıp girer; sırtlan güvenlikler onu dışarı atar. Sokakta haydutların sıkıştırdığı zengin pembe köpeği kurtarır. Düğün, patron koltuğu. Son kare: eski sevgilisiyle husky iskelede onun binasının camlarını siler.",
    kurgu: SABUN_KURGU,
    cekimler: ["Kapıda veda, kapı kapanır", "Telefon mesajı: 'Baby, he's gone'", "Kahraman camdan ikisini görür, cam kırılır", "Güvenlik onu sokağa atar", "Zengin birini haydutlardan kurtarır", "Düğün ve patron koltuğu", "Hainler onun binasının camlarını siler"],
    varyantlar: [DEVAMI, SB_SON],
  },
  {
    id: "hayvan-spor", etiket: "hayvan spor", grup: "hayvan hikayesi", klip: OMNI, yedek: FLUX, hareket: "yogun", altyazi: false, sure: 13, parca: 1, insan: false,
    karakter_tipi: "gercekci-dogal", anlatim: "sessiz", viral_sure: "10-20 sn",
    karakter: "Gerçekçi savan hayvanları, giysisiz; yalnız sporun simgesi (eldiven, top). Seyirci hayvanlar.",
    ornekler: ["DfTlayKJIlf 6.8M", "7712127591695518998 2M"],
    kalip: "Tek bir maç anı: hazırlık, şut, yavaş çekim kurtarış, tribün tepkisi.",
    hikaye: "Savanda penaltı: sırtlan topun başına geçer, zürafa kalede uzun boynuyla bekler. Şut, zürafa boynunu uzatıp topu kafasıyla çıkarır. Kanguru ve sırtlanlar tribünde çılgına döner.",
    kurgu: "4 çekim, 2-4 sn; yavaş çekim zirve, yazı yok, maç sesi ve tribün uğultusu.",
    cekimler: ["Sırtlan topu yerleştirir, zürafa kalede", "Şut", "Yavaş çekim kurtarış", "Tribün tepkisi"],
    varyantlar: [SB_SON, { ad: "fail", ne: "Zirvede komik başarısızlık" }],
  },
  {
    id: "vahsi-yasam", etiket: "vahşi yaşam dramı", grup: "hayvan hikayesi", klip: OMNI, yedek: FLUX, hareket: "yogun", altyazi: false, sure: 15, parca: 1, insan: false,
    karakter_tipi: "gercekci-dogal", anlatim: "sessiz", viral_sure: "10-30 sn",
    karakter: "Giysisiz gerçekçi hayvanlar, belgesel ışığı; maskot yok.",
    ornekler: ["7709597076178504983 15.8M", "7691941091737652494 5.1M", "DeDP7vIPOW5 2.5M"],
    kalip: "Belgesel görünümlü tek nefes av ya da koruma anı; kan yok.",
    hikaye: "Okyanus üstünde bir deniz kartalı dalgalara dalar, kılıç balığını yakalar ama balık ondan büyüktür; kartal suyla boğuşur ve sonunda havalanır.",
    kurgu: "Tek uzun takip çekimi ya da 3 çekim; yazı yok, doğa sesi.",
    cekimler: ["Avcı avı fark eder", "Atak", "Boğuşma ya da kurtuluş"],
    varyantlar: [SB_SON, { ad: "beklenmedik dostluk", ne: "Avcı yavruyu korur" }],
  },
  {
    id: "guvercin-cantina", etiket: "güvercin cantina", grup: "hayvan hikayesi", klip: FLUX, yedek: OMNI, hareket: "orta", altyazi: true, sure: 15, parca: 4, insan: false,
    karakter_tipi: "stilize-insansi", anlatim: "sessiz", viral_sure: "~73 sn",
    karakter: "İki iri Pixar güvercin: biri kirli fanila ve şortlu, öteki parlak siyah kostümlü; sonra takım elbise. Kötüler takım elbiseli beyaz başlı kartallar.",
    ornekler: ["7682334344362396950 1.4M", "DgMdfsfBleT 644.5K"],
    kalip: "Çöplükte saçma bir bolluk, ondan iş kurma, para yağmuru, kötüler gelir, çöpe geri dönüş.",
    hikaye: "Çöp kamyonu iki güvercinin üstüne dev bir çiğ tavuk yığını boşaltır. El arabasıyla taşıyıp fabrikada kızartırlar, 'Pigeeno Fast Food' açılır, malikanede para yağmuru. Bir gece takım elbiseli kartallar kapıyı kırar, altınları arar. Güvercinler sokaklardan kaçıp başladıkları çöp konteynerinin önünde nefes nefese kalır.",
    kurgu: "24 civarı çekim, 2-4 sn; tabela ve marka adı sahnede okunur (PIGEENO FAST FOOD), konuşma yok, enerjik müzik; köşede 'Made with cantina' gibi bir imza durur.",
    cekimler: ["Çöp kamyonu tavuk yığınını boşaltır", "El arabasıyla taşırlar, mutfakta yığarlar", "Fabrikada kızartma, ilk tadım", "Dükkân açılışı, tabela", "Malikanede para yağmuru", "Kartallar kapıyı kırar", "Sokakta kaçış", "Çöp konteynerinin önünde; başa dönüş"],
    varyantlar: [DEVAMI, { ad: "patron darbesi", ne: "Son vuruşta çırak kartal patronu koltuktan atar" }],
  },
  // Karakter dramı
  {
    id: "ai-karakter-drama", etiket: "yemek melodramı", grup: "karakter dramı", klip: OMNI, yedek: FLUX, hareket: "yogun", altyazi: true, sure: 15, parca: 3, insan: false,
    karakter_tipi: "obje-kafali", anlatim: "altyazi", viral_sure: "28-44 sn",
    karakter: "Yiyecek kafalı insansı karakterler: fedakar kahraman (paket kafa, önlük), nankör sevgili (sebze kafa, sonra kaslı ve takım elbiseli), gizli seven kurtarıcı (altın kap kafa, zincir). Figüranlar kaşık, çatal, yumurta.",
    ornekler: ["7706053631392484616 32.2M", "DfxH-CAMV5D 8.4M", "DfulXQsqbSB 10M"],
    kalip: "İyilik, ihanet, aşağılanma, gizli seven kurtarıcı ve fedakarlık.",
    hikaye: "Erişte kız yağmurlu gecede kapıya yığılan aç brokoliye son çorbasını verir. Brokoli güçlenir, kaslı bir adama dönüşür ve onu bırakıp zengin yumurta gelinle yatta evlenir. Kız düğünde yere düşer, kimse yardım etmez. Ağacın arkasından onu yıllardır seven altın kase adam izlemektedir; hastanede kendi altın çorbasını onun paketine dökerek onu iyileştirir.",
    kurgu: SABUN_KURGU + " Kanca ilk 2 sn'de: paket yırtılır.",
    cekimler: ["Kız paketini yırtar, çorba kaynar", "Aç brokoliye çorba verir", "Brokoli kaslı adama dönüşür", "'Wedding Invitation', yatta düğün", "Kız yerde, kimse yardım etmez", "Altın kase adam ağacın arkasından izler", "Hastanede altın çorbayla kurtarır"],
    varyantlar: [DEVAMI, { ad: "cinsiyetsiz ad", ne: "Omni filtresi için kahramanın adı cinsiyetsiz" }],
  },
  {
    id: "yemek-intikam", etiket: "yemek intikam", grup: "karakter dramı", klip: OMNI, yedek: FLUX, hareket: "yogun", altyazi: true, sure: 15, parca: 4, insan: false,
    karakter_tipi: "obje-kafali", anlatim: "seslendirme-diyalog", viral_sure: "75-130 sn",
    karakter: "Meyve ve sebze kafalı insansı karakterler; görünüşü korkutucu ama iyi kalpli kahraman (kirli muz adam), yargılayan kalabalık (elma, şeftali kadınlar), sırrı olan kadın (çilek).",
    ornekler: ["7705910682461506822 2.5M", "7695740578675363102 1.4M", "DetCB8mMFf3 1.6M"],
    kalip: "Herkesin canavar sandığı karakter aslında iyidir; gerçek kötü en masum görünen çıkar.",
    hikaye: "Elma kadın televizyonda 'tehlikeli hasta kaçtı' haberini izler. Sokakta elinde aynı gazete olan kirli muz adamı görür, çığlık atar; kalabalık onu 'crazy' diye kovar. Arka sokakta ağlayan kayıp bir şeftali kızı ailesine götürür. Polis onu ararken o, çalıların arkasından çilek kadını izler; çünkü kaçan hasta o değil, kendisini hastaneye kapatan karısıdır.",
    kurgu: SABUN_KURGU + " Kısa replikler 2-4 kelimelik altyazı.",
    cekimler: ["TV'de kaçak hasta haberi", "Sokakta muz adam, elinde gazete", "Kalabalık onu kovar", "Kayıp kızı ailesine götürür", "Polis onu arar", "Çilek kadınla yüzleşme", "Gerçek kötü telefonda güler"],
    varyantlar: [DEVAMI, SB_SON],
  },
  {
    id: "obje-tuhaf-dert", etiket: "obje tuhaf dert", grup: "karakter dramı", klip: FLUX, yedek: OMNI, hareket: "orta", altyazi: true, sure: 15, parca: 4, insan: false,
    karakter_tipi: "obje-kafali", anlatim: "seslendirme-diyalog", viral_sure: "~60 sn",
    karakter: "Mutfak eşyası kafalı çift: kaşık koca, fincan kafalı hamile eş; tencere kafalı doktor, tava kafalı müşteriler.",
    ornekler: ["Del1bjCKeo1 7.8M"],
    kalip: "Vücutta saçma bir dert büyür; dert hem sorun hem çözüm olur; sonunda yeni bir tehlike.",
    hikaye: "Hamile fincan uyurken ağzından tavuk budu veren bir ağaç büyür. Kaşık koca bahçeden koşar, onu ambulansa taşır. Tencere doktor 'tedavi çok pahalı' der. Kaşık budları toplayıp pazarda satar, para çuvalıyla döner. Doktor ağacı testereyle keser, ağaç son bir meyve bırakır ve aile onu gülerek paylaşır.",
    kurgu: "20 civarı çekim, 2-4 sn; büyük beyaz altyazı replikleri ('OH MY GOD DARLING'), son çekim tuhaflığın sonucunu gösterip kapanır.",
    cekimler: ["Uyuyan eşin ağzından tuhaf ağaç çıkar", "Koca görüp koşar", "Ambulans ve hastane", "Doktor: çok pahalı", "Budları pazarda satar", "Para çuvalıyla döner", "Testere ve sonuç"],
    varyantlar: [DEVAMI, SB_SON],
  },
  {
    id: "imparatorluk-montaji", etiket: "çöpten imparatorluk", grup: "karakter dramı", klip: FLUX, yedek: OMNI, hareket: "orta", altyazi: false, sure: 15, parca: 4, insan: false,
    karakter_tipi: "obje-kafali", anlatim: "sessiz", viral_sure: "~62 sn",
    karakter: "Tek yaramaz kahraman: odun kütüğü kafalı turuncu karakter (tung tung sahur tipi), önce yırtık kıyafet, sonra mor takım elbise.",
    ornekler: ["De7WfPqCQqv 3.4M", "7702118046659349782 3M"],
    kalip: "Çöpten saçma bir ürün, sahte iş, hızla yükselen servet ve lüks, sonunda polis ve kaçış.",
    hikaye: "Odun kafa çöplükte çürük mor üzümleri toplar, çamaşır makinesinde ezip şişeler; 'NEW BEER BOTTLE' diye satar. Para yığınına bakıp ellerini ovuşturur, mor takım elbiseyle lüks restoranda içki satar, 'VIP BAR' açar, spor arabanın yanında telefonla poz verir. Son kare: rıhtımda polis arabaları, o yatla uzaklaşır.",
    kurgu: "12 civarı çekim, 4-6 sn; sözsüz, yalnız müzik; tabela ve ürün etiketi sahnede okunur.",
    cekimler: ["Çöplükte üzüm toplar", "Makinede ezer, şişeler", "Satar, para yığını", "Takım elbise, lüks restoran", "VIP BAR açılır", "Spor araba önünde poz", "Polis gelir, yatla kaçar"],
    varyantlar: [SB_SON, { ad: "yakalanma", ne: "Son çekimde kafeste, kahkaha" }],
  },
  {
    id: "patron-darbesi", etiket: "patron darbesi", grup: "karakter dramı", klip: FLUX, yedek: OMNI, hareket: "orta", altyazi: true, sure: 15, parca: 4, insan: false,
    karakter_tipi: "stilize-insansi", anlatim: "seslendirme-diyalog", viral_sure: "~108 sn",
    karakter: "Kibirli patron: güneş gözlüklü, altın zincirli, 'RICH AF' tişörtlü böcek, pembe flamingo şamandıra. Genç güvercin: altın bandana, 'LILSAX' tişörtü, zincirler. Ofis hayvanları: su aygırı, kunduz, fil, mirket ekibi, bulldog polis.",
    ornekler: ["DgMdfsfBleT 644.5K", "Df-Ppr1hToM 2.1M"],
    kalip: "Kibirli zengin patron ile sokaktan gelen genç; altın piramitli şirkette güç el değiştirir, patron her şeyini kaybedip ağlar.",
    hikaye: "Böcek patron yatak odasında şamandırasıyla altın saçar: 'You need to learn business.' Genç güvercin altın külçelerin üstünde mikrofona konuşur, çalışanlar onu alkışlar. Bulldog polis şapkasını güvercine verir, mirket ekibi onun arkasına dizilir. Patron şamandırasını kaybeder, pembe bir kumaşla kalır; son kare altın paraların içinde ağlar.",
    kurgu: "50 civarı hızlı çekim, 1,5-3 sn; altın, cam ve palmiyeli parlak ofis; tişört yazıları karakteri anlatır.",
    cekimler: ["Patron şamandırayla altın saçar", "Güvercin altın yığınında mikrofonda", "Ofiste çalışanlar ve altın piramit", "Polis şapkası güvercine geçer", "Mirket ekibi ona dizilir", "Patron her şeyini kaybeder", "Altınların içinde ağlar"],
    varyantlar: [DEVAMI, SB_SON],
  },
  // Hamam böceği
  {
    id: "hamam-baskin", etiket: "hamam böceği ailesi", grup: "hamam böceği", klip: OMNI, yedek: FLUX, hareket: "yogun", altyazi: true, sure: 15, parca: 4, insan: false,
    karakter_tipi: "stilize-insansi", anlatim: "seslendirme-diyalog", viral_sure: "~75 sn",
    karakter: "Pixar tarzı hamam böcekleri: kahverengi parlak kabuk, kocaman yuvarlak parlak gözler, kalın kaşlar, geniş ağız, uzun kıvrık antenler, altı bacak ama iki kolu el gibi kullanır; kıyafet yok ya da minik aksesuar. Abartılı ifadeler: gözyaşlı panik, kocaman gülümseme. Aile örneğinde baba, anne ve çocuk gibi ayrı siluetler ve sıcak mutfak vardır. Diğer konularda rolleri ve mekânı brief belirler; örneğin ofis böceğine tanınır iş kıyafeti verilebilir.",
    ornekler: ["7702704272621800710 1.8M"],
    kalip: "Hamam böceği insan dünyasının ciddi bir rolünü oynar. Kullanıcı konusuna uyan dalı seç: aile dramı, ofis ve statü, fiziki kovalamaca, flört veya törende aksilik. Ailede kıtlık ve mutfağa baskın bunlardan yalnız biridir. Böceğe has bir özellik sonucu veya son şakayı değiştirir.",
    hikaye: "Buzdolabının altındaki yuvada çocuk 'Dad, I'm hungry' der; anne yumurtalarını sayar, yiyecek kalmamıştır. Baba şişe kapağından kask takıp gece mutfağa çıkar. Tezgahta bir lokma bulur, tam o an böcek ilacı sıkılır; gözyaşları içinde panikle kaçar. Yuvaya ekmek kırıntısıyla döner, aile sarılır: 'Don't worry babe.' Son kare: insan ailesi dolu sofrada gülüşür.",
    kurgu: "Ritmi konu belirler. Aile dramında ve ofis skeçlerinde yakın yüz tepki planları ve kısa replik altyazıları; kovalamacada alçak kamera, fiziksel aksiyon ve sert kesmeler; gösteri ve döngüde müzik ve tek görsel hareket. Aile örneğinde 2-4 kelimelik sarı vurgulu altyazı ve anlatıcı kullanılır.",
    cekimler: ["Tanıdık insan durumu böcek ölçeğinde görünür", "Karakterin derdi veya izleyiciyi yakalayan tuhaflık okunur", "Karakter çözüm için harekete geçer", "Böceğe has bir özellik bir engeli büyütür ya da çözer", "Bu özellik sonucu veya statüyü değiştirir", "Kısa bir yüz tepkisi ya da fiziksel komedi vurur", "İlk durum tersine döner veya şaka son pozda kapanır"],
    varyantlar: [SB_SON, DEVAMI],
  },
  {
    id: "sera-mirasi", etiket: "sera mirası", grup: "karakter dramı", klip: OMNI, yedek: FLUX, hareket: "orta", altyazi: true, sure: 15, parca: 4, insan: false,
    karakter_tipi: "obje-kafali", anlatim: "seslendirme-diyalog", viral_sure: "70 sn civarı (bölüm başına)",
    karakter: "Lacivert önlüklü nar bahçıvanı, krem ceketli enginar kuzen ve mor eşarplı mor lahana komşu. Bitki yüzeyleri ve yaprak dokuları belirgin, insanı andıran ifadeler.",
    ornekler: ["https://www.tiktok.com/@aivideostar4/video/7706063022241959182 (23,7M)", "https://www.tiktok.com/@aivideostar4/video/7706067830642445581 (10,1M)"],
    kalip: "Bitki karakterleriyle iki bölümlü aile melodramı. Ailenin dışladığı karakter elinde kalan küçük bir ipucunu izler; ilk bölüm bir soruyla biter, ikincisi cevabı gösterir.",
    hikaye: "Aile serasının anahtarları paylaştırılırken enginar kuzen nar bahçıvanına yalnız paslı bir sulama kovası bırakır. Nar, kovanın dibinde büyükannesinin çizdiği gizli bir vana işaretini fark eder. Gece seraya döndüğünde komşusu mor lahana, kuzenin suyu kestiğini söyler. Nar, vanayı açınca kuruduğu sanılan fide sıraları can suyuna kavuşur. Ertesi sabah komşular ilk kasaları toplamaya gelir. Nar yedek anahtarı komşusuna verir.",
    kurgu: "Açılışta haksızlığı kısa bir replikle kur. Repliği yüz tepkisine kes, ipucunu yakın planda göster. Bölüm geçişinde vananın açılıp açılmayacağı açık kalır; devam bölümü aynı mekân ve nesneyle açılır. Aşağıda kısa büyük harfli replik altyazısı, konuşulan kelimede sarı vurgu.",
    cekimler: ["Kuzen kovanın kulpunu bahçıvana doğru iter", "Nar kovanın dibindeki işareti görür", "Komşu seranın kapısında suyun kesildiğini söyler", "Nar vananın kolunu kavrar", "Vana döner ve kuru oluğa su yürür", "Komşular ilk kasaları toplar", "Nar yedek anahtarı komşusuna verir"],
    varyantlar: [DEVAMI],
  },
  // Absürt
  {
    id: "minyatur-dunya", etiket: "minyatür dünya", grup: "absürt", klip: FLUX, yedek: OMNI, hareket: "orta", altyazi: false, sure: 15, parca: 2, insan: false,
    karakter_tipi: "gercekci-giydirilmis", anlatim: "sessiz", viral_sure: "~30 sn",
    karakter: "Minik sakinler (hayvan ya da sebze figürleri) ve dev bir pençe ya da el; ev eşyası araçlar (silikon tabancası, kulak çubuğu, sünger).",
    ornekler: ["DfcDhzjMZOd 11.7M", "Dfk924SMgAQ 5M", "DfPC6CJMps_ 1.5M"],
    kalip: "Arka arkaya üç minik felaket, her birini dev bir el ev eşyasıyla çözer, sakinler sevinir.",
    hikaye: "Minik barajda çatlak büyür, kasaba sular altında kalacakken dev el silikon tabancasıyla çatlağı kapatır. Petrol sızan limanı kulak çubuğuyla temizler. Sel basmış sokağı süngerle kurutur; minik sakinler kollarını kaldırır.",
    kurgu: "5 civarı çekim, 4-8 sn; yazı yok, minyatür ölçek makro, tatmin edici ses.",
    cekimler: ["Barajda çatlak, endişeli sakinler", "Silikon tabancasıyla kapatma", "Petrol sızan liman, kulak çubuğu", "Sel basmış sokak, sünger", "Sakinler sevinir"],
    varyantlar: [SB_SON, { ad: "yanlış alet", ne: "Dev el yanlış eşyayla işi büyütür" }],
  },
  {
    id: "hibrit-yaratik", etiket: "hibrit yaratık", grup: "absürt", klip: FLUX, yedek: OMNI, hareket: "orta", altyazi: true, sure: 15, parca: 2, insan: false,
    karakter_tipi: "gercekci-dogal", anlatim: "altyazi", viral_sure: "~25 sn",
    karakter: "İki hayvanın gerçekçi karışımı (aslan + ahtapot gibi), doğal ortam.",
    ornekler: ["DfPVCE2Ptyi 1.8M", "7704606891569057054 481.5K"],
    kalip: "Ekranda iki hayvan adı ve '+' yazısı, ardından karışım yaratık doğada görünür; birkaç tur arka arkaya.",
    hikaye: "'Lion + Octopus' yazısı; sisli bir kayalıkta yelesi olan, dokunaçlarıyla kayaya tutunan bir aslan belirir. 'Eagle + Shark': deniz üstünde kanatlı bir köpekbalığı süzülür. 'Turtle + Cat': kabuklu bir kedi gerinir.",
    kurgu: "Tek kesintisiz çekim ya da tur başına bir çekim; '+' yazısı sahneye basılır, müzik.",
    cekimler: ["'Lion + Octopus' ve yaratık", "'Eagle + Shark' ve yaratık", "'Turtle + Cat' ve yaratık"],
    varyantlar: [SB_SON, { ad: "evcil", ne: "Yaratık bir evde kanepede uyur" }],
  },
  // Oyun reklamı (Cenker önceki istekte açtı, örnek bekleniyor)
  {
    id: "oyun-strateji", etiket: "strateji oyun reklamı", grup: "oyun reklamı", klip: OMNI, yedek: FLUX, hareket: "yogun", altyazi: true, sure: 15, parca: 1, insan: false,
    karakter_tipi: "stilize-insansi", anlatim: "altyazi", viral_sure: "15-30 sn",
    karakter: "Zırhlı hayvan komutan, ordular ve kale.",
    ornekler: ["doğrulanmadı: Rise of Kingdoms reklam kalıbı"],
    kalip: "Küçük köy saldırı altında, komutan orduyu toplar, dev savaş, kale altın ışıkla yükselir; son kart.",
    hikaye: "Ahşap köy alevler içinde, zırhlı komutan kılıcını kaldırır, ordu toplanır; kuş bakışı dev meydan savaşı; kale altın ışıkla yükselir: 'Build your kingdom'.",
    kurgu: "4 çekim, sinematik; son kartta tek cümle.",
    cekimler: ["Köy saldırı altında", "Komutan orduyu toplar", "Dev savaş, kuş bakışı", "Kale yükselir, son kart"],
    varyantlar: [{ ad: "seçim", ne: "İki yol: savaş ya da ittifak" }, SB_SON],
  },
  // Yeni konseptler (Claude, viral formülden; denenmedi)
  {
    id: "sahte-zengin", etiket: "sahte zengin", grup: "yeni konsept", klip: OMNI, yedek: FLUX, hareket: "yogun", altyazi: true, sure: 15, parca: 3, insan: false,
    karakter_tipi: "stilize-insansi", anlatim: "altyazi", viral_sure: "45 sn hedef",
    karakter: "Kiralık takım elbise ve sahte altın zincirli tavuskuşu (gösterişçi), alçakgönüllü zengin baykuş kız (eski hırka), garson rakun.",
    ornekler: ["konsept: pembe dizi ve imparatorluk kalıplarının karışımı"],
    kalip: "Gösterişçi biri zengin kılığında flört eder, alçakgönüllü olanı küçümser; kartı reddedilince ifşa olur, küçümsediği kız gerçek zengin çıkar.",
    hikaye: "Tavuskuşu kiralık spor araba ve sahte zincirle restorana gelir, eski hırkalı baykuşa 'bu masa sana göre değil' der. Hesap gelir, kartı reddedilir; garson rakun zinciri ısırır, zincir pas çıkar. Baykuş sakince siyah kartını uzatır, restoranın sahibi olduğu anlaşılır. Son kare: tavuskuşu önlükle bulaşık yıkar, tüyleri ıslak.",
    kurgu: SABUN_KURGU,
    cekimler: ["Kiralık arabayla gösterişli geliş", "Baykuşu küçümser", "Kart reddedilir, zincir pas çıkar", "Baykuş siyah kartı uzatır", "Restoranın sahibi olduğu anlaşılır", "Tavuskuşu bulaşık yıkar"],
    varyantlar: [DEVAMI, SB_SON],
  },
  {
    id: "ebeveyn-fedakarlik", etiket: "ebeveyn fedakarlığı", grup: "yeni konsept", klip: OMNI, yedek: FLUX, hareket: "orta", altyazi: true, sure: 15, parca: 3, insan: false,
    karakter_tipi: "obje-kafali", anlatim: "altyazi", viral_sure: "45 sn hedef",
    karakter: "Yıpranmış ekmek somunu baba (her fedakarlıkta bir dilim eksilir), üç yavru kruvasan; büyüyünce takım elbiseli parlak kruvasanlar.",
    ornekler: ["konsept: banana dad (7688801734315019553 1.5M) ve melodram kalıbından"],
    kalip: "Ebeveyn çocukları için kendinden parça verir; çocuklar zengin olunca onu unutur; sonunda biri dönüp onu kurtarır.",
    hikaye: "Kış gecesi somun baba aç yavrularına kendi dilimlerini koparıp verir, her gece biraz küçülür. Yıllar geçer, kruvasanlar takım elbiseli zengin olur, telefonda babalarını meşgul çevirir. Bir tanesi eski fırının önünden geçerken vitrinde tek dilim kalmış babasını görür, ağlayarak içeri koşar. Son kare: bütün aile fırında, baba yeniden taze.",
    kurgu: SABUN_KURGU + " 'Years later' kartı zaman atlaması.",
    cekimler: ["Baba dilimini koparıp verir", "Her gece küçülür", "'Years later': zengin kruvasanlar", "Telefonda babayı meşgul çevirirler", "Biri vitrinde tek dilim babayı görür", "Fırında yeniden aile"],
    varyantlar: [DEVAMI, SB_SON],
  },
  {
    id: "yillar-sonra", etiket: "yıllar sonra intikam", grup: "yeni konsept", klip: OMNI, yedek: FLUX, hareket: "orta", altyazi: true, sure: 15, parca: 3, insan: false,
    karakter_tipi: "stilize-insansi", anlatim: "altyazi", viral_sure: "45 sn hedef",
    karakter: "Okulda alay edilen gözlüklü ördek yavrusu, büyüyünce zarif CEO kuğu; zorbalar havalı kaz çetesi, büyüyünce iş arayan kazlar.",
    ornekler: ["konsept: pembe dizi rol değişimi ve çirkin ördek yavrusu"],
    kalip: "Zorbalanan küçük yıllar sonra başarılı olur; zorbalar ondan iş ister; tek bakışla rol değişimi.",
    hikaye: "Okul bahçesinde kaz çetesi gözlüklü ördeğin kitaplarını su birikintisine atar, gülerler. 'Years later': cam ofiste zarif bir kuğu CEO koltuğuna oturur. Kapıdan iş görüşmesine eski zorba kazlar girer, özgeçmişleri titrer. Kuğu gözlüğünü takar; kazlar onu tanır, donar.",
    kurgu: SABUN_KURGU + " İlk ve son karede aynı gözlük; tanıma anı yakın plan.",
    cekimler: ["Kazlar ördeğin kitaplarını suya atar", "'Years later': kuğu CEO", "Eski zorbalar iş görüşmesine gelir", "Kuğu gözlüğünü takar", "Kazlar onu tanır, donar"],
    varyantlar: [DEVAMI, SB_SON],
  },
  {
    id: "trend-ceo", etiket: "trend CEO dizisi", grup: "yeni konsept", klip: FLUX, yedek: OMNI, hareket: "orta", altyazi: true, sure: 15, parca: 3, insan: false,
    karakter_tipi: "stilize-insansi", anlatim: "altyazi", viral_sure: "45 sn hedef",
    karakter: "Gündemdeki ünlüyü andıran tatlı hayvan (birebir değil, imzası: deri ceket, gözlük ya da saç), şirket çalışanı hayvanlar; haysiyete saygılı, komik.",
    ornekler: ["konsept: patron darbesi kalıbı + günün trend konusu (topic ajanından)"],
    kalip: "Günün teknoloji ya da iş haberini, ünlüyü andıran tatlı bir hayvan CEO'nun pembe dizisi olarak anlatır; haberin dönüşü hikayenin dönüşüdür.",
    hikaye: "Deri ceketli penguen CEO sahnede yeni çipi tanıtır, kalabalık alkışlar. Gece ofiste son GPU'yu kilitli kasaya koyar. Sabah kasa boştur; GPU'yu kaçıran 'gpu poor.' şapkalı hamam böceğidir. Penguen gülümser, ceketini çıkarıp ona giydirir: 'Welcome to the team.'",
    kurgu: SABUN_KURGU + " Haber manşeti ya da sahne ekranı konuyu ilk 2 sn'de söyler.",
    cekimler: ["Sahnede ürün tanıtımı, alkış", "Gece son GPU kasaya", "Sabah kasa boş", "Kaçıran böcek yakalanır", "CEO ceketini ona giydirir"],
    varyantlar: [DEVAMI, { ad: "marka anı", ne: "Ürün ya da logo sahnede doğal bir nesne olarak" }],
  },
];

export const SABLON_IDLER = SABLONLAR.map((s) => s.id);
export const sablon = (id: string) => SABLONLAR.find((s) => s.id === id);
// Cenker'in çıkardıkları; havuzdaki kayıtlar bu türlerde kalır, arayüzde ve üretimde yok.
export const CIKARILAN = ["egitici-animasyon", "insan-skec", "oyun-yanlis-secim", "ai-absurd-surreal", "hamam-dugun", "hayvan-aksiyon", "hayvan-girisim"];
