"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Compass,
  MagnifyingGlass,
  PaperPlaneTilt,
  Sparkle,
  WarningCircle,
  X,
} from "@phosphor-icons/react";
import {
  ASK_CAI_STATE_LABELS,
  CaiEmblemChoreography,
  type AskCaiEmblemState,
} from "@/components/ask/CaiEmblemChoreography";
import type { AskCaiMode, AskCaiResponse } from "@/lib/ask-cai-engine";
import { acquireScrollLock } from "@/lib/smooth-scroll";

const STARTER_PROMPTS = [
  "What committees exist?",
  "Show T2I builds",
  "Upcoming workshops",
  "Tools for Law students",
  "How to join CAI?",
] as const;

const MODE_LABELS: Record<AskCaiMode, string> = {
  local: "Local Observatory Grounding",
  gemini: "Grounded Gemini Synthesis",
  "local-fallback": "Local Grounded Fallback",
};

export function openAskCaiConsole(query?: string): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ query?: string }>("cai-open-ask", {
      detail: query ? { query } : {},
    })
  );
}

export function AskCaiConsole() {
  const pathname = usePathname();
  const isAdminRoute = pathname?.split("/")[1] === "admin";

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [emblemState, setEmblemState] = useState<AskCaiEmblemState>("waiting");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AskCaiResponse | null>(null);
  const [lastAsked, setLastAsked] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const writeTimerRef = useRef<number | null>(null);
  const readTimerRef = useRef<number | null>(null);

  const clearTimersAndAbort = useCallback(() => {
    if (readTimerRef.current !== null) {
      window.clearTimeout(readTimerRef.current);
      readTimerRef.current = null;
    }
    if (writeTimerRef.current !== null) {
      window.clearTimeout(writeTimerRef.current);
      writeTimerRef.current = null;
    }
    abortRef.current?.abort();
    abortRef.current = null;
  }, []);

  const closeConsole = useCallback(() => {
    clearTimersAndAbort();
    setLoading(false);
    setEmblemState("waiting");
    setOpen(false);
    window.requestAnimationFrame(() => {
      previousFocusRef.current?.focus();
      previousFocusRef.current = null;
    });
  }, [clearTimersAndAbort]);

  const submitQuery = useCallback(
    async (rawText: string) => {
      const trimmed = rawText.trim();
      if (trimmed.length < 2) {
        setError("Enter at least 2 characters to ask CAI.");
        return;
      }

      clearTimersAndAbort();
      const controller = new AbortController();
      abortRef.current = controller;

      setError(null);
      setLoading(true);
      setLastAsked(trimmed);
      setEmblemState("reading");

      const readingBeatPromise = new Promise<void>((resolve) => {
        readTimerRef.current = window.setTimeout(() => {
          readTimerRef.current = null;
          if (!controller.signal.aborted) {
            setEmblemState("thinking");
          }
          resolve();
        }, 180);
      });

      const fetchPromise = fetch("/api/ask-cai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: trimmed }),
        signal: controller.signal,
      });

      try {
        const [, res] = await Promise.all([readingBeatPromise, fetchPromise]);
        if (controller.signal.aborted) return;

        const payload = (await res.json().catch(() => null)) as
          | (AskCaiResponse & { error?: string })
          | null;

        if (!res.ok || !payload || typeof payload.answer !== "string") {
          setError(
            payload?.error ||
              "Ask CAI could not process that request right now. Try again shortly."
          );
          setLoading(false);
          setEmblemState("waiting");
          return;
        }

        setResult(payload);
        setLoading(false);
        setEmblemState("writing");

        writeTimerRef.current = window.setTimeout(() => {
          writeTimerRef.current = null;
          setEmblemState("waiting");
        }, 650);
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setError("Network error reaching Ask CAI. Check your connection and try again.");
        setLoading(false);
        setEmblemState("waiting");
      }
    },
    [clearTimersAndAbort]
  );

  // Global Cmd+K / Ctrl+K shortcut & custom event listener
  useEffect(() => {
    if (isAdminRoute) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) {
          closeConsole();
        } else {
          previousFocusRef.current =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;
          setOpen(true);
        }
      }
    };

    const onOpenAsk = (e: Event) => {
      const detail = (e as CustomEvent<{ query?: string }>).detail;
      if (!open) {
        previousFocusRef.current =
          document.activeElement instanceof HTMLElement ? document.activeElement : null;
        setOpen(true);
      }
      const nextQuery = detail?.query?.trim();
      if (nextQuery) {
        setQuery(nextQuery);
        void submitQuery(nextQuery);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("cai-open-ask", onOpenAsk);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("cai-open-ask", onOpenAsk);
    };
  }, [isAdminRoute, open, closeConsole, submitQuery]);

  // Scroll lock, Escape key, and input focus while dialog is open
  useEffect(() => {
    if (!open) return;
    const releaseLock = acquireScrollLock("ask-cai");
    const focusId = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeConsole();
      }
    };
    window.addEventListener("keydown", onEscape);

    return () => {
      window.cancelAnimationFrame(focusId);
      window.removeEventListener("keydown", onEscape);
      releaseLock();
    };
  }, [open, closeConsole]);

  useEffect(() => {
    return () => clearTimersAndAbort();
  }, [clearTimersAndAbort]);

  if (isAdminRoute || !open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ask-cai-dialog-title"
      className="fixed inset-0 z-[70] flex items-start justify-center bg-night-950/78 px-4 pt-12 pb-6 backdrop-blur-md sm:items-center sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeConsole();
      }}
    >
      <div className="relative flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[6px] border border-gold-400/28 bg-night-900 text-ink-light shadow-[0_32px_90px_rgba(0,0,28,0.75)]">
        {/* Observatory header */}
        <div className="flex items-center justify-between gap-4 border-b border-ink-light/12 bg-night-950/75 px-5 py-4">
          <div className="flex items-center gap-3.5">
            <CaiEmblemChoreography state={emblemState} size={40} />
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="ask-cai-dialog-title"
                  className="text-sm font-bold tracking-[0.06em] text-ink-light uppercase"
                >
                  Ask CAI Observatory
                </h2>
                <span className="rounded-full border border-gold-400/35 bg-gold-400/12 px-2 py-0.5 font-mono text-[10px] font-medium tracking-[0.08em] text-gold-400 uppercase">
                  {ASK_CAI_STATE_LABELS[emblemState]}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-ink-light-muted">
                Grounded in CAI Lavasa committees, builds, workshops, and the AI Atlas.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeConsole}
            aria-label="Close Ask CAI console"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border border-ink-light/18 text-ink-light/80 transition-colors hover:border-gold-400 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
          >
            <X size={18} weight="bold" />
          </button>
        </div>

        {/* Query form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitQuery(query);
          }}
          className="border-b border-ink-light/12 bg-night-950/40 px-5 py-3.5"
        >
          <div className="flex items-center gap-2.5">
            <label htmlFor="ask-cai-input" className="sr-only">
              Ask CAI a question
            </label>
            <MagnifyingGlass
              size={18}
              weight="bold"
              className="shrink-0 text-gold-400"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="ask-cai-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask about committees, T2I builds, workshops, Law tools, or joining..."
              maxLength={500}
              className="w-full bg-transparent py-1.5 text-sm text-ink-light placeholder:text-ink-light-muted/70 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-[2px] bg-gold-500 px-3.5 text-xs font-semibold tracking-[0.06em] text-night-950 uppercase transition-colors hover:bg-gold-400 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
            >
              <span>{loading ? "Thinking" : "Ask"}</span>
              <PaperPlaneTilt size={14} weight="bold" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => {
                  setQuery(prompt);
                  void submitQuery(prompt);
                }}
                className="cursor-pointer rounded-full border border-ink-light/16 bg-night-800/75 px-2.5 py-1 font-mono text-[11px] text-ink-light/85 transition-colors hover:border-gold-400/55 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
              >
                {prompt}
              </button>
            ))}
          </div>
        </form>

        {/* Results body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {error && (
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-[4px] border border-err-light/40 bg-err-dark/20 px-4 py-3 text-sm text-err-light"
            >
              <div className="flex items-start gap-2.5">
                <WarningCircle size={18} weight="bold" className="mt-0.5 shrink-0" />
                <p>{error}</p>
              </div>
              {lastAsked && (
                <button
                  type="button"
                  onClick={() => void submitQuery(lastAsked)}
                  className="shrink-0 cursor-pointer font-mono text-xs underline underline-offset-4 hover:text-ink-light"
                >
                  Retry
                </button>
              )}
            </div>
          )}

          {loading && (
            <div className="rounded-[4px] border border-gold-400/20 bg-night-950/55 px-4 py-4">
              <p className="font-mono text-xs tracking-[0.06em] text-gold-400 uppercase">
                {emblemState === "reading"
                  ? "Reading Observatory index..."
                  : "Thinking over verified records..."}
              </p>
              <div className="mt-3 space-y-2">
                <div className="h-3 w-5/6 animate-pulse rounded bg-ink-light/12" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-ink-light/10" />
              </div>
            </div>
          )}

          {!loading && result && (
            <div className="space-y-5">
              <div className="rounded-[4px] border border-ink-light/14 bg-night-950/55 p-4">
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.06em] text-gold-400 uppercase">
                    <Sparkle size={13} weight="fill" />
                    {MODE_LABELS[result.mode]}
                  </span>
                  {lastAsked && (
                    <span className="font-mono text-[11px] text-ink-light-muted">
                      Query: {lastAsked}
                    </span>
                  )}
                </div>
                <p className="whitespace-pre-line text-sm leading-relaxed text-ink-light">
                  {result.answer}
                </p>
              </div>

              {result.links.length > 0 && (
                <div>
                  <h3 className="mb-2.5 flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.08em] text-ink-light-muted uppercase">
                    <Compass size={14} weight="bold" className="text-gold-400" />
                    Verified Action Links
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {result.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={closeConsole}
                        className="group flex items-center justify-between gap-3 rounded-[4px] border border-ink-light/14 bg-night-950/65 px-3.5 py-2.5 transition-colors hover:border-gold-400/55 hover:bg-night-800"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-ink-light group-hover:text-gold-400">
                            {link.label}
                          </p>
                          <p className="truncate font-mono text-[11px] text-ink-light-muted">
                            {link.detail}
                          </p>
                        </div>
                        <ArrowRight
                          size={14}
                          weight="bold"
                          className="shrink-0 text-ink-light-muted transition-transform group-hover:translate-x-0.5 group-hover:text-gold-400"
                        />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {!loading && !result && !error && (
            <div className="rounded-[4px] border border-ink-light/12 bg-night-950/45 p-5 text-sm text-ink-light-muted">
              <p className="font-medium text-ink-light">
                Ask anything about CAI Lavasa or pick a starter prompt above.
              </p>
              <p className="mt-1.5 text-xs leading-relaxed">
                Straightforward lookups resolve directly against CAI Lavasa&apos;s live Postgres
                directories and AI Atlas; open-ended questions synthesize verified context with
                direct navigation links.
              </p>
            </div>
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center justify-between border-t border-ink-light/12 bg-night-950/75 px-5 py-2.5 font-mono text-[11px] text-ink-light-muted">
          <span>Esc to close</span>
          <span>Cmd+K / Ctrl+K anywhere</span>
        </div>
      </div>
    </div>
  );
}
