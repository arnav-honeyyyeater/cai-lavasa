import Link from "next/link";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import { getPublicCommittees, getPublicProjects } from "@/lib/public-data";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ProjectsDirectory } from "@/components/projects/ProjectsDirectory";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Student Builds & Research Showcase",
  description:
    "Applied AI prototypes, research tools, and campus engineering builds from CAI Lavasa student committees.",
};

export default async function ProjectsPage({
  searchParams,
}: {
  searchParams: Promise<{ committee?: string }>;
}) {
  const { committee } = await searchParams;
  const [projects, committees] = await Promise.all([
    getPublicProjects(),
    getPublicCommittees(),
  ]);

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
            Student builds and research showcase
          </h1>
          <p className="mt-3 max-w-[64ch] text-base leading-relaxed text-ink-dark-muted">
            Applied prototypes, open-weight experiments, and campus verification systems built
            across CAI Lavasa student committees.
          </p>

          <div className="mt-10">
            <ProjectsDirectory
              projects={projects}
              committees={committees}
              initialCommittee={committee}
            />
          </div>
        </main>
        <SiteFooter />
      </div>
    </div>
  );
}
