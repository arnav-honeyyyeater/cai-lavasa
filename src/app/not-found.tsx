import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Button } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-night-950 text-ink-light">
      <SiteHeader defaultTheme="night" />
      <main className="mx-auto flex w-full max-w-[1320px] flex-1 flex-col justify-center px-4 py-28 sm:px-8">
        <p className="font-mono text-xs text-gold-400">404</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-bold tracking-tight text-ink-light sm:text-6xl">
          This page is outside our orbit.
        </h1>
        <p className="mt-4 max-w-[54ch] text-base leading-relaxed text-ink-light-muted">
          The route you requested could not be found. Return to the Centre for Artificial
          Intelligence home page or browse our latest dispatches.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button href="/" variant="primary" tone="night">
            <ArrowLeft size={14} weight="bold" />
            Return home
          </Button>
          <Button href="/news" variant="secondary" tone="night">
            View news archive
          </Button>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
