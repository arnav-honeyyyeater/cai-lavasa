"use client";
import { useEffect, useRef, useState } from "react";
import Script from "next/script";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { PHOTOS, NEWSLETTERS_SEED, INSTA_URL, type NewsItem, type Photo } from "@/lib/content";
import { supabase, supabaseConfigured } from "@/lib/supabase";

type TurnstileOptions = {
  sitekey: string;
  theme: "dark";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};
declare global { interface Window { turnstile?: { render: (container: HTMLElement, options: TurnstileOptions) => string; reset: (widgetId: string) => void } } }
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

gsap.registerPlugin(ScrollTrigger);

const GOLD = "#b69143";

export function CaiMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 150" className={className} aria-hidden="true">
      <path d="M96 22 A54 54 0 0 0 96 130 Z" fill="#2e6fb7" />
      <path d="M158 26 L208 130 L108 130 Z" fill={GOLD} />
      <rect x="222" y="26" width="24" height="24" fill={GOLD} />
      <rect x="222" y="62" width="24" height="68" fill={GOLD} />
    </svg>
  );
}

function DiscMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 165" className={className} aria-hidden="true">
      <g transform="translate(69,48) scale(0.42)">
        <path d="M96 22 A54 54 0 0 0 96 130 Z" fill="#2e6fb7" />
        <path d="M158 26 L208 130 L108 130 Z" fill={GOLD} />
        <rect x="222" y="26" width="24" height="24" fill={GOLD} />
        <rect x="222" y="62" width="24" height="68" fill={GOLD} />
      </g>
    </svg>
  );
}

const BRACKET_WORDS = ["EDUCATION", "RESEARCH", "INNOVATION", "RESPONSIBLE AI"];

const PILLARS: { title: string; body: string; meta: string; img: Photo }[] = [
  {
    title: "Interdisciplinary Innovation",
    body: "Encouraging interdisciplinary innovation through advanced research, industry collaboration, and socially relevant AI solutions.",
    meta: "Advanced research · Industry collaboration · Socially relevant AI",
    img: PHOTOS[0],
  },
  {
    title: "Future-Ready AI Competencies",
    body: "Equipping students and professionals with future-ready AI competencies through experiential learning and practical exposure.",
    meta: "Experiential learning · Practical exposure",
    img: PHOTOS[4],
  },
  {
    title: "Transformative Collaborations",
    body: "Building meaningful collaborations with academia, industry, and global institutions to drive transformative AI initiatives.",
    meta: "Academia · Industry · Global institutions",
    img: PHOTOS[10],
  },
];

type CalRow = { title: string; desc: string; category: string; dateLabel: string; where: string };

const TBA_ROWS: CalRow[] = [
  { title: "InclusiAI — annual ideathon finale", desc: "Innovative, inclusive AI solutions, showcased by Christites.", category: "Flagship", dateLabel: "", where: "Lavasa campus" },
  { title: "AI student chapter onboarding", desc: "Hands-on AI tools for every department and discipline.", category: "Student chapters", dateLabel: "", where: "Every department" },
  { title: "Faculty development programme", desc: "AI-enabled teaching, learning and research for educators.", category: "FDP", dateLabel: "", where: "Lavasa campus" },
  { title: "VidyalAI school outreach", desc: "AI awareness sessions for school students.", category: "Outreach", dateLabel: "", where: "Partner schools" },
];

