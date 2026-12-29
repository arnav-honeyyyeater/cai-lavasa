"use client";

import { useEffect } from "react";
import { ArrowLeft, ArrowClockwise } from "@phosphor-icons/react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Button } from "@/components/ui/Button";

export default function ErrorBoundary({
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
    <div className="flex min-h-[100dvh] flex-col bg-night-950 text-ink-light">
      <SiteHeader defaultTheme="night" />
      <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col justify-center px-4 py-28 sm:px-8">
        <p className="font-mono text-xs text-gold-400">Observatory Notice</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-bold tracking-tight text-ink-light sm:text-6xl">
          Something interrupted the observatory feed.
        </h1>
        <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-ink-light-muted">
          An unexpected error occurred while rendering this view. Retry the request or return to
          the Centre for Artificial Intelligence home page.
        </p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-ink-light-muted">
            Reference: {error.digest}
          </p>
        )}
        <div className="mt-8 flex flex-wrap gap-3">
          <Button type="button" onClick={() => reset()} variant="primary" tone="night">
            <ArrowClockwise size={14} weight="bold" />
            Try again
          </Button>
          <Button href="/" variant="secondary" tone="night">
            <ArrowLeft size={14} weight="bold" />
            Return home
          </Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
