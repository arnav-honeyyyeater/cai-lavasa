import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { getPublicTeamData } from "@/lib/public-data";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CadillacTeamGrid } from "@/components/team/CadillacTeamGrid";
import { DirectoryLaptopIntro } from "@/components/team/DirectoryLaptopIntro";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "People & Committees",
  description:
    "Faculty mentors, student members, and seven committees powering the Centre for Artificial Intelligence at CHRIST Pune Lavasa.",
};

export default async function TeamPage({
  searchParams,
}: {
  searchParams: Promise<{ committee?: string }>;
}) {
  const { committee } = await searchParams;
  const { members, committees } = await getPublicTeamData();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[linear-gradient(to_bottom,var(--color-day-50)_50%,var(--color-night-950)_50%)] text-ink-dark">
      <DirectoryLaptopIntro />
      <SiteHeader defaultTheme="day" />
      <div data-rubberband="" className="flex flex-1 flex-col">
        <main data-theme="day" className="mx-auto w-full max-w-[1320px] flex-1 px-4 pt-28 pb-24 sm:px-8">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted hover:text-cobalt-500"
          >
            <ArrowLeft size={14} weight="bold" />
            Back to home
          </Link>
          <h1 className="mt-4 text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl">
            People and committee directory
          </h1>
          <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-ink-dark-muted">
            Faculty mentors and student members across {committees.length} active committees at
            CHRIST (Deemed to be University), Pune Lavasa.
          </p>
        </div>

        <div className="mt-10">
          <CadillacTeamGrid
            members={members}
            committees={committees}
            showFilters
            initialFilter={committee || "All"}
          />
        </div>
      </main>
      <SiteFooter />
      </div>
    </div>
  );
}
