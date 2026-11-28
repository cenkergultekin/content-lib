export const GRUPLAR = { genel: "Genel", bireysel: "Bireysel", kurumsal: "Kurumsal" } as const;
export type Grup = keyof typeof GRUPLAR;
export type MusteriGrubu = Exclude<Grup, "genel">;

export function grupAl(value: unknown): Grup {
  return value === "bireysel" || value === "kurumsal" ? value : "genel";
}

export const TUR_ADLARI: Record<string, string> = {
  "kesim-sayac": "Kesim sayacı", "fizik-simulasyon": "Fizik",
  "ai-hayvan-hikaye": "Hayvan hikâyesi", "ai-karakter-drama": "Karakter dramı",
  "ai-absurd-surreal": "Absürt", "surreal-asmr": "Sürreal ASMR",
  "egitici-animasyon": "Bilgi", "minyatur-dunya": "Minyatür",
  "yemek-asmr": "Yemek", "anlatim-broll": "Anlatım",
};

export type Konu = { id: string; tur: string; ad: string; izlenme: string };
export type Talep = {
  id: string;
  grup: MusteriGrubu;
  marka: string;
  kitle: string;
  amac: string;
  konseptler: string[];
  konu: Konu;
  zaman: string;
};

export const SENARYOLAR = [
  { ad: "Bireysel", adimlar: [
    { id: "hesap-konsepti", ad: "Sosyal medya konsepti" },
    { id: "tek-konsept", ad: "Tek konsept", dal: "veya" },
    { id: "birlesik-konsept", ad: "İki konsepti birleştir", dal: "veya" },
  ] },
  { ad: "Kurumsal", adimlar: [
    { id: "marka-adi", ad: "Marka bilgisi" },
    { id: "hedef-kitle", ad: "Hedef kitle ve video amacı" },
    { id: "marka-konsepti", ad: "İçerik konsepti" },
  ] },
] as const;

export const URETIM_ADIMLARI = [
  { id: "viral-konu", ad: "Viral konu seçimi" },
  { id: "video-talebi", ad: "Video talebi ve grup" },
  { id: "brain-md", ad: "Brain MD ve model rotası" },
  { id: "storyboard", ad: "Storyboard ve sahne kareleri" },
  { id: "review", ad: "Review ve onay" },
  { id: "klip", ad: "Klip ve kompozit", durum: "Bekliyor" },
] as const;
