import { randomInt } from "node:crypto";
import { execFileSync } from "node:child_process";
import { sablon } from "./sablonlar";
import { videoYolu } from "./kaynak";

const SEEDREAM = "bytedance/seedream/v5.5/text-to-image";

export const KARAKTER_TASARIMI = "Invent original characters for this story. Use the format's material, anatomy, proportions, emotional expression and rendering language. Preserve the function of a reference character in the story while choosing a new species, food, object, shape or costume. Keep each character readable by silhouette, surface and one signature detail. Use real animal fur, shell, plant, or object material across the entire face for nonhuman characters. Ordinary story characters are fictional and do not inherit a public figure's face, costume or likeness. Keep designs simple and clearly original: never resemble a famous film, cartoon or game character (no animals in business suits).";
export const TURNAROUND = "One production turnaround on a 16:9 light gray seamless studio sweep. Reproduce exactly the same character asset in all views, neutral pose. Left: exact front. Middle: exact right-facing 90-degree profile, far eye occluded. Right: exact 180-degree back, face hidden. Every view is full body at the same scale, ground line, camera height and distance, with natural tall proportions for the species. Lock the head shape, silhouette, body proportions, material, markings, costume and accessories from the canonical front view. Show details from the angle where they naturally appear. No other characters, panels, labels or captions.";

const ABSURT_TOHUMLARI: Record<string, readonly string[]> = {
  "character object drama": [
    "a physical response of the food or object gives away something the character is hiding",
    "the character uses an everyday object for the wrong purpose and owes someone for the result",
    "a property of the character's material changes who has the power in an ordinary social situation",
    "a visible mark or missing piece gives the character an unexpected obligation",
  ],
  "animal melodrama": [
    "recognizable species behavior causes an ordinary social misunderstanding",
    "an animal instinct interferes with the character's attempt to help, then makes the help possible",
    "a familiar household item means something different at the animal's scale",
  ],
  "wildlife or sport": [
    "an anatomically believable movement makes the situation unexpectedly resolve",
    "the scale or silhouette of the animal changes how it can solve the immediate problem",
    "two natural animal behaviors collide and the outcome is visible in a single action",
  ],
  "small-scale or hybrid spectacle": [
    "an ordinary object's scale changes what the character can do with it",
    "a surprising material solves a practical problem at that scale",
    "different anatomical features cooperate to cause a visible unexpected result",
  ],
};

export function karakterAbsurtizmi(tur: string) {
  const s = sablon(tur);
  const grup = /^(vahsi-yasam|hayvan-spor|oyun-strateji)$/.test(tur) ? "wildlife or sport"
    : /^(minyatur-dunya|hibrit-yaratik)$/.test(tur) ? "small-scale or hybrid spectacle"
    : s?.karakter_tipi === "obje-kafali" ? "character object drama" : "animal melodrama";
  const fikirler = ABSURT_TOHUMLARI[grup];
  return `Develop one category-appropriate absurd premise from this starting point: ${fikirler[randomInt(fikirler.length)]}. Invent the exact trait and action from the current topic and cast; do not repeat the example's trick. Introduce it as a visible event, make it cause a later choice or reversal, and carry its effects across shots. Give supporting characters distinct responses, not the same gimmick. Keep the visual physics and emotional register of the category. Avoid random decoration, slapstick in serious drama, and impossible anatomy in natural footage.`;
}

export function seedreamEdit(endpoint: string) {
  return endpoint === SEEDREAM ? endpoint.replace(/text-to-image$/, "edit") : null;
}

export function karakterKareleri(tur: string, ornek?: string): string[] {
  const sablonOrnekleri = sablon(tur)?.ornekler.flatMap((s) => {
    const eslesme = s.match(/^(?:https:\/\/[^\s]+\/video\/)?([\w-]+)\s+(?:\(?\d)/);
    return eslesme ? [eslesme[1]] : [];
  }) ?? [];
  for (const id of new Set(ornek ? [ornek, ...sablonOrnekleri] : sablonOrnekleri)) {
    const video = videoYolu(id);
    if (!video) continue;
    try {
      const sure = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]).toString().trim());
      if (!Number.isFinite(sure) || sure <= 0) continue;
      return [0.15, 0.4].map((oran) => {
        const jpg = execFileSync("ffmpeg", ["-v", "error", "-ss", (sure * oran).toFixed(2), "-i", video, "-frames:v", "1", "-vf", "scale=-2:512", "-f", "image2", "-c:v", "mjpeg", "pipe:1"]);
        if (!jpg.length) throw new Error("örnek kare boş");
        return `data:image/jpeg;base64,${jpg.toString("base64")}`;
      });
    } catch {
      // Bozuk veya yerelde eksik video yerine sıradaki örnek ya da tür tarifi.
    }
  }
  return [];
}

export function karakterOnGirdisi(endpoint: string, tarif: string, kareler: string[]) {
  const edit = seedreamEdit(endpoint);
  return {
    endpoint: edit && kareler.length ? edit : endpoint,
    input: {
      prompt: `Create the canonical front view of this new character. ${tarif}\nOne character, full body, eye-level exact front, natural proportions, pale cool-gray seamless background, even studio light, bare floor, no captions or labels. ${KARAKTER_TASARIMI} ${edit && kareler.length ? "Attached video frames are style references only. Follow their rendering, material response and acting tone. Build the described new character without borrowing the depicted cast, shot, set or composition." : ""}`,
      image_size: "portrait_4_3",
      ...(edit && kareler.length ? { image_urls: kareler } : {}),
    },
  };
}

export function karakterSheetGirdisi(endpoint: string, tarif: string, on: string) {
  const edit = seedreamEdit(endpoint);
  if (!edit) return null;
  return {
    endpoint: edit,
    input: {
      prompt: `${TURNAROUND}\nThe attached full-body front view is the sole identity reference. ${tarif}`,
      image_size: "landscape_16_9",
      image_urls: [on],
    },
  };
}

// İki karakterden başlayarak, büyük kadronun yaklaşık yarısını aynı anda işle.
export async function karakterPartileri<T, R>(karakterler: T[], uret: (karakter: T, i: number) => Promise<R>): Promise<R[]> {
  const adet = Math.max(2, Math.ceil(karakterler.length / 2));
  const sonuclar: R[] = [];
  for (let i = 0; i < karakterler.length; i += adet) {
    const parti = await Promise.allSettled(karakterler.slice(i, i + adet).map((ch, j) => uret(ch, i + j)));
    for (const sonuc of parti) {
      if (sonuc.status === "rejected") throw sonuc.reason;
      sonuclar.push(sonuc.value);
    }
  }
  return sonuclar;
}
