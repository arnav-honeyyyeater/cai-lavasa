"use client";

import Image from "next/image";
import Script from "next/script";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { INSTA_URL, PAST_EVENTS, type Photo } from "@/lib/content";
import { supabaseConfigured } from "@/lib/supabase";
import { useCentre, type CalRow } from "./provider";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

type TurnstileOptions = {
  sitekey: string;
  theme: "dark";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
};
declare global {
  interface Window { turnstile?: { render: (container: HTMLElement, options: TurnstileOptions) => string; reset: (widgetId: string) => void } }
}

function subscribeToSubscriberStorage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  return () => window.removeEventListener("storage", onStoreChange);
}

function getSavedSubscriber() {
  try {
    return window.localStorage.getItem("cai-sub") || "";
  } catch {
    return "";
  }
}

export function PageIntro({ eyebrow, title, lede }: { eyebrow: string; title: string; lede: string }) {
  return (
    <header className="page-intro">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p className="lede">{lede}</p>
    </header>
  );
}

export function EventList({ rows, filterable = false }: { rows: CalRow[]; filterable?: boolean }) {
  const [filter, setFilter] = useState("All");
  const categories = ["All", ...Array.from(new Set(rows.map((r) => r.category)))];
  const visible = filter === "All" ? rows : rows.filter((r) => r.category === filter);
  return (
    <div>
      {filterable && (
        <div className="filters" role="group" aria-label="Filter programmes">
          {categories.map((cat) => (
            <button key={cat} type="button" aria-pressed={filter === cat} onClick={() => setFilter(cat)}>{cat}</button>
          ))}
        </div>
      )}
      <ul className="event-list">
        {visible.map((row) => (
          <li key={row.title}>
            <div>
              <h3>{row.title}</h3>
              {row.desc && <p>{row.desc}</p>}
            </div>
            <p className="event-meta">{row.category}</p>
            <p className="event-meta">{row.where}</p>
            {row.dateLabel ? <p className="event-date">{row.dateLabel}</p> : <p className="tba">To be announced</p>}
          </li>
        ))}
        {visible.length === 0 && <li className="event-empty">Nothing in this category yet. Confirmed dates will appear here.</li>}
      </ul>
    </div>
  );
}

