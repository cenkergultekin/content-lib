// Tarzların panelde görünen tek kelimelik konsept adı. Kimlik (id) backend/lib/sablonlar.ts'de kalır.
export const TUR_ADI: Record<string, string> = {
  "ai-hayvan-hikaye": "kitten",
  "hayvan-pembe-dizi": "soap",
  "hayvan-spor": "athlete",
  "vahsi-yasam": "wildlife",
  "guvercin-cantina": "pigeon",
  "ai-karakter-drama": "melodrama",
  "yemek-intikam": "revenge",
  "obje-tuhaf-dert": "object",
  "imparatorluk-montaji": "empire",
  "patron-darbesi": "coup",
  "hamam-baskin": "cockroach",
  "sera-mirasi": "greenhouse",
  "minyatur-dunya": "miniature",
  "hibrit-yaratik": "hybrid",
  "oyun-strateji": "strategy",
  "sahte-zengin": "impostor",
  "ebeveyn-fedakarlik": "sacrifice",
  "yillar-sonra": "comeback",
  "trend-ceo": "ceo",
};

export const turAdi = (id: string) => TUR_ADI[id] ?? id.split("-")[0];
