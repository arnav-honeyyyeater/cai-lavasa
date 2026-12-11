"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { INSTA_URL } from "@/lib/content";
import { CaiMark } from "./disc";
import { HEADER_NAV, NAV, OFFICIAL_CENTRE } from "./nav";

function subscribeToYear(onStoreChange: () => void) {
  const timer = window.setTimeout(onStoreChange, 1000);
  return () => window.clearTimeout(timer);
}

let cachedYear: number | null = null;
function getCurrentYear() {
  if (cachedYear === null) cachedYear = new Date().getFullYear();
  return cachedYear;
}

const STARS: [number, number, number][] = [
  [48, 72, 1.1], [110, 140, 0.6], [70, 210, 0.8], [180, 64, 0.5],
  [36, 780, 0.9], [96, 700, 0.6], [150, 820, 0.7], [220, 760, 0.5],
  [1280, 80, 1], [1360, 150, 0.6], [1220, 48, 0.7], [1388, 240, 0.5],
  [1260, 800, 0.8], [1344, 720, 0.6], [1400, 840, 0.9], [1188, 760, 0.5],
  [90, 420, 0.45], [1368, 480, 0.45],
];

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M3 6.5h18M3 12h18M3 17.5h18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const year = useSyncExternalStore(subscribeToYear, getCurrentYear, () => 2026);
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(path);
  const closeRef = useRef<HTMLButtonElement>(null);

  if (path !== lastPath) {
    setLastPath(path);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open]);

  return (
    <>
      <a href="#content" className="skip-link">Skip to content</a>
      <header className="site-header">
        <div className="site-header-inner">
          <Link href="/" className="brand" aria-label="CAI Lavasa, home">
            <CaiMark className="brand-mark" />
            <span className="brand-type">
              <span>CAI</span>
              <span>Lavasa</span>
            </span>
          </Link>
          <nav className="header-nav" aria-label="Primary">
            {HEADER_NAV.map((item) => (
              <Link key={item.href} href={item.href} aria-current={path === item.href ? "page" : undefined}>{item.label}</Link>
            ))}
          </nav>
          <div className="header-tools">
            <Link href="/admin" className="admin-link">Admin</Link>
            <button type="button" className="menu-btn" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(true)}>
              <span className="sr-only">Open menu</span>
              <MenuIcon />
            </button>
          </div>
        </div>
      </header>

      {open && (
        <div className="menu-panel" id="site-menu" role="dialog" aria-modal="true" aria-label="Site menu">
          <button ref={closeRef} type="button" className="menu-close" onClick={() => setOpen(false)}>Close</button>
          <nav aria-label="Primary">
            <Link href="/">Home</Link>
            {NAV.map((item) => (
              <Link key={item.href} href={item.href} aria-current={path === item.href ? "page" : undefined}>{item.label}</Link>
            ))}
            <Link href="/gallery" aria-current={path === "/gallery" ? "page" : undefined}>Gallery</Link>
            <a href={INSTA_URL} target="_blank" rel="noreferrer">Instagram</a>
          </nav>
        </div>
      )}

      <main id="content">{children}</main>

      <footer className="site-footer">
        <div className="footer-grid">
          <div>
            <p className="footer-word">CAI</p>
            <p className="footer-name">Centre for Artificial Intelligence</p>
            <p>CHRIST (Deemed to be University)<br />Pune Lavasa Campus</p>
            <p>Block 4, First Floor, Innovation Centre</p>
          </div>
          <nav aria-label="Footer">
            {NAV.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}
            <Link href="/gallery">Gallery</Link>
            <Link href="/#newsletter">Newsletter</Link>
            <Link href="/privacy">Privacy</Link>
            <a href={OFFICIAL_CENTRE} target="_blank" rel="noreferrer">Official centre page</a>
            <a href={INSTA_URL} target="_blank" rel="noreferrer">@cai.christlavasa</a>
          </nav>
          <div className="footer-seal">
            <Image src="/brand/christ-university.png" alt="CHRIST (Deemed to be University) — Excellence and Service" width={1794} height={608} />
          </div>
        </div>
        <p className="footer-legal">© {year} Centre for Artificial Intelligence, CHRIST (Deemed to be University), Pune Lavasa. Excellence and Service.</p>
      </footer>
    </>
  );
}

export function HeroStars() {
  return (
    <div className="hero-stars" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        {STARS.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} fill="#d5e2ff" opacity={r > 0.8 ? 0.55 : 0.32} />
        ))}
      </svg>
    </div>
  );
}