export default function Experience() {
  const root = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reelRef = useRef<HTMLDivElement>(null);
  const menuCloseRef = useRef<HTMLButtonElement>(null);
  const [lightbox, setLightbox] = useState<Photo | null>(null);
  const [openIssue, setOpenIssue] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [extraEvents, setExtraEvents] = useState<{ title: string; date: string; detail: string }[]>([]);
  const [extraPhotos, setExtraPhotos] = useState<Photo[]>([]);
  const [extraIssues, setExtraIssues] = useState<typeof NEWSLETTERS_SEED>([]);
  const [extraSocial, setExtraSocial] = useState<{ url: string; caption: string; postedAt: string; imageUrl: string }[]>([]);
  const [news, setNews] = useState<NewsItem[] | null>(null);
  const [newsError, setNewsError] = useState(false);
  const [newsRetry, setNewsRetry] = useState(0);
  const [contentError, setContentError] = useState("");
  const [subscribeError, setSubscribeError] = useState("");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const captchaRef = useRef<HTMLDivElement>(null);
  const captchaWidgetId = useRef<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bracketIdx, setBracketIdx] = useState(0);
  const [bracketFlip, setBracketFlip] = useState(false);
  const [calFilter, setCalFilter] = useState("All");
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const lightboxDialogRef = useRef<HTMLDivElement>(null);
  const lightboxTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!lightbox) return;
    const pageMain = root.current?.querySelector("main");
    const opener = lightboxTriggerRef.current;
    pageMain?.setAttribute("inert", "");
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); setLightbox(null); return; }
      if (e.key !== "Tab") return;
      const focusable = lightboxDialogRef.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])");
      if (!focusable?.length) { e.preventDefault(); lightboxDialogRef.current?.focus(); return; }
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      pageMain?.removeAttribute("inert");
      if (opener?.isConnected) opener.focus();
    };
  }, [lightbox]);

  useEffect(() => {
    let alive = true;
    fetch("/api/news")
      .then((response) => { if (!response.ok) throw new Error("news feed failed"); return response.json(); })
      .then((data) => { if (alive) { setNews(Array.isArray(data) ? data : []); setNewsError(false); } })
      .catch(() => { if (alive) { setNews([]); setNewsError(true); } });
    return () => { alive = false; };
  }, [newsRetry]);

  useEffect(() => {
    let alive = true;
    const loadLocal = () => {
      try {
        const rawEvents = localStorage.getItem("cai-events");
        if (rawEvents) setExtraEvents(JSON.parse(rawEvents));
        const rawPhotos = localStorage.getItem("cai-gallery");
        if (rawPhotos) setExtraPhotos(JSON.parse(rawPhotos));
        const rawIssues = localStorage.getItem("cai-newsletters");
        if (rawIssues) setExtraIssues(JSON.parse(rawIssues));
        const rawPosts = localStorage.getItem("cai-social");
        if (rawPosts) setExtraSocial(JSON.parse(rawPosts));
        const savedEmail = localStorage.getItem("cai-sub") || "";
        if (savedEmail) { setEmail(savedEmail); setSubscribed(true); }
      } catch { /* private mode or stale demo data */ }
    };
    const loadCloud = async () => {
      const client = supabase;
      if (!supabaseConfigured || !client) { loadLocal(); return; }
      const [eventRes, galleryRes, issueRes, socialRes] = await Promise.all([
        client.from("events").select("id,title,starts_at,description").eq("published", true).order("starts_at", { ascending: true }),
        client.from("gallery_items").select("id,image_url,caption,event_title").eq("published", true).order("sort", { ascending: true }),
        client.from("newsletters").select("id,slug,issue_label,title,excerpt,body,published_at").eq("published", true).order("published_at", { ascending: false }).limit(20),
        client.from("social_posts").select("id,url,caption,image_url,posted_at").eq("published", true).order("posted_at", { ascending: false }).limit(8),
      ]);
      if (!alive) return;
      const failures = [eventRes.error, galleryRes.error, issueRes.error, socialRes.error].filter(Boolean);
      if (failures.length) setContentError("Some live updates are temporarily unavailable. Please check back later.");
      setExtraEvents((eventRes.data || []).map((event) => ({ title: event.title, date: event.starts_at || "", detail: event.description || "" })));
      setExtraPhotos((galleryRes.data || []).map((photo) => ({ src: photo.image_url, caption: photo.caption || "", tag: photo.event_title || "Event" })));
      setExtraIssues((issueRes.data || []).map((issue) => ({ slug: issue.slug, issue: issue.issue_label || "Newsletter", title: issue.title, date: issue.published_at ? new Date(issue.published_at).toLocaleDateString("en", { month: "short", year: "numeric", timeZone: "UTC" }) : "", excerpt: issue.excerpt || "", body: (issue.body || "").split(/\n+/).filter(Boolean) })));
      setExtraSocial((socialRes.data || []).map((post) => ({ url: post.url, caption: post.caption || "", postedAt: post.posted_at || "", imageUrl: post.image_url || "" })));
      try {
        const savedEmail = localStorage.getItem("cai-sub") || "";
        if (savedEmail) { setEmail(savedEmail); setSubscribed(true); }
      } catch { /* private mode */ }
    };
    void loadCloud().catch(() => { if (alive) setContentError("Some live updates are temporarily unavailable. Please check back later."); });
    return () => { alive = false; };
  }, []);

  // Header bracket rotator
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let flipTimer: number | undefined;
    const iv = window.setInterval(() => {
      setBracketFlip(true);
      flipTimer = window.setTimeout(() => {
        setBracketIdx((i) => (i + 1) % BRACKET_WORDS.length);
        setBracketFlip(false);
      }, 320);
    }, 2600);
    return () => { window.clearInterval(iv); if (flipTimer) window.clearTimeout(flipTimer); };
  }, []);

  // Menu overlay: focus, scroll lock, Esc
  useEffect(() => {
    if (!menuOpen) return;
    menuCloseRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen]);

  // Starfield canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    type Star = { x: number; y: number; r: number; p: number };
    let stars: Star[] = [];
    let raf = 0;
    const draw = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const s of stars) {
        const a = reduce ? 0.7 : 0.45 + 0.4 * Math.sin(t / 900 + s.p);
        ctx.globalAlpha = Math.max(0.08, a);
        ctx.fillStyle = "#dce6ff";
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    const size = () => {
      canvas.width = canvas.clientWidth;
      canvas.height = canvas.clientHeight;
      const n = Math.min(220, Math.floor(canvas.width / 7));
      stars = Array.from({ length: n }, () => ({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: Math.random() * 1.4 + 0.3, p: Math.random() * Math.PI * 2 }));
      draw(0);
    };
    size();
    window.addEventListener("resize", size);
    if (!reduce) {
      const loop = (t: number) => { draw(t); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
    }
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }, []);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lenis: Lenis | null = null;
    if (!reduce) {
      lenis = new Lenis({ lerp: 0.09 });
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add((t) => lenis?.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }
    if (!reduce) {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        gsap.fromTo(el, { y: 48, autoAlpha: 0 }, {
          y: 0, autoAlpha: 1, duration: 0.9, ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });
      gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
        gsap.fromTo(el, { yPercent: -8 }, {
          yPercent: 8, ease: "none",
          scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
      gsap.fromTo(".hero-line", { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: 0.12, ease: "power4.out", delay: 0.1 });
      gsap.fromTo(".hero-disc", { scale: 0.85, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1.2, ease: "power3.out", delay: 0.35 });
    }
    ScrollTrigger.refresh();
    // Safety fallback: never leave content stuck at GSAP's hidden start states
    // (throttled rAF/background tabs can stall tweens mid-flight).
    const safety = window.setTimeout(() => {
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
        if (el.getBoundingClientRect().top < window.innerHeight * 0.95) {
          gsap.killTweensOf(el);
          gsap.set(el, { autoAlpha: 1, y: 0, clearProps: "transform,opacity,visibility" });
        }
      });
      gsap.killTweensOf(".hero-line");
      gsap.set(".hero-line", { yPercent: 0, clearProps: "transform" });
      gsap.killTweensOf(".hero-disc");
      gsap.set(".hero-disc", { autoAlpha: 1, scale: 1, clearProps: "transform,opacity,visibility" });
    }, 2800);
    return () => { window.clearTimeout(safety); lenis?.destroy(); gsap.ticker.remove(() => lenis?.raf(0)); };
  }, []);

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault(); setSubscribeError("");
    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalizedEmail)) return;
    if (supabaseConfigured && (!TURNSTILE_SITE_KEY || !captchaToken)) {
      setSubscribeError("Complete the human check before subscribing.");
      return;
    }
    setIsSubscribing(true);
    try {
      if (supabaseConfigured) {
        const response = await fetch("/api/newsletter", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: normalizedEmail, token: captchaToken }),
        });
        const result = await response.json();
        if (!response.ok) { setSubscribeError(result.error || "We could not add that address right now. Please try again shortly."); return; }
      } else {
        const list = JSON.parse(localStorage.getItem("cai-subs") || "[]") as { email: string; at: string }[];
        if (!list.some((item) => item.email.toLowerCase() === normalizedEmail)) {
          list.push({ email: normalizedEmail, at: new Date().toISOString() });
          localStorage.setItem("cai-subs", JSON.stringify(list));
        }
      }
      try { localStorage.setItem("cai-sub", normalizedEmail); } catch { /* local confirmation is optional after a successful signup */ }
      setEmail(normalizedEmail); setSubscribed(true);
    } catch {
      setSubscribeError("We could not add that address right now. Please try again shortly.");
    } finally {
      if (supabaseConfigured) {
        setCaptchaToken("");
        if (captchaWidgetId.current && window.turnstile) window.turnstile.reset(captchaWidgetId.current);
      }
      setIsSubscribing(false);
    }
  };

  const calendarRows: CalRow[] = extraEvents.length
    ? extraEvents.map((ev) => ({ title: ev.title, desc: ev.detail, category: "Centre event", dateLabel: ev.date ? ev.date.slice(0, 10) : "", where: "—" }))
    : TBA_ROWS;
  const calCategories = ["All", ...Array.from(new Set(calendarRows.map((r) => r.category)))];
  const visibleRows = calFilter === "All" ? calendarRows : calendarRows.filter((r) => r.category === calFilter);

  const scrollReel = (dir: 1 | -1) => {
    const reel = reelRef.current;
    if (!reel) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    reel.scrollBy({ left: dir * Math.min(560, reel.clientWidth * 0.8), behavior: reduce ? "auto" : "smooth" });
  };

  const menuLinks: [string, string][] = [
    ["The Centre", "#centre"],
    ["Showcase", "#showcase"],
    ["Event calendar", "#events"],
    ["Newsletter", "#newsletter"],
    ["AI news", "#ainews"],
  ];

  return (
    <div ref={root} className="bg-[#00001c] text-[#f5f2ea]">
      <a href="#centre" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-[120] focus:rounded-full focus:bg-[#b69143] focus:px-5 focus:py-2.5 focus:font-bold focus:text-[#00001c]">Skip to content</a>

      {/* HEADER */}
      <header className="fixed inset-x-0 top-0 z-50" style={{ backgroundImage: "linear-gradient(to bottom, rgba(0,0,28,.94), rgba(0,0,28,.55) 70%, rgba(0,0,28,0))" }}>
        <div className="mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-3" aria-label="Centre for Artificial Intelligence, Lavasa — home">
            <CaiMark className="h-auto w-14 shrink-0" />
            <span className="font-raj hidden font-bold leading-snug tracking-[0.14em] min-[480px]:block">
              CENTRE <em className="font-medium normal-case italic">for</em>
              <br />ARTIFICIAL INTELLIGENCE
            </span>
          </a>
          <nav aria-label="Primary" className="font-raj hidden items-center gap-7 text-[13px] font-bold tracking-[0.16em] lg:flex">
            {menuLinks.map(([label, href]) => (
              <a key={href} href={href} className="py-2 text-[#c9d4ec] transition-colors hover:text-[#d9b45b]">{label}</a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <a href="/admin" className="font-raj hidden min-h-11 items-center rounded-full border border-white/25 px-4 text-xs font-bold tracking-[0.18em] transition-colors hover:border-[#d9b45b] hover:text-[#d9b45b] sm:inline-flex">ADMIN</a>
            <button type="button" onClick={() => setMenuOpen(true)} aria-haspopup="dialog" className="font-raj flex min-h-11 items-center gap-2.5 px-2 text-[13px] font-bold tracking-[0.25em] transition-colors hover:text-[#d9b45b] lg:hidden">
              MENU
              <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" /></svg>
            </button>
          </div>
        </div>
      </header>

      {/* MENU OVERLAY */}
      {menuOpen && (
        <div className="fixed inset-0 z-[80] flex flex-col justify-center px-6 sm:px-12 lg:px-20" style={{ backgroundColor: "rgba(0,0,28,.97)" }} role="dialog" aria-modal="true" aria-label="Site menu">
          <button ref={menuCloseRef} type="button" onClick={() => setMenuOpen(false)} className="font-raj absolute right-6 top-6 min-h-11 rounded-full border border-white/25 px-5 text-xs font-bold tracking-[0.2em] transition-colors hover:border-[#d9b45b] hover:text-[#d9b45b]" aria-label="Close menu">CLOSE ✕</button>
          <nav aria-label="Primary" className="flex flex-col gap-1">
            {menuLinks.map(([label, href]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)} className="font-display w-fit text-[clamp(44px,9vw,96px)] font-bold uppercase leading-[1.05] transition-all duration-300 hover:tracking-[0.03em] hover:text-[#d9b45b]">{label}</a>
            ))}
            <a href={INSTA_URL} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)} className="font-display w-fit text-[clamp(44px,9vw,96px)] font-bold uppercase leading-[1.05] transition-all duration-300 hover:tracking-[0.03em] hover:text-[#d9b45b]">Instagram</a>
            <a href="/admin" onClick={() => setMenuOpen(false)} className="font-display w-fit text-[clamp(44px,9vw,96px)] font-bold uppercase leading-[1.05] transition-all duration-300 hover:tracking-[0.03em] hover:text-[#d9b45b]">Admin login</a>
          </nav>
          <p className="font-raj mt-10 text-xs tracking-[0.2em] text-[#c9d4ec]">CHRIST (DEEMED TO BE UNIVERSITY) · PUNE LAVASA CAMPUS</p>
        </div>
      )}

      <main>
        {/* HERO */}
        <section id="top" className="relative overflow-hidden" aria-label="Centre for Artificial Intelligence introduction">
          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" style={{ WebkitMaskImage: "radial-gradient(ellipse at center, transparent 30%, black 82%)", maskImage: "radial-gradient(ellipse at center, transparent 30%, black 82%)" }} />
          <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 pb-16 pt-32 sm:px-6 lg:min-h-svh lg:grid-cols-[1.05fr_0.95fr] lg:px-8 lg:pb-24 lg:pt-36">
            <div>
              <p className="font-raj text-xs font-bold tracking-[0.32em] text-[#d9b45b]" data-reveal>CHRIST (DEEMED TO BE UNIVERSITY) · PUNE LAVASA</p>
              <h1 className="font-display mt-4 font-bold uppercase leading-[0.95] text-[clamp(44px,7vw,92px)]">
                <span className="block overflow-hidden"><span className="hero-line block">Centre <em className="text-[0.62em] font-medium lowercase italic text-[#d9b45b]">for</em></span></span>
                <span className="block overflow-hidden"><span className="hero-line block">Artificial Intelligence</span></span>
              </h1>
              <p className="mt-5 max-w-[52ch] text-lg leading-relaxed text-[#c9d4ec]" data-reveal>
                Transforming University Education through the responsible use of AI — Excellence and Service.
              </p>
              <div className="mt-8 flex flex-wrap gap-3" data-reveal>
                <a href="#centre" className="font-raj inline-flex min-h-12 items-center rounded-full bg-[#b69143] px-7 text-sm font-bold uppercase tracking-[0.14em] text-[#00001c] transition-colors hover:bg-[#d9b45b]">Explore the Centre</a>
                <a href="#events" className="font-raj inline-flex min-h-12 items-center rounded-full border border-white/40 px-7 text-sm font-bold uppercase tracking-[0.14em] transition-colors hover:border-[#d9b45b] hover:text-[#d9b45b]">Upcoming events</a>
              </div>
              <p className="font-raj mt-8 text-sm font-bold tracking-[0.3em] text-[#d9b45b]" aria-live="polite" data-reveal>
                [ <span className={`inline-block transition duration-300 ${bracketFlip ? "translate-y-1 opacity-0" : "translate-y-0 opacity-100"}`}>{BRACKET_WORDS[bracketIdx]}</span> ]
              </p>
              <p className="font-raj mt-10 hidden text-[11px] tracking-[0.35em] text-[#c9d4ec] lg:block" aria-hidden="true">SCROLL <span className="animate-scrollcue inline-block">↓</span></p>
            </div>
            <div className="hero-disc relative mx-auto grid aspect-square w-[min(460px,84vw)] place-items-center" aria-hidden="true">
              <span className="pointer-events-none absolute inset-[-16%] rounded-full" style={{ background: "radial-gradient(circle, rgba(182,145,67,.16), rgba(11,47,95,.28) 55%, transparent 72%)" }} />
              <span className="rotate-ring-anim pointer-events-none absolute inset-[-9%] hidden sm:block">
                <svg viewBox="0 0 300 300" className="h-full w-full">
                  <defs><path id="disc-text-circle" d="M150,150 m-108,0 a108,108 0 1,1 216,0 a108,108 0 1,1 -216,0" fill="none" /></defs>
                  <text className="fill-[#e8e4d8]" style={{ fontFamily: "var(--font-raj)", fontWeight: 700, fontSize: 13.5, letterSpacing: 2.5 }}>
                    <textPath href="#disc-text-circle" textLength={678} lengthAdjust="spacingAndGlyphs">CENTRE FOR ARTIFICIAL INTELLIGENCE • CHRIST UNIVERSITY • LAVASA •</textPath>
                  </text>
                </svg>
              </span>
              <span className="eclipse-spin-anim pointer-events-none absolute inset-[-3%]">
                <svg viewBox="0 0 300 300" className="h-full w-full">
                  <circle cx="150" cy="150" r="143" fill="none" stroke="#b69143" strokeOpacity="0.55" strokeWidth="2" strokeDasharray="3 10" />
                  <circle cx="150" cy="150" r="129" fill="none" stroke="#ffffff" strokeOpacity="0.16" strokeWidth="1" />
                </svg>
              </span>
              <span className="sat-spin pointer-events-none absolute inset-[-3%]"><span className="absolute left-1/2 top-[4%] h-3 w-3 -translate-x-1/2 rounded-full bg-[#d9b45b]" /></span>
              <div className="eclipse-breathe-anim grid aspect-square w-[76%] place-items-center rounded-full" style={{ background: "radial-gradient(circle at 38% 32%, #1c3568, #00001c 74%)", boxShadow: "0 30px 90px rgba(0,0,0,0.6), inset 0 0 60px rgba(11,47,95,.35)" }}>
                <DiscMark className="w-[84%]" />
              </div>
            </div>
          </div>
        </section>

        {/* MARQUEE */}
        <div className="overflow-hidden border-y border-white/10 bg-white/[0.02] py-3.5" aria-hidden="true">
          <div className="animate-marquee font-raj flex w-max whitespace-nowrap text-[13px] font-bold uppercase tracking-[0.28em] text-[#c9d4ec]">
            {[0, 1].map((k) => (
              <span key={k} className="pr-2">
                {["Excellence and Service", "Responsible AI", "Research", "Innovation", "Education"].map((t) => (
                  <span key={t} className="mx-5">{t} <b className="text-[#b69143]">✳</b></span>
                ))}
              </span>
            ))}
          </div>
        </div>

        {/* CENTRE PILLARS */}
        <section id="centre" className="mx-auto w-full max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <h2 className="font-display text-5xl font-bold uppercase leading-[0.95] md:text-7xl" data-reveal>Three strategic<br />objectives.</h2>
          <p className="mt-4 max-w-[62ch] text-[#c9d4ec] md:text-lg" data-reveal>
            The Centre for Artificial Intelligence operates with three strategic objectives, creating a strong foundation for innovation, collaboration, research, and transformative learning.
          </p>
          {PILLARS.map((p, i) => (
            <article key={p.title} className="mt-16 grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]" data-reveal>
              <figure className={`overflow-hidden rounded-2xl ${i % 2 === 1 ? "lg:order-2" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.img.src} alt={p.img.caption} loading="lazy" data-parallax className="aspect-[4/3] w-full scale-[1.12] object-cover" />
              </figure>
              <div className={i % 2 === 1 ? "lg:order-1" : ""}>
                <h3 className="font-display text-4xl font-bold uppercase md:text-6xl">{p.title}</h3>
                <p className="mt-3 max-w-[48ch] text-[#c9d4ec]">{p.body}</p>
                <p className="font-raj mt-5 text-xs font-bold uppercase tracking-[0.13em] text-[#d9b45b]">{p.meta}</p>
              </div>
            </article>
          ))}
          <p className="mt-16 rounded-2xl border border-[#b69143]/45 p-6 text-lg md:text-xl" data-reveal>
            <strong className="text-[#d9b45b]">Block 4, First Floor, Innovation Centre</strong> — a hub designed for cutting-edge exploration and development. Excellence and Service.
          </p>
        </section>

        {/* SHOWCASE */}
        <section id="showcase" className="mx-auto w-full max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-5xl font-bold uppercase leading-[0.95] md:text-7xl" data-reveal>From our events.</h2>
            <div className="flex gap-2.5" data-reveal>
              <button type="button" onClick={() => scrollReel(-1)} aria-label="Scroll photos back" className="grid h-[52px] w-[52px] place-items-center rounded-full border border-white/35 text-xl transition-colors hover:border-[#d9b45b] hover:text-[#d9b45b]">←</button>
              <button type="button" onClick={() => scrollReel(1)} aria-label="Scroll photos forward" className="grid h-[52px] w-[52px] place-items-center rounded-full border border-white/35 text-xl transition-colors hover:border-[#d9b45b] hover:text-[#d9b45b]">→</button>
            </div>
          </div>
          <p className="mt-4 max-w-[62ch] text-[#c9d4ec] md:text-lg" data-reveal>
            Real photographs from the Centre’s outreach sessions — VidyalAI awareness days in Tamil Nadu, 26–27 Nov 2026. Tap any frame to enlarge.
          </p>
          <div ref={reelRef} tabIndex={0} aria-label="Event photo showcase, horizontally scrollable" className="mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-reveal>
            {[...PHOTOS, ...extraPhotos].map((p) => (
              <figure key={p.src} className="w-[min(520px,82vw)] shrink-0 snap-start">
                <button type="button" onClick={(e) => { lightboxTriggerRef.current = e.currentTarget; setLightbox(p); }} className="group block w-full overflow-hidden rounded-2xl text-left focus-visible:outline-2 focus-visible:outline-[#d9b45b]" aria-label={`Enlarge photo: ${p.caption}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt={p.caption} loading="lazy" className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                </button>
                <figcaption className="font-raj mt-2.5 text-xs font-bold uppercase tracking-[0.2em] text-[#d9b45b]">{p.tag} — {p.caption}</figcaption>
              </figure>
            ))}
            <div className="grid w-[min(380px,80vw)] shrink-0 snap-start place-items-center px-2">
              <div>
                <p className="font-display text-4xl font-bold uppercase leading-tight">Your event<br />could be<br /><span className="text-[#d9b45b]">next.</span></p>
                <a href={INSTA_URL} target="_blank" rel="noreferrer" className="font-raj mt-5 inline-flex min-h-12 items-center rounded-full bg-[#b69143] px-6 text-sm font-bold uppercase tracking-[0.14em] text-[#00001c] transition-colors hover:bg-[#d9b45b]">Follow the journey</a>
              </div>
            </div>
          </div>
        </section>

        {/* EVENT CALENDAR */}
        <section id="events" className="mx-auto w-full max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <h2 className="font-display text-5xl font-bold uppercase leading-[0.95] md:text-7xl" data-reveal>Event calendar.</h2>
          <p className="mt-4 max-w-[62ch] text-[#c9d4ec] md:text-lg" data-reveal>
            Talks, chapters, ideathons and outreach — everything the Centre runs, in one readable list. Dates appear here only after the Centre confirms them.
          </p>
          {contentError && <p role="status" className="mt-4 max-w-prose text-sm text-amber-100/80" aria-live="polite">{contentError}</p>}
          <div className="mt-8 flex flex-wrap items-center gap-2" data-reveal role="group" aria-label="Filter events by category">
            <span className="font-raj mr-1 text-[11px] font-bold uppercase tracking-[0.2em] text-[#c9d4ec]">Filter</span>
            {calCategories.map((cat) => (
              <button key={cat} type="button" onClick={() => setCalFilter(cat)} aria-pressed={calFilter === cat}
                className={`font-raj min-h-11 rounded-full px-4 text-[11px] font-bold uppercase tracking-[0.16em] transition-colors ${calFilter === cat ? "bg-[#f5f2ea] text-[#00001c]" : "border border-white/30 text-[#c9d4ec] hover:border-[#d9b45b] hover:text-[#d9b45b]"}`}>
                {cat}
              </button>
            ))}
          </div>
          <div className="mt-6 overflow-hidden rounded-2xl border border-white/15" data-reveal>
            <table className="w-full border-collapse text-[15px]">
              <thead className="hidden md:table-header-group">
                <tr>
                  {["Event", "Category", "Date", "Where"].map((h) => (
                    <th key={h} scope="col" className="font-raj bg-white/5 px-5 py-4 text-left text-xs font-bold uppercase tracking-[0.2em] text-[#d9b45b]">{h}</th>
                  ))}
                  <th scope="col" className="bg-white/5 px-5 py-4"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr key={row.title} className="block border-t border-white/10 transition-colors first:border-t-0 hover:bg-white/[0.03] md:table-row">
                    <td className="block px-5 py-4 align-top text-[#c9d4ec] md:table-cell">
                      <span className="font-raj mb-1 block text-[11px] font-bold uppercase tracking-[0.2em] text-[#d9b45b] md:hidden">Event</span>
                      <strong className="block text-base text-[#f5f2ea]">{row.title}</strong>
                      {row.desc && <span className="mt-0.5 block text-[13px]">{row.desc}</span>}
                    </td>
                    <td className="block px-5 py-4 align-top text-[#c9d4ec] md:table-cell">
                      <span className="font-raj mb-1 block text-[11px] font-bold uppercase tracking-[0.2em] text-[#d9b45b] md:hidden">Category</span>
                      {row.category}
                    </td>
                    <td className="block px-5 py-4 align-top text-[#c9d4ec] md:table-cell">
                      <span className="font-raj mb-1 block text-[11px] font-bold uppercase tracking-[0.2em] text-[#d9b45b] md:hidden">Date</span>
                      {row.dateLabel ? (
                        <span className="font-raj font-bold tracking-[0.08em]">{row.dateLabel.toUpperCase()}</span>
                      ) : (
                        <span className="font-raj inline-block rounded-full border border-[#b69143]/60 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#d9b45b]">To be announced</span>
                      )}
                    </td>
                    <td className="block px-5 py-4 align-top text-[#c9d4ec] md:table-cell">
                      <span className="font-raj mb-1 block text-[11px] font-bold uppercase tracking-[0.2em] text-[#d9b45b] md:hidden">Where</span>
                      {row.where}
                    </td>
                    <td className="block px-5 py-4 align-top md:table-cell">
                      <a href={INSTA_URL} target="_blank" rel="noreferrer" className="whitespace-nowrap font-semibold text-[#d9b45b] underline-offset-4 hover:underline">Follow updates ↗</a>
                    </td>
                  </tr>
                ))}
                {visibleRows.length === 0 && (
                  <tr className="border-t border-white/10 md:table-row">
                    <td colSpan={5} className="px-5 py-6 text-[#c9d4ec]">Nothing in this category yet — confirmed dates will appear here.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm text-[#c9d4ec]" data-reveal>Nothing here carries a guessed date. Announcements land on Instagram first, then appear in this calendar.</p>
        </section>

        {/* NEWSLETTER */}
        <section id="newsletter" className="px-4 py-24 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl rounded-[28px] bg-[#05052b] px-5 py-14 sm:px-10 lg:px-14">
            <h2 className="font-display text-5xl font-bold uppercase leading-[0.95] md:text-7xl" data-reveal>Turn inspiration<br />into action.</h2>
            <p className="mt-4 max-w-[62ch] text-[#c9d4ec] md:text-lg" data-reveal>The CAI dispatch — Centre events, workshops and student work, by email. No noise, only issues.</p>
            <ul className="mt-10" data-reveal>
              {[...extraIssues, ...NEWSLETTERS_SEED].map((n) => {
                const open = openIssue === n.slug;
                return (
                  <li key={n.slug} className="border-t border-white/20 last:border-b">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 py-4">
                      <span className="font-raj whitespace-nowrap text-xs font-bold uppercase tracking-[0.18em] text-[#d9b45b]">{n.issue.toUpperCase()} · {n.date.toUpperCase()}</span>
                      <strong className="min-w-[220px] flex-1 text-lg">{n.title}</strong>
                      <button type="button" onClick={() => setOpenIssue(open ? null : n.slug)} aria-expanded={open} className="font-semibold underline underline-offset-4 transition-colors hover:text-[#d9b45b]">{open ? "Show less" : "Read →"}</button>
                    </div>
                    {!open && n.excerpt && <p className="max-w-[65ch] pb-4 text-sm text-[#c9d4ec]">{n.excerpt}</p>}
                    {open && (
                      <div className="max-w-[65ch] space-y-3 pb-5 text-[#c9d4ec]">
                        {n.body.map((para, i) => <p key={i}>{para}</p>)}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="mt-10" data-reveal>
              <h3 className="font-display text-2xl font-bold uppercase">Get new issues by email</h3>
              {subscribed ? (
                <p className="mt-3 font-semibold text-[#8ee6a0]">You’re on the list. Next issue lands in your inbox first{email ? ` (${email})` : ""}.</p>
              ) : (
                <form onSubmit={subscribe} className="mt-4 flex max-w-[780px] flex-wrap gap-3" aria-busy={isSubscribing}>
                  <label htmlFor="sub-email" className="sr-only">Email address</label>
                  <input id="sub-email" type="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@christuniversity.in" autoComplete="email" disabled={isSubscribing}
                    className="min-h-[52px] min-w-[260px] flex-1 rounded-full border border-white/30 bg-white/10 px-5 py-3.5 text-base text-[#f5f2ea] placeholder:text-[#8b96b5] focus:border-[#d9b45b] focus-visible:outline-none disabled:opacity-60" />
                  {supabaseConfigured && (
                    <div className="sm:basis-full">
                      {TURNSTILE_SITE_KEY ? <>
                        <p id="captcha-help" className="mb-2 text-xs text-[#c9d4ec]">Complete the human check to subscribe.</p>
                        <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive"
                          onReady={() => {
                            const container = captchaRef.current;
                            if (!container || !window.turnstile || captchaWidgetId.current) return;
                            captchaWidgetId.current = window.turnstile.render(container, {
                              sitekey: TURNSTILE_SITE_KEY, theme: "dark",
                              callback: (token) => { setCaptchaToken(token); setSubscribeError(""); },
                              "expired-callback": () => setCaptchaToken(""),
                              "error-callback": () => { setCaptchaToken(""); setSubscribeError("Human verification failed to load. Please try again."); },
                            });
                          }}
                          onError={() => setSubscribeError("Human verification failed to load. Please try again.")} />
                        <div ref={captchaRef} aria-describedby="captcha-help" />
                      </> : <p role="status" className="text-sm text-amber-100/80">Online sign-up is paused until spam protection is configured.</p>}
                    </div>
                  )}
                  <button type="submit" disabled={isSubscribing || (supabaseConfigured && (!TURNSTILE_SITE_KEY || !captchaToken))}
                    className="font-raj min-h-[52px] rounded-full bg-[#b69143] px-8 text-sm font-bold uppercase tracking-[0.14em] text-[#00001c] transition-colors hover:bg-[#d9b45b] disabled:cursor-wait disabled:opacity-60">{isSubscribing ? "Adding…" : "Subscribe"}</button>
                </form>
              )}
              {subscribeError && <p role="alert" className="mt-3 text-sm text-red-200">{subscribeError}</p>}
              <p className="mt-3 text-sm text-[#c9d4ec]">{supabaseConfigured ? "Your address is saved to the Centre’s subscriber list. No spam, only Centre issues." : "Demo mode stores your address in this browser only. No spam, only Centre issues."}</p>
            </div>
          </div>
        </section>

        {/* DAILY AI NEWS */}
        <section id="ainews" className="mx-auto w-full max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
          <h2 className="font-display text-5xl font-bold uppercase leading-[0.95] md:text-7xl" data-reveal>AI, today.</h2>
          <p className="mt-4 max-w-[62ch] text-[#c9d4ec] md:text-lg" data-reveal>Live headlines pulled from MIT Technology Review, TechCrunch and The Verge (AI desks). Tap a headline for the source story.</p>
          {news === null ? (
            <p className="mt-8 text-[#c9d4ec]" aria-live="polite">Loading today’s headlines…</p>
          ) : news.length ? (
            <ol className="mt-10 divide-y divide-white/15 border-y border-white/15" data-reveal>
              {news.map((n, i) => (
                <li key={n.link}>
                  <a href={n.link} target="_blank" rel="noreferrer" className="group grid gap-1 py-4 sm:grid-cols-[3rem_1fr_auto] sm:items-baseline">
                    <span className="font-display text-[#c9d4ec]/60 group-hover:text-[#d9b45b]">{String(i + 1).padStart(2, "0")}</span>
                    <span className="font-display text-lg font-medium transition-colors group-hover:text-[#d9b45b] md:text-xl">{n.title}</span>
                    <span className="text-xs text-[#c9d4ec]/70">{n.source} · {n.date}</span>
                  </a>
                </li>
              ))}
            </ol>
          ) : newsError ? (
            <p className="mt-8 rounded-2xl border border-white/15 bg-white/[0.03] p-6 text-[#c9d4ec]" role="alert">
              News feeds are unreachable right now. <button type="button" className="font-semibold text-[#d9b45b] underline underline-offset-4" onClick={() => { setNews(null); setNewsRetry((attempt) => attempt + 1); }}>Try again</button> or see Centre updates on{" "}
              <a className="text-[#d9b45b] underline" href={INSTA_URL} target="_blank" rel="noreferrer">Instagram</a>.
            </p>
          ) : (
            <p className="mt-8 rounded-2xl border border-white/15 bg-white/[0.03] p-6 text-[#c9d4ec]" data-reveal>No headlines are available right now. The feeds refresh hourly.</p>
          )}
        </section>

        {/* SOCIAL */}
        <section id="social" className="border-y border-white/10 bg-white/[0.02]">
          <div className="mx-auto w-full max-w-7xl px-4 py-24 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 className="font-display text-4xl font-bold uppercase md:text-6xl" data-reveal>@cai.christlavasa</h2>
              <a href={INSTA_URL} target="_blank" rel="noreferrer" className="font-raj inline-flex min-h-12 items-center rounded-full bg-[#b69143] px-6 text-sm font-bold uppercase tracking-[0.14em] text-[#00001c] transition-colors hover:bg-[#d9b45b]" data-reveal>Open Instagram ↗</a>
            </div>
            <p className="mt-3 max-w-[62ch] text-[#c9d4ec]" data-reveal>{extraSocial.length ? "Latest posts pinned by the Media team. Open a tile to see the original post." : "Media can pin post links from Admin → Media & Graphics. Until then, these are Centre event-photo highlights; no fake Instagram feed."}</p>
            <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {extraSocial.length ? extraSocial.slice(0, 8).map((post, i) => (
                <a key={`${post.url}-${i}`} href={post.url} target="_blank" rel="noreferrer" className="group relative overflow-hidden rounded-2xl border border-white/15" data-reveal aria-label={`Open Instagram post: ${post.caption || post.postedAt}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={post.imageUrl || PHOTOS[i % PHOTOS.length].src} alt={post.caption || "CAI Lavasa Instagram post"} loading="lazy" className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute inset-0 grid place-items-center bg-black/0 p-4 text-center transition-colors group-hover:bg-black/45">
                    <span className="font-display font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">{post.caption || post.postedAt}<br /><span className="text-[#d9b45b]">View post ↗</span></span>
                  </span>
                </a>
              )) : PHOTOS.slice(0, 8).map((p) => (
                <a key={p.src} href={INSTA_URL} target="_blank" rel="noreferrer" className="group relative overflow-hidden rounded-2xl border border-white/15" data-reveal aria-label={`Open @cai.christlavasa Instagram profile — ${p.caption}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt={p.caption} loading="lazy" className="aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  <span className="absolute inset-0 grid place-items-center bg-black/0 transition-colors group-hover:bg-black/35">
                    <span className="font-display font-bold text-[#d9b45b] opacity-0 transition-opacity group-hover:opacity-100">View profile ↗</span>
                  </span>
                </a>
              ))}
            </div>
            <p className="mt-4 text-xs text-[#c9d4ec]/60">LinkedIn will appear here once the Centre’s page exists.</p>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="overflow-hidden">
        <div className="mx-auto w-full max-w-7xl px-4 pb-10 pt-20 text-center sm:px-6 lg:px-8">
          <p className="footer-giant font-display select-none text-[clamp(110px,24vw,340px)] font-bold leading-[0.85]" aria-hidden="true">CAI</p>
          <nav aria-label="Footer" className="font-raj mt-8 flex flex-wrap justify-center gap-x-7 gap-y-1 text-xs font-bold uppercase tracking-[0.16em]">
            {menuLinks.map(([label, href]) => (
              <a key={href} href={href} className="py-2 text-[#c9d4ec] transition-colors hover:text-[#d9b45b]">{label}</a>
            ))}
            <a href="https://christuniversity.in/center/C/Centre-for-Artificial-Intelligence" target="_blank" rel="noreferrer" className="py-2 text-[#c9d4ec] transition-colors hover:text-[#d9b45b]">Centre page ↗</a>
            <a href={INSTA_URL} target="_blank" rel="noreferrer" className="py-2 text-[#c9d4ec] transition-colors hover:text-[#d9b45b]">Instagram ↗</a>
            <a href="/admin" className="py-2 text-[#c9d4ec] transition-colors hover:text-[#d9b45b]">Admin login</a>
          </nav>
          <p className="mt-4 text-sm text-[#76839e]">
            Centre for Artificial Intelligence · CHRIST (Deemed to be University), Pune Lavasa Campus<br />
            Block 4, First Floor, Innovation Centre · Pune Lavasa Campus · © 2026 CAI Lavasa
          </p>
          <p className="mx-auto mt-2 max-w-[70ch] text-xs text-[#5d6a85]">
            Photos: Centre for AI event archive · VidyalAI outreach, Nov 2026.
          </p>
        </div>
      </footer>

      {/* LIGHTBOX */}
      {lightbox && (
        <div ref={lightboxDialogRef} className="fixed inset-0 z-[90] grid place-items-center bg-black/90 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={lightbox.caption} tabIndex={-1}
          onClick={() => setLightbox(null)}>
          <figure className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={lightbox.src} alt={lightbox.caption} className="max-h-[78vh] w-full rounded-xl object-contain" />
            <figcaption className="mt-4 flex items-center justify-between gap-4">
              <span><span className="block text-[11px] font-bold tracking-widest text-[#d9b45b]">{lightbox.tag.toUpperCase()}</span><span className="font-display text-xl">{lightbox.caption}</span></span>
              <button ref={closeBtnRef} type="button" onClick={() => setLightbox(null)} className="font-raj min-h-12 shrink-0 rounded-full bg-[#b69143] px-6 text-sm font-bold uppercase tracking-[0.12em] text-[#00001c] transition-colors hover:bg-[#d9b45b]">Close (Esc)</button>
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  );
}