export function RecordedEvents() {
  return (
    <section className="block">
      <h2>On record</h2>
      <ul className="record-list">
        {PAST_EVENTS.map((event) => (
          <li key={event.title}>
            <p className="event-date">{event.date}</p>
            <h3>{event.title}</h3>
            <p>{event.detail}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function GalleryGrid({ photos, limit }: { photos: Photo[]; limit?: number }) {
  const [active, setActive] = useState<Photo | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const frames = typeof limit === "number" ? photos.slice(0, limit) : photos;

  useEffect(() => {
    if (!active) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); setActive(null); return; }
      if (e.key !== "Tab") return;
      const nodes = dialogRef.current?.querySelectorAll<HTMLElement>("button, a[href]");
      if (!nodes?.length) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      triggerRef.current?.focus();
    };
  }, [active]);

  return (
    <>
      <ul className="gallery-grid">
        {frames.map((photo) => (
          <li key={photo.src}>
            <button
              type="button"
              onClick={(e) => { triggerRef.current = e.currentTarget; setActive(photo); }}
              aria-label={`Enlarge photo: ${photo.caption}`}
            >
              {photo.src.startsWith("/") ? (
                <Image src={photo.src} alt={photo.caption} width={1200} height={900} loading="lazy" sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 33vw" />
              ) : (
                // Remote gallery URLs are staff-managed Supabase/external links; keep a
                // standard img here so an unconfigured host cannot break the public route.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo.src} alt={photo.caption} width={1200} height={900} loading="lazy" />
              )}
            </button>
            <p><span>{photo.tag}</span> {photo.caption}</p>
          </li>
        ))}
      </ul>
      {active && (
        <div className="lightbox" ref={dialogRef} role="dialog" aria-modal="true" aria-label={active.caption} onClick={() => setActive(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            {active.src.startsWith("/") ? (
              <Image src={active.src} alt={active.caption} width={1600} height={1200} sizes="92vw" priority={false} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={active.src} alt={active.caption} />
            )}
            <figcaption>
              <span><span className="eyebrow">{active.tag}</span><strong>{active.caption}</strong></span>
              <button ref={closeRef} type="button" onClick={() => setActive(null)}>Close</button>
            </figcaption>
          </figure>
        </div>
      )}
    </>
  );
}

export function Newsletter() {
  const { issues } = useCentre();
  const [openIssue, setOpenIssue] = useState<string | null>(null);
  const savedSubscriber = useSyncExternalStore(subscribeToSubscriberStorage, getSavedSubscriber, () => "");
  const [email, setEmail] = useState("");
  const [justSubscribed, setJustSubscribed] = useState(false);
  const [subscribeError, setSubscribeError] = useState("");
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const captchaRef = useRef<HTMLDivElement>(null);
  const captchaWidgetId = useRef<string | null>(null);
  const subscribed = justSubscribed || Boolean(savedSubscriber);
  const displayEmail = email || savedSubscriber;

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubscribeError("");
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
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email: normalizedEmail, token: captchaToken }),
        });
        const result = await response.json();
        if (!response.ok) {
          setSubscribeError(result.error || "We could not add that address right now. Please try again shortly.");
          return;
        }
      } else {
        const list = JSON.parse(localStorage.getItem("cai-subs") || "[]") as { email: string; at: string }[];
        if (!list.some((item) => item.email.toLowerCase() === normalizedEmail)) {
          list.push({ email: normalizedEmail, at: new Date().toISOString() });
          localStorage.setItem("cai-subs", JSON.stringify(list));
        }
      }
      try { localStorage.setItem("cai-sub", normalizedEmail); } catch { /* optional */ }
      setEmail(normalizedEmail);
      setJustSubscribed(true);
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

  return (
    <section className="newsletter" id="newsletter">
      <p className="eyebrow">Newsletter</p>
      <h2>The CAI dispatch</h2>
      <p className="lede">Centre events, workshops and student work, by email. No filler issues.</p>
      <ul className="issue-list">
        {issues.map((issue) => {
          const open = openIssue === issue.slug;
          return (
            <li key={issue.slug}>
              <div>
                <p className="event-meta">{issue.issue} · {issue.date}</p>
                <h3>{issue.title}</h3>
              </div>
              <button type="button" aria-expanded={open} onClick={() => setOpenIssue(open ? null : issue.slug)}>
                {open ? "Show less" : "Read"}
              </button>
              {open ? issue.body.map((para) => <p key={para.slice(0, 24)} className="issue-body">{para}</p>) : issue.excerpt && <p className="issue-body">{issue.excerpt}</p>}
            </li>
          );
        })}
      </ul>
      <h3>Get new issues by email</h3>
      {subscribed ? (
        <p className="form-ok" role="status">You’re on the list. The next issue goes to {displayEmail || "your inbox"} first.</p>
      ) : (
        <form onSubmit={subscribe} aria-busy={isSubscribing}>
          <label htmlFor="sub-email" className="sr-only">Email address</label>
          <input id="sub-email" type="email" required maxLength={254} value={email} autoComplete="email" disabled={isSubscribing} placeholder="you@christuniversity.in" onChange={(e) => setEmail(e.target.value)} />
          {supabaseConfigured && (
            TURNSTILE_SITE_KEY ? (
              <>
                <p id="captcha-help">Complete the human check to subscribe.</p>
                <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" strategy="afterInteractive"
                  onReady={() => {
                    const container = captchaRef.current;
                    if (!container || !window.turnstile || captchaWidgetId.current) return;
                    captchaWidgetId.current = window.turnstile.render(container, {
                      sitekey: TURNSTILE_SITE_KEY,
                      theme: "dark",
                      callback: (token) => { setCaptchaToken(token); setSubscribeError(""); },
                      "expired-callback": () => setCaptchaToken(""),
                      "error-callback": () => { setCaptchaToken(""); setSubscribeError("Human verification failed to load. Please try again."); },
                    });
                  }}
                  onError={() => setSubscribeError("Human verification failed to load. Please try again.")}
                />
                <div ref={captchaRef} aria-describedby="captcha-help" />
              </>
            ) : <p role="status">Online sign-up is paused until spam protection is configured.</p>
          )}
          <button type="submit" disabled={isSubscribing || (supabaseConfigured && (!TURNSTILE_SITE_KEY || !captchaToken))}>
            {isSubscribing ? "Adding…" : "Subscribe"}
          </button>
        </form>
      )}
      {subscribeError && <p role="alert" className="form-error">{subscribeError}</p>}
      <p className="fine">{supabaseConfigured ? "Your address is saved to the Centre’s subscriber list." : "On this preview, an address is kept in this browser only until the live list is connected."}</p>
    </section>
  );
}

export function NewsList() {
  const { news, newsError, retryNews } = useCentre();
  return (
    <section className="block" id="news">
      <p className="eyebrow">From the field</p>
      <h2>AI, today</h2>
      <p className="lede">Headlines from MIT Technology Review, TechCrunch and The Verge. Each link opens the original story.</p>
      {news === null ? <p>Loading today’s headlines…</p> : news.length ? (
        <ol className="news-list">
          {news.map((item, i) => (
            <li key={item.link}>
              <a href={item.link} target="_blank" rel="noreferrer">
                <span>{String(i + 1).padStart(2, "0")}</span>
                <span>{item.title}</span>
                <span>{item.source}{item.date ? ` · ${item.date}` : ""}</span>
              </a>
            </li>
          ))}
        </ol>
      ) : newsError ? (
        <p role="alert">News feeds are unreachable right now. <button type="button" onClick={retryNews}>Try again</button> or follow <a href={INSTA_URL} target="_blank" rel="noreferrer">@cai.christlavasa</a>.</p>
      ) : <p>No headlines are available right now.</p>}
    </section>
  );
}
