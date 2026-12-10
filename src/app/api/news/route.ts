import { fetchAiNews } from "@/lib/content";

export async function GET() {
  try {
    const news = await fetchAiNews(9);
    return Response.json(news, { headers: { "cache-control": "s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return Response.json({ error: "AI news feeds are unavailable." }, { status: 502, headers: { "cache-control": "no-store" } });
  }
}
