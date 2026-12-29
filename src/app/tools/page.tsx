import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { AiToolsDirectory } from "@/components/tools/AiToolsDirectory";
import { AI_TOOLS, AI_TOOL_CATEGORIES } from "@/content/ai-tools";
import { getPublicPlaybooks } from "@/lib/public-data";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "CAI AI Atlas | AI Tools & Departmental Playbooks",
  description:
    "Discover. Explore. Create. Innovate. Comprehensive directory of AI tools, open-weight models, and CHRIST student departmental workflows.",
};

export default async function ToolsPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; tool?: string; department?: string }>;
}) {
  const [{ category, tool, department }, playbooks] = await Promise.all([
    searchParams,
    getPublicPlaybooks(),
  ]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[linear-gradient(to_bottom,var(--color-day-50)_50%,var(--color-night-950)_50%)] text-ink-dark">
      <SiteHeader defaultTheme="day" />
      <div data-rubberband="" className="flex flex-1 flex-col">
        <main data-theme="day" className="mx-auto w-full max-w-[1320px] flex-1 px-4 pt-28 pb-24 sm:px-8">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted hover:text-cobalt-500"
              >
                <ArrowLeft size={14} weight="bold" />
                Back to home
              </Link>

              <p className="mt-5 font-sans text-xs font-semibold tracking-[0.14em] text-gold-700 uppercase">
                / Explore our tools · CAI AI Atlas
              </p>
              <h1 className="mt-2 text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl lg:text-[3.25rem]">
                <span className="text-night-950">AI Tools</span>{" "}
                <span className="text-gold-500">Directory</span>
              </h1>
              <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-ink-dark-muted sm:text-base">
                Discover. Explore. Create. Innovate. Explore {AI_TOOLS.length} curated AI tools,
                open-source models, and CHRIST student departmental playbooks across{" "}
                {AI_TOOL_CATEGORIES.length} categories.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <span className="rounded-full border border-ink-dark/12 bg-day-white px-3.5 py-1 font-mono text-xs font-semibold text-night-950">
                  {AI_TOOLS.length} AI Resources
                </span>
                <span className="rounded-full border border-ink-dark/12 bg-day-white px-3.5 py-1 font-mono text-xs font-semibold text-night-950">
                  {AI_TOOL_CATEGORIES.length} Categories
                </span>
                <a
                  href="#playbooks"
                  className="rounded-full border border-gold-500/45 bg-gold-400/12 px-3.5 py-1 font-mono text-xs font-semibold text-gold-700 transition-colors hover:border-gold-700 hover:bg-gold-400/22"
                >
                  {playbooks.length} Departmental Playbooks
                </a>
              </div>
            </div>

            {/* Decorative Observatory AI Badge */}
            <div
              aria-hidden="true"
              className="relative hidden h-48 w-64 shrink-0 items-center justify-center lg:flex"
            >
              <div className="absolute h-44 w-44 rounded-full border border-cobalt-500/15" />
              <div className="absolute h-36 w-56 -rotate-12 rounded-full border border-gold-500/45" />
              <div className="relative flex h-24 w-24 items-center justify-center rounded-[22px] border border-gold-400/35 bg-night-950 shadow-[0_20px_48px_rgba(10,21,48,0.22)]">
                <span className="text-2xl font-extrabold tracking-tight text-ink-light">AI</span>
              </div>
              <span className="absolute top-6 right-10 h-2 w-2 rounded-full bg-gold-500" />
              <span className="absolute bottom-8 left-8 h-2 w-2 rounded-full bg-cobalt-500" />
            </div>
          </div>

          <div className="mt-10">
            <AiToolsDirectory
              initialCategory={category}
              initialToolId={tool}
              initialDepartment={department}
              playbooks={playbooks}
            />
          </div>
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
