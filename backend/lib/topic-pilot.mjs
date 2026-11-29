import { createHash } from "node:crypto";

export const subjects = [
  ["sports", "Spor", /\b(sport\w*|futbol|basketbol|basketball|football|nba|nfl|f1|ufc|galatasaray|fenerbahce|lig|league|cricket|fifa)\b/],
  ["celebrity", "Magazin ve üreticiler", /\b(magazin|celebrity|influencer|creator drama|paparazzi|gossip|red carpet)\b/],
  ["music", "Müzik ve dans", /\b(music|muzik|song|sarki|sarkici|concert|konser|dance|dans|lipsync|spotify|album|grammy)\b/],
  ["screen", "Dizi, film ve animasyon", /\b(dizi|anime|manga|film|movie|episode|fragman|cinema|netflix|bolum|sinema|disney)\b/],
  ["games", "Oyun", /\b(gaming|video ?games?|videogame|minecraft|roblox|fortnite|steam|pokemon|playstation|gameplay|oyun|xbox)\b/],
  ["technology", "Teknoloji ve yapay zekâ", /\b(teknoloji|yapay zeka|nvidia|jensen huang|apple|iphone|openai|chatgpt|ai|software|android|robot|silicon)\b/],
  ["food", "Yemek ve içecek", /\b(yemek|food|recipe|tarif|cooking|cuisine|chef|kahve|coffee|pizza|mukbang|chocolate|comida)\b/],
  ["animals", "Hayvan ve doğa", /\b(hayvan|animal\w*|insect|cockroach|hamam bocegi|cat|dog|kedi|kopek|nature|wildlife|pets|bird|zoo)\b/],
  ["style", "Moda, güzellik ve bakım", /\b(fashion|moda|makyaj|makeup|skincare|beauty|outfit|haircut|guzellik|cosmetic)\b/],
  ["humor", "Mizah ve internet kültürü", /\b(meme\w*|mizah|funny|komedi|comedy|skec|skit|prank|absurd|parody|brainrot)\b/],
  ["satisfying", "ASMR ve tatmin edici içerik", /\b(asmr|oddlysatisfying|satisfying|slime|soap cutting|hydraulic press)\b/],
  ["science", "Bilim, fizik ve eğitim", /\b(science|bilim|fizik|physics|space|nasa|astronom\w*|education|egitim|simulation|simulasyon|chemistry)\b/],
  ["products", "Ürün, alışveriş ve UGC", /\b(unboxing|haul|product demo|black friday|shopping|alisveris|urun inceleme|gift guide)\b/],
  ["travel", "Seyahat ve mekân", /\b(travel|seyahat|tatil|tourism|turizm|hotel|vacation|road trip|guide to)\b/],
  ["fitness", "Fitness ve yaşam tarzı", /\b(fitness|wellness|pilates|workout|nutrition|exercise|antrenman|gym|yoga)\b/],
  ["business", "İş ve ekonomi", /\b(economy|economic|ekonomi|dolar|bitcoin|crypto|stock|market cap|inflation|borsa|enflasyon)\b/],
  ["current", "Kamu ve gündem", /\b(election|secim|president|hukumet|bakan|deprem|earthquake|parliament|parlamento|kararname)\b/],
  ["unclassified", "İnceleme bekliyor", /$a/],
];

export const formatSubjects = {
  "ai-absurd-surreal": "humor", "ai-hayvan-hikaye": "animals", "ai-karakter-drama": "screen",
  "ai-foto-sablon": "technology", "anlatim-broll": "screen", "diger": "unclassified",
  "donusum-gecis": "style", "egitici-animasyon": "science", "egitici-cekim": "science",
  "ekran-oyun-demo": "games", "fizik-simulasyon": "science", "guzellik-urun-demo": "style",
  "kesim-sayac": "satisfying", "lipsync-trend": "music", "minyatur-dunya": "screen", "skec-pov": "humor",
  "surreal-asmr": "satisfying", "ugc-urun-demo": "products", "yemek-asmr": "food",
};

export const pilotKey = (label) => (label ?? "").toLocaleLowerCase("tr").normalize("NFKD")
  .replace(/\p{M}/gu, "").replaceAll("ı", "i").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const hash = (...parts) => createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 24);
