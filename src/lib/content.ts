export const INSTA_URL = "https://www.instagram.com/cai.christlavasa/";

export type Photo = { src: string; caption: string; tag: string; portrait?: boolean };

/** Real event photos from the Centre's Drive folder ("Coimbatore photos", Nov 2026).
 * Captions are editable in Admin → Media. Picks selected from a 139-photo contact sheet. */
export const PHOTOS: Photo[] = [
  { src: "/photos/cinematic/135.jpg", caption: "VidyalAI awareness session — full hall", tag: "Session" },
  { src: "/photos/cinematic/056.jpg", caption: "Addressing the hall from the aisle", tag: "Session" },
  { src: "/photos/cinematic/024.jpg", caption: "Students in session, blue uniforms", tag: "Audience" },
  { src: "/photos/cinematic/042.jpg", caption: "Pink-uniform hall, presenters at front", tag: "Audience" },
  { src: "/photos/cinematic/081.jpg", caption: "On stage — Viswadeepthi session", tag: "Stage" },
  { src: "/photos/cinematic/086.jpg", caption: "Presentation in progress on stage", tag: "Stage" },
  { src: "/photos/cinematic/091.jpg", caption: "Outdoor address to seated students", tag: "Field" },
  { src: "/photos/cinematic/088.jpg", caption: "Veranda assembly during the outreach", tag: "Field" },
  { src: "/photos/cinematic/121.jpg", caption: "Classroom-format session with desks", tag: "Session" },
  { src: "/photos/cinematic/062.jpg", caption: "One-to-one interaction with students", tag: "Field" },
  { src: "/photos/cinematic/025.jpg", caption: "Team group, indoor", tag: "Team" },
  { src: "/photos/cinematic/026.jpg", caption: "Team with teachers, indoor group", tag: "Team" },
  { src: "/photos/cinematic/033.jpg", caption: "Hallway group after the session", tag: "Team" },
  { src: "/photos/cinematic/072.jpg", caption: "Outdoor team photo at the school", tag: "Team" },
  { src: "/photos/cinematic/070.jpg", caption: "At the school entrance", tag: "Field", portrait: true },
  { src: "/photos/cinematic/125.jpg", caption: "Students in costume, front row", tag: "Audience" },
  { src: "/photos/cinematic/035.jpg", caption: "Host school building, daylight", tag: "Venue" },
  { src: "/photos/cinematic/038.jpg", caption: "Hall set up before the session", tag: "Venue" },
  { src: "/photos/cinematic/061.jpg", caption: "Rows of chairs ready for students", tag: "Venue" },
  { src: "/photos/cinematic/096.jpg", caption: "Beside the big screen, session break", tag: "Stage", portrait: true },
];

export const PAST_EVENTS = [
  {
    date: "26–27 Nov 2026",
    title: "VidyalAI awareness sessions — Coimbatore outreach",
    detail:
      "Two days of AI awareness sessions in school halls and classrooms: the team addressed seated student audiences, presented on stage, and ran classroom-format interactions. Full photo set lives in the Showcase below.",
  },
  {
    date: "10 Oct 2025",
    title: "Inauguration of the Centre for Artificial Intelligence",
    detail:
      "CHRIST Pune Lavasa inaugurated the Centre for Artificial Intelligence with the 2025–26 theme 'AI Integration in Education', including the InclusiAI'25 Ideathon finale. Source: christuniversity.in Lavasa events.",
  },
];

export const NEWSLETTERS_SEED = [
  {
    slug: "centre-launch",
    issue: "Issue 01",
    title: "The Centre for Artificial Intelligence is born at Lavasa",
    date: "Oct 2025",
    excerpt:
      "CHRIST Pune Lavasa declared 2025–26 the year of AI Integration in Education and launched its Centre for Artificial Intelligence — student AI chapters in every department, hands-on AI tools for every discipline, AI ethics, and faculty development programmes.",
    body: [
      "On 10 October 2025, CHRIST (Deemed to be University), Pune Lavasa inaugurated the Centre for Artificial Intelligence and declared the academic theme 'AI Integration in Education'.",
      "The Centre's first steps: an AI student chapter in every department so every student gains hands-on experience with AI tools relevant to their studies; interactive sessions on AI ethics so students learn not just how to use AI but when and why; and faculty development programmes and AI bootcamps.",
      "This newsletter will carry the Centre's events, workshops and student work. Follow @cai.christlavasa on Instagram for the fastest updates. (Editor: replace/edit this seed issue in Admin → Root before public launch.)",
    ],
  },
  {
    slug: "coimbatore-outreach",
    issue: "Issue 02",
    title: "On the road: VidyalAI sessions reach Coimbatore classrooms",
    date: "Nov 2026",
    excerpt:
      "The Centre's team took VidyalAI awareness sessions to school halls in Tamil Nadu — stage talks, classroom sessions and long student queues of questions. See the photos in the Showcase.",
    body: [
      "Over 26–27 November 2026 the Centre ran awareness sessions for school students: a full-hall address, a stage presentation at Viswadeepthi, outdoor and classroom-format sessions, and plenty of one-to-one interaction.",
      "The Showcase section of this site carries the real photos from those two days.",
    ],
  },
];

export type NewsItem = { title: string; link: string; source: string; date: string };

const FEEDS: { name: string; url: string }[] = [
  { name: "MIT Tech Review — AI", url: "https://www.technologyreview.com/topic/artificial-intelligence/feed/" },
  { name: "TechCrunch — AI", url: "https://techcrunch.com/category/artificial-intelligence/feed/" },
  { name: "The Verge — AI", url: "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml" },
];

function decode(s: string) {
  return s
    .replace(/<!\[CDATA\[|\]\]>/g, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/<[^>]+>/g, "").trim();
}

export async function fetchAiNews(limit = 9): Promise<NewsItem[]> {
  const all: NewsItem[] = [];
  let availableFeeds = 0;
  await Promise.all(
    FEEDS.map(async (f) => {
      try {
        const res = await fetch(f.url, {
          headers: { "user-agent": "CAI-Lavasa-site/1.0" },
          cache: "no-store",
          signal: AbortSignal.timeout(8000),
        });
        if (!res.ok) return;
        availableFeeds += 1;
        const declared = Number(res.headers.get("content-length") || 0);
        if (declared > 2_000_000) return;
        const xml = (await res.text()).slice(0, 2_000_000);
        const items = xml.split(/<item>/).slice(1, 6);
        for (const it of items) {
          const title = decode(it.match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? "");
          const link = decode(it.match(/<link>([\s\S]*?)<\/link>/)?.[1] ?? it.match(/<link\s+href="([^"]+)"/)?.[1] ?? "");
          const pub = it.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] ?? "";
          let okLink = false;
          try { const u = new URL(link); okLink = u.protocol === "https:"; } catch { okLink = false; }
          if (title && okLink)
            all.push({ title, link, source: f.name, date: pub ? new Date(pub).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "" });
        }
      } catch { /* feed down: section shows fallback note */ }
    })
  );
  if (availableFeeds === 0) throw new Error("No AI news feeds are reachable.");
  const seen = new Set<string>();
  return all
    .filter((n) => (seen.has(n.link) ? false : (seen.add(n.link), true)))
    .slice(0, limit);
}
