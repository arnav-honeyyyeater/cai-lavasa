"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowClockwise } from "@phosphor-icons/react";
import "./globals.css";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-[100dvh] bg-night-950 font-sans text-ink-light antialiased">
        <main className="mx-auto flex min-h-[100dvh] w-full max-w-[1320px] flex-col justify-center px-4 py-28 sm:px-8">
          <p className="font-mono text-xs text-gold-400">Observatory Notice</p>
          <h1 className="mt-3 max-w-2xl text-4xl font-bold tracking-tight text-ink-light sm:text-6xl">
            Something interrupted the observatory feed.
          </h1>
          <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-ink-light-muted">
            A critical application error occurred. Retry loading the interface or return to the
            Centre for Artificial Intelligence home page.
          </p>
          {error.digest && (
            <p className="mt-3 font-mono text-xs text-ink-light-muted">
              Reference: {error.digest}
            </p>
          )}
          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => reset()}
              data-tone="night"
              data-variant="primary"
              className="btn-eclipse inline-flex h-11 cursor-pointer items-center justify-center whitespace-nowrap rounded-[2px] px-5 text-xs font-semibold tracking-[0.08em] uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
            >
              <span className="be-sweep" aria-hidden="true" />
              <span className="be-label relative z-10 inline-flex items-center gap-2">
                <ArrowClockwise size={14} weight="bold" />
                Try again
              </span>
            </button>
            <Link
              href="/"
              data-tone="night"
              data-variant="secondary"
              className="btn-eclipse inline-flex h-11 items-center justify-center whitespace-nowrap rounded-[2px] px-5 text-xs font-semibold tracking-[0.08em] uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-400"
            >
              <span className="be-sweep" aria-hidden="true" />
              <span className="be-label relative z-10 inline-flex items-center gap-2">
                <ArrowLeft size={14} weight="bold" />
                Return home
              </span>
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
