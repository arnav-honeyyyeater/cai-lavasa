"use client";

import { useState } from "react";
import { ArrowRight, MagnifyingGlass } from "@phosphor-icons/react";
import { openAskCaiConsole } from "@/components/ask/AskCaiConsole";
import { CaiEmblemChoreography } from "@/components/ask/CaiEmblemChoreography";

const QUICK_CHIPS = [
  "What committees exist?",
  "Show T2I builds",
  "Upcoming workshops",
  "Tools for Law students",
] as const;

export function AskCaiPromptBar() {
  const [query, setQuery] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    openAskCaiConsole(query.trim() || undefined);
  };

  return (
    <section
      aria-label="Ask CAI quick prompt"
      data-theme="night"
      className="relative z-10 border-y border-ink-light/10 bg-night-950 px-4 py-8 sm:px-8 sm:py-10"
    >
      <div className="mx-auto max-w-[1040px]">
        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-3 rounded-[6px] border border-gold-400/25 bg-night-900/90 p-3 shadow-[0_18px_48px_rgba(0,0,28,0.45)] sm:flex-row sm:items-center sm:gap-3.5 sm:px-4 sm:py-3"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <CaiEmblemChoreography state="waiting" size={32} className="hidden sm:inline-flex" />
            <MagnifyingGlass
              size={18}
              weight="bold"
              className="shrink-0 text-gold-400 sm:hidden"
              aria-hidden="true"
            />
            <label htmlFor="home-ask-cai-input" className="sr-only">
              Ask CAI about committees, tools, workshops, or projects
            </label>
            <input
              id="home-ask-cai-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask CAI about committees, tools, workshops, or projects (Cmd+K)"
              maxLength={500}
              className="w-full min-w-0 bg-transparent py-1.5 text-sm text-ink-light placeholder:text-ink-light-muted/80 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => openAskCaiConsole()}
              className="inline-flex h-9 cursor-pointer items-center rounded-[2px] border border-ink-light/16 bg-night-950/70 px-2.5 font-mono text-[11px] text-ink-light-muted transition-colors hover:border-gold-400/50 hover:text-gold-400"
            >
              Cmd+K
            </button>
            <button
              type="submit"
              className="btn-eclipse inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-[2px] px-4 text-xs font-semibold tracking-[0.08em] uppercase focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
              data-tone="night"
              data-variant="primary"
            >
              <span className="be-sweep" aria-hidden="true" />
              <span className="be-label relative z-10 inline-flex items-center gap-1.5">
                Ask CAI
                <ArrowRight size={13} weight="bold" />
              </span>
            </button>
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <span className="font-mono text-[11px] text-ink-light-muted">Try:</span>
          {QUICK_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => openAskCaiConsole(chip)}
              className="cursor-pointer rounded-full border border-ink-light/14 bg-night-900/70 px-3 py-1 font-mono text-[11px] text-ink-light/85 transition-colors hover:border-gold-400/50 hover:text-gold-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-400"
            >
              {chip}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
