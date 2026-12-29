"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { List, MagnifyingGlass, X, ArrowUpRight } from "@phosphor-icons/react";
import { openAskCaiConsole } from "@/components/ask/AskCaiConsole";
import { NAV_ITEMS, SITE_INFO } from "@/content/site";
import { useIntroPhase } from "@/lib/intro-phase";
import { acquireScrollLock } from "@/lib/smooth-scroll";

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
  const pathname = usePathname();
  const menuBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    let rafId: number | null = null;

    const sampleHeader = () => {
      rafId = null;
      const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-theme]"));
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= 48 && rect.bottom > 48) {
          const next = section.getAttribute("data-theme");
          if (next === "night" || next === "day") {
            setTheme(next);
          }
          break;
        }
      }
      setAtTop(transparentOnTop && window.scrollY < 40);
    };

    const scheduleSample = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(sampleHeader);
    };

    const onScrollTop = () => {
      setTheme("night");
      setAtTop(transparentOnTop);
    };

    sampleHeader();
    window.addEventListener("scroll", scheduleSample, { passive: true });
    window.addEventListener("resize", scheduleSample, { passive: true });
    window.addEventListener("cai-scroll-top", onScrollTop);
    window.addEventListener("cai-theme-sync", scheduleSample);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleSample);
      window.removeEventListener("resize", scheduleSample);
      window.removeEventListener("cai-scroll-top", onScrollTop);
      window.removeEventListener("cai-theme-sync", scheduleSample);
    };
  }, [transparentOnTop, pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const releaseLock = acquireScrollLock("site-drawer");
    closeBtnRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrawerOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      releaseLock();
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen]);

  const isDay = theme === "day";
  const hiddenDuringSky = syncWithIntro && introPhase === "sky";

  const isNavActive = (href: string) => {
    if (href === "/projects") return pathname === "/projects" || pathname.startsWith("/projects/");
    if (href === "/events") return pathname === "/events" || pathname.startsWith("/events/");
    if (href === "/tools") return pathname === "/tools" || pathname.startsWith("/tools/");
    if (href === "/#news") return pathname === "/news" || pathname.startsWith("/news/");
    if (href === "/#people") return pathname === "/team" || pathname.startsWith("/team/");
    if (href === "/#newsletter") return pathname.startsWith("/newsletter");
    return false;
  };
  const isRegisterActive = pathname === "/register";
  const isHomeActive = pathname === "/";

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
        <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-6 xl:px-8">
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-500"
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

          <nav aria-label="Primary navigation" className="hidden items-center lg:flex lg:gap-3 xl:gap-5">
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(item.href);
              const toneClass = active
                ? isDay && !atTop
                  ? "text-cobalt-500 underline underline-offset-4"
                  : "text-gold-400"
                : isDay && !atTop
                  ? "text-ink-dark/80 hover:text-cobalt-500"
                  : "text-ink-light/85 hover:text-gold-400";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap text-[11px] font-semibold tracking-[0.05em] uppercase transition-colors xl:text-xs xl:tracking-[0.08em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-500 ${toneClass}`}
                >
                  {item.label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => openAskCaiConsole()}
              aria-label="Open Ask CAI console (Cmd+K)"
              className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 text-[11px] font-semibold tracking-[0.05em] uppercase whitespace-nowrap transition-colors xl:h-9 xl:px-3 xl:text-xs xl:tracking-[0.06em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-500 ${
                isDay && !atTop
                  ? "border-ink-dark/20 bg-day-white/85 text-ink-dark hover:border-cobalt-500 hover:text-cobalt-500"
                  : "border-ink-light/22 bg-night-900/70 text-ink-light hover:border-gold-400 hover:text-gold-400"
              }`}
            >
              <MagnifyingGlass size={13} weight="bold" aria-hidden="true" />
              <span>Ask CAI</span>
              <kbd className="rounded-[2px] border border-current/25 px-1 py-0.5 font-mono text-[10px] leading-none opacity-85">
                Cmd+K
              </kbd>
            </button>
            <Link
              href="/register"
              aria-current={isRegisterActive ? "page" : undefined}
              data-tone={isDay && !atTop ? "day" : "night"}
              data-variant="primary"
              className="btn-eclipse inline-flex h-8 items-center gap-1.5 rounded-[2px] px-3 text-[11px] font-semibold tracking-[0.06em] uppercase whitespace-nowrap xl:h-9 xl:px-4 xl:text-xs xl:tracking-[0.08em] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-500"
            >
              <span className="be-sweep" aria-hidden="true" />
              <span
                className={`be-label relative z-10 inline-flex items-center gap-1.5 ${
                  isRegisterActive ? "underline underline-offset-4" : ""
                }`}
              >
                Join CAI
                <ArrowUpRight size={13} weight="bold" />
              </span>
            </Link>
          </nav>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => openAskCaiConsole()}
              aria-label="Open Ask CAI console (Cmd+K)"
              className={`inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[2px] border px-2.5 text-xs font-semibold tracking-[0.06em] uppercase ${
                isDay && !atTop
                  ? "border-ink-dark/20 text-ink-dark hover:border-ink-dark"
                  : "border-ink-light/20 text-ink-light hover:border-gold-400"
              }`}
            >
              <MagnifyingGlass size={15} weight="bold" aria-hidden="true" />
              <span>Ask CAI</span>
            </button>
            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-[2px] border ${
                isDay && !atTop
                  ? "border-ink-dark/20 text-ink-dark hover:border-ink-dark"
                  : "border-ink-light/20 text-ink-light hover:border-gold-400"
              }`}
            >
              <List size={20} weight="bold" />
            </button>
          </div>
        </div>
      </header>

      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto overscroll-contain bg-night-950 px-6 py-5 text-ink-light lg:hidden"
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
              aria-current={isHomeActive ? "page" : undefined}
              onClick={() => setDrawerOpen(false)}
              className={`text-3xl font-bold tracking-tight ${
                isHomeActive ? "text-gold-400" : "text-ink-light hover:text-gold-400"
              }`}
            >
              Home
            </Link>
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setDrawerOpen(false)}
                  className={`text-3xl font-bold tracking-tight ${
                    active ? "text-gold-400" : "text-ink-light hover:text-gold-400"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  openAskCaiConsole();
                }}
                className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-[2px] border border-gold-400/45 bg-night-900 px-4 py-3 text-sm font-semibold tracking-[0.08em] text-gold-400 uppercase hover:border-gold-400"
              >
                <MagnifyingGlass size={15} weight="bold" />
                Ask CAI (Cmd+K)
              </button>
              <Link
                href="/register"
                aria-current={isRegisterActive ? "page" : undefined}
                onClick={() => setDrawerOpen(false)}
                className={`inline-flex w-fit items-center gap-2 rounded-[2px] px-5 py-3 text-sm font-semibold tracking-[0.08em] text-night-950 uppercase hover:bg-gold-400 ${
                  isRegisterActive ? "bg-gold-400 underline underline-offset-4" : "bg-gold-500"
                }`}
              >
                Join CAI Lavasa
                <ArrowUpRight size={15} weight="bold" />
              </Link>
            </div>
          </nav>

          <p className="font-mono text-xs text-ink-light-muted">
            {SITE_INFO.university}
          </p>
        </div>
      )}
    </>
  );
}
