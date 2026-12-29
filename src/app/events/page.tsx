import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { getPublicEvents } from "@/lib/public-data";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { EventsDirectory } from "@/components/events/EventsDirectory";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Workshops, Seminars & Events",
  description:
    "Upcoming hands-on AI workshops with 1-click RSVP and calendar downloads, plus past session recaps and field photography from CAI Lavasa.",
};

export default async function EventsPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  const { event } = await searchParams;
  const { upcoming, past } = await getPublicEvents();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[linear-gradient(to_bottom,var(--color-day-50)_50%,var(--color-night-950)_50%)] text-ink-dark">
      <SiteHeader defaultTheme="day" />
      <div data-rubberband="" className="flex flex-1 flex-col">
        <main
          data-theme="day"
          className="mx-auto w-full max-w-[1320px] flex-1 px-4 pt-28 pb-24 sm:px-8"
        >
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted hover:text-cobalt-500"
          >
            <ArrowLeft size={14} weight="bold" />
            Back to home
          </Link>

          <h1 className="mt-4 text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl">
            Workshops, seminars and outreach
          </h1>
          <p className="mt-3 max-w-[64ch] text-base leading-relaxed text-ink-dark-muted">
            Reserve seats in upcoming CAI Lavasa labs, export sessions directly to your calendar,
            and review past session recaps and photography.
          </p>

          <div className="mt-12">
            <EventsDirectory upcoming={upcoming} past={past} initialEventKey={event} />
          </div>
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