const category = (text) => subjects.find(([, , pattern]) => pattern.test(pilotKey(text)))?.[0] ?? "unclassified";
const cleanTag = (tag) => !/^#(?:fyp.*|fy|foryou.*|viral.*|trend.*|kesfet.*|explore.*|tiktok.*|reels|shorts)$/i.test(tag);
export const socialTags = (caption) => [...new Set((caption?.match(/#[\p{L}\p{M}\p{N}_]+/gu) ?? []).map((tag) => tag.toLowerCase()).filter(cleanTag))];

export function pilotGraph(inputs) {
  const rows = new Map();
  const make = (kind, key, fields) => {
    const id = kind + ":" + key;
    if (!rows.has(id)) rows.set(id, { version: 1, kind, id, ...fields });
    return rows.get(id);
  };
  const edge = (from, relation, to, observationId = null) => make("relation", hash(from, relation, to, observationId),
    { from, relation, to, observationId });
  const topicFor = (label) => make("topic", hash(pilotKey(label)), { label });
  for (const input of inputs) {
    const { source, sourceId, audience, observedAt = null, postedAt = null, metric, reference, capture } = input;
    const observation = make("observation", hash(source, sourceId, audience, observedAt), {
      source, sourceId, audience, observedAt, postedAt, metric, reference, capture,
      ...(input.creator && { creator: input.creator }), ...(input.categoryId && { categoryHint: input.categoryId }),
      ...(input.formatStyle && { formatStyle: input.formatStyle }), ...(input.sourceQuery && { sourceQuery: input.sourceQuery }),
      ...(input.counterReference && { counterReference: input.counterReference }),
    });
    const linkedTopics = [
      ...(input.topic && pilotKey(input.topic) ? [[topicFor(input.topic), input.topicRelation ?? "observed_topic"]] : []),
      ...(input.keywordTopics ?? []).map((label) => [topicFor(label), "hashtag_topic_candidate"]),
    ];
    const tags = [...new Set(input.keywords ?? [])].filter((tag) => cleanTag(tag) && pilotKey(tag));
    const keywordIds = tags.map((label) => make("keyword", hash(pilotKey(label)), { label, keywordType: "hashtag" }).id);
    const format = input.format && pilotKey(input.format) && input.format !== "diger" ? make("format", hash(pilotKey(input.format)),
      { label: input.format, ...(input.formatKind && { formatKind: input.formatKind }) }) : null;
    const style = input.formatStyle && pilotKey(input.formatStyle) ? make("format-style", hash(pilotKey(input.formatStyle)),
      { label: input.formatStyle, status: "review-candidate" }) : null;
    const categoryId = input.categoryId ?? category([input.topic, input.categoryEvidence, ...tags].filter(Boolean).join(" "));
    const cat = make("category", categoryId, { label: subjects.find(([id]) => id === categoryId)?.[1] ?? categoryId });
    edge(observation.id, input.categoryId ? "sampled_in_category" : "category_candidate", cat.id);
    for (const [topic, relation] of linkedTopics) {
      edge(observation.id, relation, topic.id);
      edge(topic.id, "category_candidate", cat.id, observation.id);
    }
    if (input.sourceQuery && pilotKey(input.sourceQuery)) {
      const keyword = make("keyword", hash("query", pilotKey(input.sourceQuery)), { label: input.sourceQuery, keywordType: "query" });
      edge(observation.id, "retrieved_with_keyword", keyword.id);
    }
    for (const id of keywordIds) {
      edge(observation.id, "contains_keyword", id);
      for (const [topic] of linkedTopics) edge(topic.id, "co_occurs_with_keyword", id, observation.id);
    }
    if (format) {
      edge(observation.id, "classified_format", format.id);
      edge(format.id, "category_candidate", cat.id, observation.id);
      for (const [topic] of linkedTopics) edge(topic.id, "co_occurs_with_format", format.id, observation.id);
      for (const id of keywordIds) edge(format.id, "co_occurs_with_keyword", id, observation.id);
    }
    if (style) {
      edge(observation.id, "classified_style", style.id);
      if (format) edge(format.id, "observed_style", style.id, observation.id);
    }
  }
  return [...rows.values()];
}
