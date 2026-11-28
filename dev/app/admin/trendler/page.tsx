import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import Link from "next/link";
import styles from "../admin.module.css";

export const dynamic = "force-dynamic";

type Health = { status: "ok" | "empty" | "error"; count?: number; message?: string; checkedAt: string; lastSuccessAt: string | null };
type Weekday = { weekday: number; hits: number; weeks: number; frequency: number };
type Reference = { id: string; url: string; creator?: string };
type Track = { id: string; title: string; artist: string; url: string; rank?: number; rankGain?: number | null; newToChart?: boolean; videos?: Reference[] };
type Video = Reference & { caption: string; region: string; views?: number | null; duration?: number | null; format: string | null; tags: string[] };
type Topic = {
  id: string; title: string; url: string; startedAt: string; traffic: string; category: string;
  aliases: string[]; observedWeeks: number; recurring: Weekday | null; weekdays: Weekday[];
  calendar: { name: string; date: string; url: string } | null;
  news: { title: string; url: string; publisher: string }[];
};
type Trends = {
  market: string;
  timeZone: string;
  health: Record<string, Health>;
  topic: { items: Topic[]; observedWeeks: number; observedDays: number };
  template: {
    songs: Track[]; chart: Track[]; chartUpdatedAt: string | null; chartPreviousAt: string | null; sounds: Track[];
    videoSource: string; videos: Video[]; formats: { label: string; creators: number; videos: Reference[] }[];
  };
};

const sourceLabels = {
  google: "Google Trending Now",
  "tiktok-songs": "TikTok yükselen sesler",
  "tiktok-videos": "TikTok popüler videolar",
  "tiktok-feed": "ScrapeCreators / TikTok akışı",
  apple: "Apple Music ülke listesi",
};
const days = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

