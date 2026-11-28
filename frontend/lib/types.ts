export type Satir = {
  kayit: { id: string; kategori: string; views: string; concept: string; outlier?: number | null; hook_0_3s?: { visual?: string } };
  izlenme: number;
  gun1: boolean;
  oncelik: number;
  yapilabilirlik: string;
  video: boolean;
  recete: { ad: string; model: string }[] | null;
};

export type PanelData = { turler: string[]; satirlar: Satir[] };

export type Uretim = {
  id: string;
  baslik: string;
  rota?: { kare: string; klip: string; ses?: string };
  tahmini_usd: number;
  uyarilar?: string[];
  asama: "kareler" | "bitti" | "hata" | "kuru";
  hata?: string;
  karakterler?: { ad: string; sheet?: { gorsel?: string } }[];
  sahneler: { ne_olur: string; kamera: string; ses: string; sure: number; gorsel?: string; ekran_yazisi?: string }[];
};
