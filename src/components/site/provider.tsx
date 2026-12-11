"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { NEWSLETTERS_SEED, PHOTOS, type NewsItem, type Photo } from "@/lib/content";
import { supabase, supabaseConfigured } from "@/lib/supabase";

export type CalRow = { title: string; desc: string; category: string; dateLabel: string; where: string };

const TBA_ROWS: CalRow[] = [
  { title: "InclusiAI — next edition", desc: "The Centre’s ideathon for inclusive AI solutions. The next date has not been set.", category: "Flagship", dateLabel: "", where: "Lavasa campus" },
  { title: "AI student chapter onboarding", desc: "Hands-on AI tools across departments. Schedule to be announced.", category: "Student chapters", dateLabel: "", where: "Every department" },
  { title: "Faculty development programme", desc: "AI-enabled teaching, learning and research for educators. Date to be announced.", category: "FDP", dateLabel: "", where: "Lavasa campus" },
];

type Issue = (typeof NEWSLETTERS_SEED)[number];
type Social = { url: string; caption: string; postedAt: string; imageUrl: string };

type CentreState = {
  rows: CalRow[];
  photos: Photo[];
  issues: Issue[];
  social: Social[];
  contentError: string;
  news: NewsItem[] | null;
  newsError: boolean;
  retryNews: () => void;
};

const Ctx = createContext<CentreState | null>(null);

function eventDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime()) || d.getFullYear() < 2024) return "";
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

function dedupePhotos(photos: Photo[]) {
  const seen = new Set<string>();
  return photos.filter((photo) => {
    if (!photo.src || seen.has(photo.src)) return false;
    seen.add(photo.src);
    return true;
  });
}

export function CentreProvider({ children }: { children: React.ReactNode }) {
  const [rows, setRows] = useState<CalRow[]>(TBA_ROWS);
  const [photos, setPhotos] = useState<Photo[]>(PHOTOS);
  const [issues, setIssues] = useState<Issue[]>(NEWSLETTERS_SEED);
  const [social, setSocial] = useState<Social[]>([]);
  const [contentError, setContentError] = useState("");
  const [news, setNews] = useState<NewsItem[] | null>(null);
  const [newsError, setNewsError] = useState(false);
  const [newsRetry, setNewsRetry] = useState(0);

  useEffect(() => {
    let alive = true;
    fetch("/api/news")
      .then((response) => { if (!response.ok) throw new Error("news"); return response.json(); })
      .then((data) => { if (alive) { setNews(Array.isArray(data) ? data : []); setNewsError(false); } })
      .catch(() => { if (alive) { setNews([]); setNewsError(true); } });
    return () => { alive = false; };
  }, [newsRetry]);

  useEffect(() => {
    let alive = true;
    const loadLocal = () => {
      try {
        const rawEvents = localStorage.getItem("cai-events");
        if (rawEvents) {
          const parsed = JSON.parse(rawEvents) as { title: string; date: string; detail: string }[];
          if (parsed.length) {
            setRows(parsed.map((ev) => ({
              title: ev.title,
              desc: ev.detail,
              category: "Centre event",
              dateLabel: eventDate(ev.date),
              where: "CHRIST Lavasa",
            })));
          }
        }
        const rawPhotos = localStorage.getItem("cai-gallery");
        if (rawPhotos) {
          const parsed = JSON.parse(rawPhotos) as Photo[];
          if (parsed.length) setPhotos([...parsed, ...PHOTOS]);
        }
        const rawIssues = localStorage.getItem("cai-newsletters");
        if (rawIssues) {
          const parsed = JSON.parse(rawIssues) as Issue[];
          if (parsed.length) setIssues([...parsed, ...NEWSLETTERS_SEED]);
        }
        const rawPosts = localStorage.getItem("cai-social");
        if (rawPosts) setSocial(JSON.parse(rawPosts));
      } catch { /* private mode */ }
    };

    const loadCloud = async () => {
      const client = supabase;
      if (!supabaseConfigured || !client) { loadLocal(); return; }
      const [eventRes, galleryRes, issueRes, socialRes] = await Promise.all([
        client.from("events").select("id,title,starts_at,venue,description").eq("published", true).order("starts_at", { ascending: true }),
        client.from("gallery_items").select("id,image_url,caption,event_title").eq("published", true).order("sort", { ascending: true }),
        client.from("newsletters").select("id,slug,issue_label,title,excerpt,body,published_at").eq("published", true).order("published_at", { ascending: false }).limit(20),
        client.from("social_posts").select("id,url,caption,image_url,posted_at").eq("published", true).order("posted_at", { ascending: false }).limit(8),
      ]);
      if (!alive) return;
      const failures = [eventRes.error, galleryRes.error, issueRes.error, socialRes.error].filter(Boolean);
      if (failures.length) setContentError("Some live updates are temporarily unavailable. Confirmed programmes are still listed below.");
      const cloudEvents = eventRes.data || [];
      setRows(cloudEvents.length ? cloudEvents.map((event) => ({
        title: event.title,
        desc: event.description || "",
        category: "Centre event",
        dateLabel: eventDate(event.starts_at || ""),
        where: event.venue || "CHRIST Lavasa",
      })) : TBA_ROWS);
      const cloudPhotos = galleryRes.data || [];
      setPhotos(dedupePhotos([
        ...cloudPhotos.map((photo) => ({ src: photo.image_url, caption: photo.caption || "", tag: photo.event_title || "Event" })),
        ...PHOTOS,
      ]));
      const cloudIssues = issueRes.data || [];
      const seenIssues = new Set(cloudIssues.map((issue) => issue.slug));
      setIssues(cloudIssues.length ? [
          ...cloudIssues.map((issue) => ({
            slug: issue.slug,
            issue: issue.issue_label || "Newsletter",
            title: issue.title,
            date: issue.published_at ? new Date(issue.published_at).toLocaleDateString("en", { month: "short", year: "numeric", timeZone: "UTC" }) : "",
            excerpt: issue.excerpt || "",
            body: (issue.body || "").split(/\n+/).filter(Boolean),
          })),
        ...NEWSLETTERS_SEED.filter((issue) => !seenIssues.has(issue.slug)),
      ] : NEWSLETTERS_SEED);
      setSocial((socialRes.data || []).map((post) => ({
        url: post.url, caption: post.caption || "", postedAt: post.posted_at || "", imageUrl: post.image_url || "",
      })));
    };

    void loadCloud().catch(() => { if (alive) setContentError("Some live updates are temporarily unavailable. Confirmed programmes are still listed below."); });
    return () => { alive = false; };
  }, []);

  return (
    <Ctx.Provider value={{ rows, photos, issues, social, contentError, news, newsError, retryNews: () => { setNews(null); setNewsRetry((n) => n + 1); } }}>
      {children}
    </Ctx.Provider>
  );
}

export function useCentre() {
  const value = useContext(Ctx);
  if (!value) throw new Error("useCentre must be used inside CentreProvider");
  return value;
}
