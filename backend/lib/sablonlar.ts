// 20 video template'i (Cenker, 2026-11-28). Kesim sayacı, ASMR pres ve fizik simülasyonu kodla üretildiği için dışarıda.
// Model kuralı: absürt ve saçma işler H3 reference; yoğun harekette karakter tutarlılığı gerekiyorsa Omni Flash 1.2 reference.
// Karakter görseli seedream 5.5 (0,05 $). Storyboard yok: girdi karakter görseli + senaryodan prompt.
// Altyazısız template'lerin bir varyantı yavaş çekim, siyah-beyaz bir son karedir (hamam böceği videolarındaki kapanış).
// Bu dosya tek kaynaktır: brain.ts TURLER buradan, beyin/turler/*.md `sablon-yaz.ts` ile buradan yazılır.

export type Hareket = "yogun" | "orta" | "dusuk";
export type Varyant = { ad: string; ne: string };
export type Sablon = {
  id: string;
  etiket: string;
  grup: "hayvan hikayesi" | "karakter dramı" | "hamam böceği" | "absürt" | "oyun reklamı" | "insanlı";
  klip: "h3-reference" | "omni-flash-1-2-reference";
  yedek: "h3-reference" | "omni-flash-1-2-reference";
  hareket: Hareket;
  altyazi: boolean;
  sure: number;
  insan: boolean;
  karakter: string;
  ornekler: string[];
  kalip: string;
  cekimler: string[];
  varyantlar: Varyant[];
};

const H3 = "h3-reference" as const;
const OMNI = "omni-flash-1-2-reference" as const;
const SB_SON: Varyant = {
  ad: "yavaş çekim siyah-beyaz son",
  ne: "Son çekim 2-3 sn yavaş çekime iner, görüntü siyah-beyaza döner, ses tek bir notada kalır; yazı yok. ffmpeg ile kurguda: son 3 sn `setpts=2*PTS,hue=s=0`.",
};

