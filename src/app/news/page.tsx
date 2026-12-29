import Link from "next/link";
import { ArrowLeft, ArrowUpRight, InstagramLogo } from "@phosphor-icons/react/dist/ssr";
import { getPublicNewsArchive } from "@/lib/public-data";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { NewsArchiveGrid } from "@/components/news/NewsArchiveGrid";
import { Button } from "@/components/ui/Button";
import { SITE_INFO } from "@/content/site";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "News & Instagram Dispatches",
  description:
    "Campus announcements, workshops, outreach drives, and live @cai.christlavasa Instagram updates.",
};

export default async function NewsArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ dispatch?: string }>;
}) {
  const { dispatch } = await searchParams;
  const items = await getPublicNewsArchive();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[linear-gradient(to_bottom,var(--color-day-50)_50%,var(--color-night-950)_50%)] text-ink-dark">
      <SiteHeader defaultTheme="day" />
      <div data-rubberband="" className="flex flex-1 flex-col">
        <main id="news-page-bounds" data-theme="day" className="relative w-full flex-1 overflow-x-clip">
          <div className="mx-auto w-full max-w-[1320px] px-4 pt-28 pb-24 sm:px-8">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted hover:text-cobalt-500"
                >
                  <ArrowLeft size={14} weight="bold" />
                  Back to home
                </Link>
                <h1 className="mt-4 text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl">
                  News and dispatches
                </h1>
                <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-ink-dark-muted">
                  Verified announcements from Block 4 Innovation Centre and synced updates from{" "}
                  {SITE_INFO.instagramHandle}. Select any dispatch to read the full story on-site.
                </p>
              </div>
              <Button href={SITE_INFO.instagramUrl} external variant="secondary" tone="day">
                <InstagramLogo size={15} weight="bold" />
                Follow {SITE_INFO.instagramHandle}
                <ArrowUpRight size={14} weight="bold" />
              </Button>
            </div>

            <div className="mt-10">
              <NewsArchiveGrid items={items} initialDispatchId={dispatch} />
            </div>
          </div>
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
