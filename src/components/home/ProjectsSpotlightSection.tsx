"use client";

import Link from "next/link";
import { ArrowUpRight, GitBranch } from "@phosphor-icons/react";
import type { PublicProjectItem } from "@/lib/public-data";
import { KineticText } from "@/components/motion/KineticText";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";

function safeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function ProjectsSpotlightSection({
  projects,
}: {
  projects: PublicProjectItem[];
}) {
  const spotlight = projects.slice(0, 3);

  return (
    <Section
      id="projects"
      theme="day"
      surface="base"
      className="border-t border-ink-dark/10"
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="font-sans text-xs font-semibold tracking-[0.12em] text-gold-700 uppercase">
            Student Builds
          </p>
          <KineticText
            as="h2"
            tone="day"
            text="Applied research and campus prototypes"
            className="mt-2 text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl"
          />
          <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-ink-dark-muted">
            Practical AI systems, retrieval benchmarks, and outreach kits shipped by CAI Lavasa
            student chapters.
          </p>
        </div>

        <div className="shrink-0">
          <Button href="/projects" variant="primary" tone="day">
            Explore all builds
            <ArrowUpRight size={14} weight="bold" />
          </Button>
        </div>
      </div>

      {spotlight.length === 0 ? (
        <div className="mt-10 rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center">
          <p className="text-sm text-ink-dark-muted">
            Student builds and research showcases are updated throughout each semester.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {spotlight.map((project, idx) => {
            const githubHref = safeExternalUrl(project.githubUrl);
            const demoHref = safeExternalUrl(project.demoUrl);
            const isOrphanAtMd = spotlight.length === 3 && idx === 2;

            return (
              <div
                key={project.id}
                className={isOrphanAtMd ? "md:col-span-2 lg:col-span-1" : ""}
              >
                <ScrollReveal variant="rise" delay={idx * 0.06} className="h-full">
                  <article className="flex h-full flex-col justify-between rounded-[2px] border border-ink-dark/12 bg-day-white p-6 transition-colors hover:border-night-950/40">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        {project.committeeCode ? (
                          <Link
                            href={`/team?committee=${encodeURIComponent(project.committeeCode)}`}
                            className="inline-flex items-center gap-1 rounded-[2px] border border-cobalt-500/30 bg-cobalt-500/8 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-cobalt-700 transition-colors hover:border-cobalt-500 hover:bg-cobalt-500 hover:text-ink-light"
                          >
                            CAI | {project.committeeCode}
                            <ArrowUpRight size={11} weight="bold" />
                          </Link>
                        ) : (
                          <span className="font-mono text-[11px] text-ink-dark-muted">
                            CAI Lab
                          </span>
                        )}
                        <span className="font-sans text-[11px] font-semibold text-gold-700 uppercase">
                          {project.status}
                        </span>
                      </div>

                      <h3 className="mt-4 text-xl font-bold leading-snug tracking-tight text-ink-dark">
                        <Link
                          href={`/projects#${project.slug}`}
                          className="transition-colors hover:text-cobalt-700"
                        >
                          {project.title}
                        </Link>
                      </h3>

                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-dark-muted">
                        {project.summary}
                      </p>

                      {project.techStack.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-1.5">
                          {project.techStack.slice(0, 4).map((tech) => (
                            <span
                              key={tech}
                              className="rounded-[2px] border border-ink-dark/12 bg-day-50 px-2.5 py-0.5 font-mono text-[11px] text-ink-dark"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between gap-3 border-t border-ink-dark/10 pt-4">
                      <Link
                        href={`/projects#${project.slug}`}
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cobalt-700 hover:underline"
                      >
                        Inspect build
                        <ArrowUpRight size={13} weight="bold" />
                      </Link>
                      {githubHref ? (
                        <a
                          href={githubHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs text-ink-dark-muted hover:text-ink-dark"
                        >
                          <GitBranch size={13} weight="bold" />
                          Code
                        </a>
                      ) : demoHref ? (
                        <a
                          href={demoHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-mono text-xs text-ink-dark-muted hover:text-ink-dark"
                        >
                          Demo
                          <ArrowUpRight size={12} weight="bold" />
                        </a>
                      ) : (
                        <span className="font-mono text-[11px] text-ink-dark-muted">
                          {project.builders[0] ?? "CAI Chapter"}
                        </span>
                      )}
                    </div>
                  </article>
                </ScrollReveal>
              </div>
            );
          })}
        </div>
      )}
    </Section>
  );
}