async function readTrends(market: string): Promise<Trends | null> {
  const file = resolve(process.cwd(), process.env.TRENDS_DATA_DIR || "veri/trends", market + ".json");
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

function TrackList({ items }: { items: Track[] }) {
  return <ul className={styles.trendList}>{items.map((item) => <li key={item.id}>
    <a className={styles.trendTitle} href={item.url}>{item.title}</a>
    <p className={styles.trendMeta}>{[
      item.artist, item.rank && "Liste #" + item.rank,
      item.rankGain && Number(item.rankGain) > 0 ? "+" + item.rankGain + " sıra" : item.newToChart ? "Listeye yeni giriş" : null,
    ].filter(Boolean).join(" / ")}</p>
    {item.videos && item.videos.length > 0 && <References videos={item.videos.slice(0, 4)} />}
  </li>)}</ul>;
}

function References({ videos }: { videos: Reference[] }) {
  return <ul className={styles.trendRefs}>{videos.map((video) =>
    <li key={video.id}><a href={video.url}>{video.creator ? "@" + video.creator + " videosu" : "TikTok video " + video.id}</a></li>
  )}</ul>;
}

export default async function TrendsPage({ searchParams }: { searchParams: Promise<{ market?: string; view?: string }> }) {
  const params = await searchParams;
  const requested = typeof params.market === "string" ? params.market : process.env.TRENDS_MARKET || "TR";
  const market = /^[A-Z]{2}$/i.test(requested) ? requested.toUpperCase() : "TR";
  const view = params.view === "template" ? "template" : "topic";
  const data = await readTrends(market);
  const time = (value: string) => new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "medium", timeStyle: "short", timeZone: data?.timeZone ?? "Europe/Istanbul",
  }).format(new Date(value));
  const number = new Intl.NumberFormat("tr-TR");
  const topic = data?.topic;
  const template = data?.template;

  return <main className={styles.diagram + " " + styles.trends}>
    <Link className={styles.back} href="/admin" aria-label="Üretim paneline dön">‹</Link>
    <h1>Trendler</h1>
    <nav className={styles.trendTabs} aria-label="Trend türü">
      <Link href={"/admin/trendler?market=" + market} aria-current={view === "topic" ? "page" : undefined}>Topic</Link>
      <Link href={"/admin/trendler?view=template&market=" + market} aria-current={view === "template" ? "page" : undefined}>Template</Link>
    </nav>
    <p className={styles.trendMeta}>{market}{data && " / " + data.timeZone}</p>
    {!data && <p>Bu pazar için henüz tarama kaydı yok.</p>}
    {view === "topic" && topic && <>
      <p>{topic.items.length} konu / {topic.observedWeeks} gözlem haftası / {topic.observedDays} gün</p>
      {!topic.items.length && <p>Topic sonucu yok.</p>}
      {topic.items.length > 0 && topic.observedWeeks < 3 && <p className={styles.trendMeta}>Tekrar için aynı hafta gününde en az 3 farklı hafta gerekir.</p>}
      <ul className={styles.trendList}>{topic.items.slice(0, 60).map((item) => <li key={item.id}>
        <a className={styles.trendTitle} href={item.url}>{item.title}</a>
        <p className={styles.trendMeta}>{[item.category, time(item.startedAt), item.traffic && item.traffic + " arama"].filter(Boolean).join(" / ")}</p>
        {item.recurring && <p className={styles.trendMeta}>
          {days[item.recurring.weekday]} / {item.recurring.hits}/{item.recurring.weeks} örneklenen haftada görüldü
        </p>}
        {item.calendar && <p><a href={item.calendar.url}>{item.calendar.name} / <time dateTime={item.calendar.date}>{item.calendar.date}</time></a></p>}
        <details>
          <summary>Konu ayrıntısı</summary>
          <ul className={styles.trendRefs}>
            {item.weekdays.map((entry) => <li key={entry.weekday}>
              {days[entry.weekday]} / {entry.hits}/{entry.weeks} örneklenen hafta
            </li>)}
            {item.aliases.length > 0 && <li>Başlık varyantları / {item.aliases.join(", ")}</li>}
            {item.news.map((news) => <li key={news.url}><a href={news.url}>{news.publisher ? news.publisher + " / " : ""}{news.title}</a></li>)}
          </ul>
        </details>
      </li>)}</ul>
    </>}
    {view === "template" && template && <>
      {template.songs.length > 0 && <section>
        <h2>TikTok yükselen sesler</h2>
        <TrackList items={template.songs} />
      </section>}
      {template.chart.length > 0 && <section>
        <h2>Apple Music / en çok dinlenenler</h2>
        <p className={styles.trendMeta}>{template.chartUpdatedAt && time(template.chartUpdatedAt)}{template.chartPreviousAt
          ? " / önceki listeyle kıyaslandı" : " / sıra değişimi için ikinci liste bekleniyor"}</p>
        <TrackList items={template.chart.slice(0, 5)} />
        {template.chart.length > 5 && <details className={styles.sourceHealth}>
          <summary>Diğer şarkılar ({template.chart.length - 5})</summary>
          <TrackList items={template.chart.slice(5)} />
        </details>}
      </section>}
      {template.formats.length > 0 && <section>
        <h2>Ortak format ve etiket sinyalleri</h2>
        <ul className={styles.trendList}>{template.formats.map((format) => <li key={format.label}>
          <strong>{format.label}</strong> / {format.creators} üretici
          <References videos={format.videos.slice(0, 4)} />
        </li>)}</ul>
      </section>}
      <section>
        <h2>Video ve üretici örnekleri</h2>
        {template.videoSource === "tiktok-feed" && template.videos.length > 0 && <p className={styles.trendMeta}>{market} üzerinden alınan akış / gönderi ülkeleri değişebilir</p>}
        {!template.videos.length && <p>Henüz video örneği yok.</p>}
        <ul className={styles.trendList}>{template.videos.map((video) => <li key={video.id}>
          <a className={styles.trendTitle} href={video.url}>@{video.creator}</a>
          <p className={styles.trendMeta}>{[
            video.region, video.views != null && number.format(video.views) + " izlenme",
            video.duration != null && video.duration + " sn", video.format && "Açıklamadan: " + video.format,
          ].filter(Boolean).join(" / ")}</p>
          {video.caption && <p>{video.caption}</p>}
        </li>)}</ul>
      </section>
      {template.sounds.length > 0 && <section>
        <h2>TikTok video örneklerindeki sesler</h2>
        <TrackList items={template.sounds} />
      </section>}
    </>}
    {data && <details className={styles.sourceHealth}>
      <summary>Kaynak durumu</summary>
      <ul className={styles.trendRefs}>{Object.entries(sourceLabels)
        .filter(([id]) => view === "topic" ? id === "google" : id !== "google")
        .map(([id, label]) => {
          const source = data.health[id];
          return <li key={id}>{label} / {source
            ? [source.status === "error" ? source.message : source.count + " sonuç", time(source.checkedAt),
              source.status === "error" && source.lastSuccessAt && "Son başarılı " + time(source.lastSuccessAt)].filter(Boolean).join(" / ")
            : "Henüz taranmadı"}</li>;
        })}</ul>
    </details>}
  </main>;
}
