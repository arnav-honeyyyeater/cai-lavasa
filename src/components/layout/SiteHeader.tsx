"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { List, X, ArrowUpRight } from "@phosphor-icons/react";
import { NAV_ITEMS, SITE_INFO } from "@/content/site";
import { useIntroPhase } from "@/lib/intro-phase";

interface SiteHeaderProps {
  defaultTheme?: "night" | "day";
  transparentOnTop?: boolean;
  syncWithIntro?: boolean;
}

export function SiteHeader({
  defaultTheme = "night",
  transparentOnTop = false,
  syncWithIntro = false,
}: SiteHeaderProps) {
  const [theme, setTheme] = useState<"night" | "day">(defaultTheme);
  const [atTop, setAtTop] = useState(transparentOnTop);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const introPhase = useIntroPhase();
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-theme]"));
    if (sections.length === 0) return;

    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length > 0) {
          const next = visible[0].target.getAttribute("data-theme");
          if (next === "night" || next === "day") {
            setTheme(next);
          }
        }
      },
      { rootMargin: "-10% 0px -75% 0px", threshold: [0, 0.15, 0.5] }
    );

    sections.forEach((s) => io.observe(s));

    let heroIo: IntersectionObserver | null = null;
    if (transparentOnTop) {
      const first = sections[0];
      if (first) {
        heroIo = new IntersectionObserver(
          ([entry]) => {
            setAtTop(entry.isIntersecting && entry.intersectionRatio > 0.65);
          },
          { threshold: [0.65] }
        );
        heroIo.observe(first);
      }
    }

    const onScrollTop = () => {
      setTheme("night");
      setAtTop(transparentOnTop);
    };
    window.addEventListener("cai-scroll-top", onScrollTop);

    return () => {
      window.removeEventListener("cai-scroll-top", onScrollTop);
      io.disconnect();
      heroIo?.disconnect();
    };
  }, [transparentOnTop]);

  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  const isDay = theme === "day";
  const hiddenDuringSky = syncWithIntro && introPhase === "sky";

  const barSurface = atTop
    ? "bg-transparent border-b border-transparent text-ink-light"
    : isDay
      ? "bg-day-50/95 border-b border-ink-dark/12 text-ink-dark backdrop-blur-md"
      : "bg-night-950/92 border-b border-ink-light/12 text-ink-light backdrop-blur-md";

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 h-16 ${barSurface} ${
          hiddenDuringSky
            ? "pointer-events-none -translate-y-3 opacity-0 transition-none"
            : "translate-y-0 opacity-100 transition-all duration-700"
        }`}
      >
        <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between px-4 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-500"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={isDay && !atTop ? "/brand/cai-emblem-light.svg" : "/brand/cai-emblem.svg"}
              alt="Centre for Artificial Intelligence emblem"
              className="h-7 w-7 object-contain"
            />
            <span className="text-sm font-bold tracking-[0.06em] uppercase whitespace-nowrap">
              {SITE_INFO.shortName}
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`whitespace-nowrap text-xs font-semibold tracking-[0.08em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-500 ${
                  isDay && !atTop
                    ? "text-ink-dark/80 hover:text-cobalt-500"
                    : "text-ink-light/85 hover:text-gold-400"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/register"
              data-tone={isDay && !atTop ? "day" : "night"}
              data-variant="primary"
              className="btn-eclipse inline-flex h-9 items-center gap-1.5 rounded-[2px] px-4 text-xs font-semibold tracking-[0.08em] uppercase whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-500"
            >
              <span className="be-sweep" aria-hidden="true" />
              <span className="be-label relative z-10 inline-flex items-center gap-1.5">
                Join CAI
                <ArrowUpRight size={13} weight="bold" />
              </span>
            </Link>
          </nav>

          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border lg:hidden ${
              isDay && !atTop
                ? "border-ink-dark/20 text-ink-dark hover:border-ink-dark"
                : "border-ink-light/20 text-ink-light hover:border-gold-400"
            }`}
          >
            <List size={20} weight="bold" />
          </button>
        </div>
      </header>

      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fixed inset-0 z-50 flex flex-col bg-night-950 px-6 py-5 text-ink-light lg:hidden"
        >
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs tracking-[0.08em] text-gold-400 uppercase">
              {SITE_INFO.shortName}
            </span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => {
                setDrawerOpen(false);
                menuBtnRef.current?.focus();
              }}
              aria-label="Close navigation menu"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border border-ink-light/20 text-ink-light hover:border-gold-400"
            >
              <X size={20} weight="bold" />
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="my-auto flex flex-col gap-5">
            <Link
              href="/"
              onClick={() => setDrawerOpen(false)}
              className="text-3xl font-bold tracking-tight text-ink-light hover:text-gold-400"
            >
              Home
            </Link>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setDrawerOpen(false)}
                className="text-3xl font-bold tracking-tight text-ink-light hover:text-gold-400"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/register"
              onClick={() => setDrawerOpen(false)}
              className="mt-2 inline-flex w-fit items-center gap-2 rounded-[2px] bg-gold-500 px-5 py-3 text-sm font-semibold tracking-[0.08em] text-night-950 uppercase hover:bg-gold-400"
            >
              Join CAI Lavasa
              <ArrowUpRight size={15} weight="bold" />
            </Link>
          </nav>

          <p className="font-mono text-xs text-ink-light-muted">
            {SITE_INFO.university}
          </p>
        </div>
      )}
    </>
  );
}