export const SABLONLAR: Sablon[] = [
  // Hayvan hikayesi
  {
    id: "ai-hayvan-hikaye", etiket: "hayvan duygusal", grup: "hayvan hikayesi", klip: H3, yedek: OMNI, hareket: "orta", altyazi: true, sure: 15, insan: false,
    karakter: "giydirilmiş iki yavru hayvan (kedi), fal tişörtü + gpu poor şapka",
    ornekler: ["Dfaal04NcRF 27.2M", "DfRkvMcvaH5 10.8M", "7705757016886742285 10M"],
    kalip: "Yoksulluk ya da yalnızlıktan küçük bir kurtuluşa; tek duygusal yay, her çekim tek olay.",
    cekimler: ["{kahraman} soğukta ya da yoksullukta, sıcak bir yere dışarıdan bakıyor", "{yardımcı} onu teselli ediyor, bir söz veriyor", "{kahraman} çalışıyor ya da çabalıyor, küçük bir başarı", "Kavuşma: ilk karenin tersi, artık içerideler"],
    varyantlar: [{ ad: "Part 1 cliffhanger", ne: "Son çekim tehlikeyle biter, altyazı 'Part 2?'" }, { ad: "sessiz", ne: "Altyazısız, yalnız müzik; duygu yüz ifadesinden" }],
  },
  {
    id: "hayvan-pembe-dizi", etiket: "hayvan pembe dizi", grup: "hayvan hikayesi", klip: OMNI, yedek: H3, hareket: "yogun", altyazi: true, sure: 15, insan: false,
    karakter: "insan gibi giyinmiş kedi ve domuz hibrit karakterler (karakter sayfası)",
    ornekler: ["7708848375310945558 4.3M", "DgJeMa3JDsR 3.3M", "7688701203936562454 858.7K"],
    kalip: "Melodram: ihanet, kaza, hamilelik; karakterler abartılı ciddi, olaylar ani. Part 1 diye biter.",
    cekimler: ["Kanca: ani darbe ya da kaza, {kurban} yere düşüyor", "{hain} yeni partnerle uzaklaşıyor, {kurban} izliyor", "{kurban} tek başına zorlanıyor (tekerlekli sandalye, yağmur)", "Dönüş: beklenmedik biri yardıma geliyor, 'Part 1'"],
    varyantlar: [{ ad: "intikam", ne: "Son çekim kurbanın güçlenmiş dönüşü" }, SB_SON],
  },
  {
    id: "hayvan-girisim", etiket: "hayvan girişim", grup: "hayvan hikayesi", klip: H3, yedek: OMNI, hareket: "orta", altyazi: false, sure: 15, insan: false,
    karakter: "iki giydirilmiş güvercin ya da sokak hayvanı",
    ornekler: ["7682334344362396950 1.4M", "DgMdfsfBleT 644.5K"],
    kalip: "Çöpten imparatorluğa hızlı montaj: absürt bir bolluk anı, iş kurma, zenginlik, sonda kovalamaca.",
    cekimler: ["Kanca: çöp kamyonu {kahraman}ların üstüne yığın döker", "Yığından iş kurarlar: tezgah, ilk müşteri", "Zincir büyür: tabela, kuyruk, para", "Takım elbiseli büyük yırtıcılar kapıda, kaçış"],
    varyantlar: [SB_SON, { ad: "patron darbesi", ne: "Son çekimde çırak patronu koltuktan atar" }],
  },
  {
    id: "hayvan-aksiyon", etiket: "hayvan aksiyon parodisi", grup: "hayvan hikayesi", klip: OMNI, yedek: H3, hareket: "yogun", altyazi: false, sure: 15, insan: false,
    karakter: "giydirilmiş kedi ekibi (karakter sayfası)",
    ornekler: ["Df15HBxoIr1 21.9M", "7704348358432902430 5.8M"],
    kalip: "Soygun ya da kovalamaca filmi parodisi; ciddi sinema dili, saçma hayvan davranışı.",
    cekimler: ["Plan: ekip masada haritaya bakıyor", "Giriş: lazerlerin arasından süzülme", "Kaçış: araba kovalamacası, devrilen balık tezgahı", "Ganimet: kasa açılır, içinden {ödül} çıkar"],
    varyantlar: [SB_SON, { ad: "fail son", ne: "Ganimet sıradan bir şey çıkar, ekip donakalır" }],
  },
  {
    id: "hayvan-spor", etiket: "hayvan spor", grup: "hayvan hikayesi", klip: OMNI, yedek: H3, hareket: "yogun", altyazi: false, sure: 10, insan: false,
    karakter: "gerçekçi savan hayvanları, forma ya da tişörtle",
    ornekler: ["DfTlayKJIlf 6.8M", "7712127591695518998 2M"],
    kalip: "Hangi hayvan kazanacak merakı: tek bir spor anı, yavaş çekim zirve, seyirci hayvanların tepkisi.",
    cekimler: ["Hazırlık: {sporcu} pozisyon alır, seyirci hayvanlar", "Hamle: şut ya da atlayış", "Zirve: yavaş çekim kurtarış ya da iniş", "Tepki: tribün çılgına döner"],
    varyantlar: [SB_SON, { ad: "fail", ne: "Zirvede komik başarısızlık" }],
  },
  {
    id: "vahsi-yasam", etiket: "vahşi yaşam dramı", grup: "hayvan hikayesi", klip: OMNI, yedek: H3, hareket: "yogun", altyazi: false, sure: 10, insan: false,
    karakter: "giydirilmemiş gerçekçi hayvanlar; maskot yok",
    ornekler: ["7709597076178504983 15.8M", "7691941091737652494 5.1M", "DeDP7vIPOW5 2.5M"],
    kalip: "Belgesel görünümlü uydurma av ya da koruma anı; gerilim ve anne-yavru duygusu. Kan yok.",
    cekimler: ["Geniş belgesel plan: {avcı} {av}ı fark eder", "Yaklaşma: alçak açı, sessizlik", "Atak: ani hareket, toz", "Sonuç: anne araya girer ya da av kaçar"],
    varyantlar: [SB_SON, { ad: "beklenmedik dostluk", ne: "Atak yerine avcı yavruyu korur" }],
  },
  // Karakter dramı
  {
    id: "ai-karakter-drama", etiket: "yemek melodramı", grup: "karakter dramı", klip: OMNI, yedek: H3, hareket: "yogun", altyazi: true, sure: 15, insan: false,
    karakter: "yiyecek kafalı üç karakter (karakter sayfası), fal tişörtü + gpu poor şapka",
    ornekler: ["7706053631392484616 32.2M", "DfxH-CAMV5D 8.4M", "DfulXQsqbSB 10M"],
    kalip: "İyilik, ihanet, sürpriz kurtarıcı; ciddi oyun, yemek mantığıyla saçma olaylar. Kurtarıcı ilk kez 3. çekimde.",
    cekimler: ["{kahraman} son yiyeceğini {hain}e verir", "{hain} güçlenir ve {kahraman}ı tavaya iter", "{kurtarıcı} ilk kez görünür ve onu kurtarır", "Ödül: altın sos, el ele; {hain} şaşkın"],
    varyantlar: [{ ad: "düğün", ne: "İkinci yarıda hain dev yumurta gelinle evlenir" }, { ad: "cinsiyetsiz ad", ne: "Omni filtresi için kahramanın adı cinsiyetsiz, zamir yerine ad" }],
  },
  {
    id: "yemek-intikam", etiket: "yemek intikam", grup: "karakter dramı", klip: OMNI, yedek: H3, hareket: "yogun", altyazi: true, sure: 15, insan: false,
    karakter: "sebze ya da meyve kafalı karakter çifti",
    ornekler: ["7695740578675363102 1.4M", "7688801734315019553 1.5M", "DetCB8mMFf3 1.6M"],
    kalip: "Biri ötekini tüketerek güçlenir, onu atar; atılan geri döner ve rolleri tersine çevirir.",
    cekimler: ["Kanca: yatakta uyanış, 'what happened to you'", "{hain} {kurban}dan yaprak koparıp güçlenir", "{kurban} solar ve atılır", "İntikam: {kurban} yeniden yeşerir, {hain} küçülür"],
    varyantlar: [SB_SON, { ad: "iş kurma", ne: "Ortadaki güç bir ürüne (güzellik hapı) dönüşür" }],
  },
  {
    id: "obje-tuhaf-dert", etiket: "obje tuhaf dert", grup: "karakter dramı", klip: H3, yedek: OMNI, hareket: "orta", altyazi: true, sure: 15, insan: false,
    karakter: "mutfak eşyası kafalı çift (kaşık, fincan)",
    ornekler: ["Del1bjCKeo1 7.8M"],
    kalip: "Kahramanın vücudunda saçma ve tekrarlayan bir dert (ağzından ağaç çıkar); çözüm yolculuğu duygusal tonda.",
    cekimler: ["Kanca: esneme ve ağzından {saçma nesne} fırlar", "Dert büyür, günlük hayat bozulur", "Partneri çare arar (doktor, para)", "Saçma çözüm ve duygusal kucaklaşma"],
    varyantlar: [SB_SON, { ad: "Part 1", ne: "Dert ikiye katlanarak biter" }],
  },
  {
    id: "imparatorluk-montaji", etiket: "imparatorluk montajı", grup: "karakter dramı", klip: H3, yedek: OMNI, hareket: "orta", altyazi: false, sure: 15, insan: false,
    karakter: "tek bir yaramaz obje karakter (odun kütüğü, tung tung sahur tipi)",
    ornekler: ["De7WfPqCQqv 3.4M", "7702118046659349782 3M"],
    kalip: "Hızlı kesmeli, sözsüz yükseliş: saçma iş, dolandırıcılık, lüks, kaçış. Yalnız müzik.",
    cekimler: ["Kanca: {kahraman} saçma bir yığının ortasında", "Saçma iş kurar, müşteriler gelir", "Lüks: yat, altın", "Polis gelir, {kahraman} yatla kaçar"],
    varyantlar: [SB_SON, { ad: "yakalanma", ne: "Son çekimde kafeste, kahkaha" }],
  },
  {
    id: "patron-darbesi", etiket: "patron darbesi", grup: "karakter dramı", klip: H3, yedek: OMNI, hareket: "orta", altyazi: true, sure: 15, insan: false,
    karakter: "altın zincirli böcek patron ve genç güvercin çırak",
    ornekler: ["DgMdfsfBleT 644.5K", "7682334344362396950 1.4M"],
    kalip: "Kurumsal güç savaşı absürt servet metaforlarıyla; replikler altyazıda, son darbe.",
    cekimler: ["Kanca: {patron} kameraya 'You need to learn business'", "{çırak} işi öğrenir, altın yığılır", "Toplantıda gerilim", "Darbe: {çırak} koltuğa oturur, {patron} kapı dışarı"],
    varyantlar: [SB_SON, { ad: "iş görüşmesi", ne: "Aynı dakikada işe alınıp emekli olma esprisi" }],
  },
  // Hamam böceği
  {
    id: "hamam-baskin", etiket: "hamam böceği baskın", grup: "hamam böceği", klip: OMNI, yedek: H3, hareket: "yogun", altyazi: true, sure: 15, insan: false,
    karakter: "Rocky: gerçekçi makro hamam böceği, fal tişörtü + gpu poor şapka",
    ornekler: ["7702704272621800710 1.8M", "DdB_ZtjMJeB 1M"],
    kalip: "Gece mutfak baskını: hazırlık, tek ganimet, ölümcül tehlike (terlik), eve dönüş ve kutlama. İnsan yok, yalnız terlik.",
    cekimler: ["Buzdolabı altında hazırlık: şişe kapağı kask", "Fayanslarda koşu, tek {ganimet}", "Terlik iner, son anda kaçış", "Kibrit kutusu masada kutlama dansı"],
    varyantlar: [SB_SON, { ad: "terlik kazanır", ne: "Son çekim terlik inerken yavaş çekim siyah-beyaz donar, altyazısız" }],
  },
  {
    id: "hamam-dugun", etiket: "hamam böceği düğün", grup: "hamam böceği", klip: OMNI, yedek: H3, hareket: "yogun", altyazi: false, sure: 10, insan: false,
    karakter: "gelinlik ve smokinli gerçekçi hamam böcekleri; damat Rocky olabilir",
    ornekler: ["DdB_ZtjMJeB 1M"],
    kalip: "Gerçekçi böcekler kibrit kutusu kürsülerde nikah, sonra Latin müziğiyle toplu dans.",
    cekimler: ["Gelin ve damat kibrit kutularında oturur, 'You look beautiful'", "Müzik başlar, misafir böcekler toplanır", "Toplu dans, şişe kapağı pist", "Geniş plan: tüm salon dans ediyor"],
    varyantlar: [SB_SON, { ad: "terlik baskını", ne: "Dans ortasında terlik iner, herkes dağılır" }],
  },
  // Absürt
  {
    id: "ai-absurd-surreal", etiket: "absürt", grup: "absürt", klip: H3, yedek: OMNI, hareket: "orta", altyazi: false, sure: 10, insan: false,
    karakter: "maskot: gerçekçi mor kaplan, fal tişörtü + gpu poor şapka",
    ornekler: ["DfMTYghR_fQ 37.8M", "DfZ4JPppE4F 19.5M", "DfFHbUWvNO8 6.2M"],
    kalip: "İlk saniyede tek 'olmaz böyle şey' imgesi; ölçek büyür, geçiş duman ya da bulutla gizlenir, sonda en büyük görüntü.",
    cekimler: ["Kanca: {maskot} imkansız işi yapıyor (MacBook ekiyor)", "Mekanizma yakın planı, duman ya da bulut", "Bulut açılır: ödül, dev ölçek"],
    varyantlar: [SB_SON, { ad: "dev ölçek", ne: "Dev hayvan limanda vinçlerle oynar" }],
  },
  {
    id: "minyatur-dunya", etiket: "minyatür dünya", grup: "absürt", klip: H3, yedek: OMNI, hareket: "orta", altyazi: false, sure: 10, insan: false,
    karakter: "dev el yerine maskotun pençesi; minik sakinler hayvan ya da sebze",
    ornekler: ["DfcDhzjMZOd 11.7M", "Dfk924SMgAQ 5M", "DfPC6CJMps_ 1.5M"],
    kalip: "Minik kasabada felaket, dev bir el ev eşyasıyla çözer, sakinler sevinir.",
    cekimler: ["Felaket: kirli ya da kızıl su, minik sakinler endişeli", "Dev pençe {ev eşyası}yla iner", "Su berraklaşır", "Sakinler kollarını kaldırır"],
    varyantlar: [SB_SON, { ad: "yanlış alet", ne: "Pençe yanlış eşyayla işi büyütür" }],
  },
  {
    id: "hibrit-yaratik", etiket: "hibrit yaratık", grup: "absürt", klip: H3, yedek: OMNI, hareket: "orta", altyazi: false, sure: 10, insan: false,
    karakter: "iki hayvanın karışımı gerçekçi yaratık",
    ornekler: ["DfPVCE2Ptyi 1.8M", "7704606891569057054 481.5K"],
    kalip: "Çizimden gerçeğe ya da gerçek doğada ilk görünüş; yaratık yavaşça ortaya çıkar.",
    cekimler: ["Kağıtta çizim ya da sisli çalı", "Çizim canlanır ya da çalı aralanır", "Yaratık tam görünür, kamera açılır"],
    varyantlar: [SB_SON, { ad: "evcil", ne: "Yaratık bir evde kanepede uyuyor" }],
  },
  // Oyun reklamı
  {
    id: "oyun-strateji", etiket: "strateji oyun reklamı", grup: "oyun reklamı", klip: OMNI, yedek: H3, hareket: "yogun", altyazi: true, sure: 15, insan: false,
    karakter: "maskot komutan (mor kaplan zırhlı), ordular ve kale",
    ornekler: ["doğrulanmadı: Rise of Kingdoms reklam kalıbı, vidIQ kredisi bitti"],
    kalip: "Sinematik strateji oyunu reklamı: küçük köy, ordu büyür, dev savaş, kale yükselir; sonda 'Build your kingdom' kartı.",
    cekimler: ["Kanca: küçük ahşap köy saldırı altında", "Komutan {maskot} orduyu toplar", "Dev meydan savaşı, kuş bakışı", "Kale altın ışıkla yükselir, son kart"],
    varyantlar: [{ ad: "seçim", ne: "İki yol: savaş ya da ittifak, ekranda seçim butonu" }, SB_SON],
  },
  {
    id: "oyun-yanlis-secim", etiket: "fail oyun reklamı", grup: "oyun reklamı", klip: H3, yedek: OMNI, hareket: "orta", altyazi: true, sure: 10, insan: false,
    karakter: "maskot kahraman, iki kapı ya da pim",
    ornekler: ["doğrulanmadı: 'only 1% can solve' fail reklam kalıbı, vidIQ kredisi bitti"],
    kalip: "Kahraman bariz yanlış seçimi yapar, felaket olur; izleyici 'ben yapardım' der. Üstte soru yazısı.",
    cekimler: ["Soru: 'Which door?' iki kapı", "Kahraman yanlış kapıyı açar", "Felaket: lav, köpekbalığı", "Yazı: 'Only 1% can solve'"],
    varyantlar: [{ ad: "doğru seçim", ne: "Son çekimde geri sarılır, doğru kapı, hazine" }, SB_SON],
  },
  // İnsanlı
  {
    id: "insan-skec", etiket: "aile skeçleri", grup: "insanlı", klip: H3, yedek: OMNI, hareket: "orta", altyazi: false, sure: 15, insan: true,
    karakter: "3D çizgi film çılgın büyükanne ve aile (karakter sayfası)",
    ornekler: ["DfLAvPfTTUl 1.6M"],
    kalip: "Arka arkaya bağımsız kısa skeçler; her biri bir kurulum ve hızlı punchline, yalnız müzik.",
    cekimler: ["Skeç 1: kasada ürünler uçarak sepete dolar", "Skeç 2: büyükanne kaykayla market koridorunda", "Skeç 3: büyükanne torununu yarışta geçer"],
    varyantlar: [SB_SON, { ad: "tek skeç", ne: "Tek skeç 10 sn, daha uzun kurulum" }],
  },
  {
    id: "egitici-animasyon", etiket: "3D bilgi simülasyonu", grup: "insanlı", klip: H3, yedek: OMNI, hareket: "dusuk", altyazi: true, sure: 15, insan: true,
    karakter: "saydam 3D vücut ya da mekanizma; karakter görseli gerekmez",
    ornekler: ["7710035002070682894 9.8M", "7706497207561768224 6.9M", "7702911677179776286 6.3M"],
    kalip: "'Bunu hiç görmemiştim': saydam vücutta ya da makinede bir süreç içeriden adım adım.",
    cekimler: ["Kanca: {nesne} vücuda girer", "Sürecin ilk adımı yakın plan", "Dönüşüm", "Sonuç ve kısa bilgi yazısı"],
    varyantlar: [{ ad: "anlatımsız", ne: "Yalnız efekt sesi, altyazısız" }, SB_SON],
  },
];

export const SABLON_IDLER = SABLONLAR.map((s) => s.id);
export const sablon = (id: string) => SABLONLAR.find((s) => s.id === id);
