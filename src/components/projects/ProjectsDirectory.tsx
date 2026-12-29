"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowUpRight,
  GitBranch,
  MagnifyingGlass,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import type { PublicProjectItem } from "@/lib/public-data";

export interface ProjectCommitteeOption {
  id: string;
  code: string;
  name: string;
}

interface ProjectsDirectoryProps {
  projects: PublicProjectItem[];
  committees: ProjectCommitteeOption[];
  initialCommittee?: string;
}

const STATUS_OPTIONS = [
  { key: "all", label: "All stages" },
  { key: "active", label: "Active" },
  { key: "completed", label: "Completed" },
  { key: "research", label: "Research" },
] as const;

type StatusFilter = (typeof STATUS_OPTIONS)[number]["key"];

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

function getStatusBadge(status: string): { label: string; classes: string } {
  const normalized = status.trim().toLowerCase();
  if (normalized === "completed") {
    return {
      label: "Completed",
      classes: "border-cobalt-500/25 bg-cobalt-500/10 text-cobalt-700",
    };
  }
  if (normalized === "research") {
    return {
      label: "Research",
      classes: "border-gold-500/35 bg-gold-500/12 text-gold-700",
    };
  }
  return {
    label: "Active",
    classes: "border-ok-dark/25 bg-ok-dark/10 text-ok-dark",
  };
}

function resolveInitialCommittee(
  raw: string | undefined,
  committees: ProjectCommitteeOption[]
): string {
  if (!raw) return "All";
  const q = raw.trim().toLowerCase();
  if (!q || q === "all") return "All";
  const matched = committees.find(
    (c) => c.code.toLowerCase() === q || c.name.toLowerCase() === q
  );
  return matched ? matched.code : "All";
}

export function ProjectsDirectory({
  projects,
  committees,
  initialCommittee,
}: ProjectsDirectoryProps) {
  const [committeeFilter, setCommitteeFilter] = useState<string>(() =>
    resolveInitialCommittee(initialCommittee, committees)
  );
  const [prevInitialCommittee, setPrevInitialCommittee] = useState(initialCommittee);
  if (initialCommittee !== prevInitialCommittee) {
    setPrevInitialCommittee(initialCommittee);
    setCommitteeFilter(resolveInitialCommittee(initialCommittee, committees));
  }
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((project) => {
      if (
        committeeFilter !== "All" &&
        project.committeeCode?.toUpperCase() !== committeeFilter.toUpperCase()
      ) {
        return false;
      }
      if (statusFilter !== "all" && project.status.toLowerCase() !== statusFilter) {
        return false;
      }
      if (q) {
        const haystack = [
          project.title,
          project.summary,
          project.problemStatement,
          project.committeeCode ?? "",
          project.committeeName ?? "",
          ...project.builders,
          ...project.techStack,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [projects, committeeFilter, statusFilter, searchQuery]);

  const hasFilters =
    committeeFilter !== "All" || statusFilter !== "all" || searchQuery.trim().length > 0;

  const resetAll = () => {
    setCommitteeFilter("All");
    setStatusFilter("all");
    setSearchQuery("");
  };

  return (
    <div>
      {/* Search + Status Filter Controls */}
      <div className="flex flex-col gap-4 border-b border-ink-dark/12 pb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex max-w-xl flex-1 items-center rounded-[2px] border border-ink-dark/18 bg-day-white focus-within:border-night-950">
            <MagnifyingGlass
              size={16}
              weight="bold"
              className="pointer-events-none ml-3.5 shrink-0 text-ink-dark-muted"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search builds by title, stack, builder, or problem..."
              aria-label="Search student projects and research builds"
              className="w-full bg-transparent px-3 py-2.5 text-sm text-ink-dark placeholder:text-ink-dark-muted/75 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear project search"
                className="mr-2 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] text-ink-dark-muted hover:bg-day-100 hover:text-ink-dark"
              >
                <X size={14} weight="bold" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Filter projects by stage"
            className="flex flex-wrap items-center gap-2"
          >
            {STATUS_OPTIONS.map((opt) => {
              const active = statusFilter === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(opt.key)}
                  className={`cursor-pointer rounded-[2px] border px-3.5 py-2 font-mono text-xs font-medium transition-colors ${
                    active
                      ? "border-night-950 bg-night-950 text-ink-light"
                      : "border-ink-dark/18 bg-day-white text-ink-dark hover:border-night-950"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Committee Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter projects by committee"
            className="flex flex-wrap gap-2"
          >
            <button
              type="button"
              aria-pressed={committeeFilter === "All"}
              onClick={() => setCommitteeFilter("All")}
              className={`cursor-pointer rounded-[2px] border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                committeeFilter === "All"
                  ? "border-night-950 bg-night-950 text-ink-light"
                  : "border-ink-dark/16 bg-day-white text-ink-dark hover:border-night-950"
              }`}
            >
              All tracks
            </button>
            {committees.map((committee) => {
              const active = committeeFilter.toUpperCase() === committee.code.toUpperCase();
              return (
                <button
                  key={committee.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setCommitteeFilter(committee.code)}
                  className={`cursor-pointer rounded-[2px] border px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                    active
                      ? "border-night-950 bg-night-950 text-ink-light"
                      : "border-ink-dark/16 bg-day-white text-ink-dark hover:border-night-950"
                  }`}
                >
                  CAI | {committee.code}
                </button>
              );
            })}
          </div>

          <p className="font-mono text-xs text-ink-dark-muted">
            Showing <strong className="text-ink-dark">{filtered.length}</strong>{" "}
            {filtered.length === 1 ? "build" : "builds"}
          </p>
        </div>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-[2px] border border-ink-dark/12 bg-day-white p-12 text-center">
          <p className="text-base font-semibold text-ink-dark">
            No builds match your current filters
          </p>
          <p className="mt-2 text-sm text-ink-dark-muted">
            Try clearing the search query or switching to all committee tracks and stages.
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="mt-5 cursor-pointer rounded-[2px] bg-night-950 px-5 py-2.5 font-mono text-xs font-semibold text-ink-light transition-colors hover:bg-cobalt-500"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((project) => {
            const statusBadge = getStatusBadge(project.status);
            const githubHref = safeExternalUrl(project.githubUrl);
            const demoHref = safeExternalUrl(project.demoUrl);
            const isApiMedia = Boolean(project.coverUrl?.startsWith("/api/media/"));

            return (
              <article
                key={project.id}
                id={project.slug}
                className="group flex scroll-mt-28 flex-col justify-between overflow-hidden rounded-[2px] border border-ink-dark/12 bg-day-white transition-colors hover:border-night-950/40"
              >
                <div>
                  {project.coverUrl ? (
                    <div className="relative aspect-[16/9] w-full overflow-hidden bg-day-100">
                      <Image
                        src={project.coverUrl}
                        alt={project.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        unoptimized={isApiMedia}
                        className="ev-thumb object-cover object-center"
                      />
                    </div>
                  ) : (
                    <div className="relative flex aspect-[16/9] w-full items-end justify-between overflow-hidden bg-night-950 p-5 text-ink-light">
                      <svg
                        viewBox="0 0 220 140"
                        fill="none"
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-6 -right-6 h-44 w-44 text-ink-light/15"
                      >
                        <circle cx="130" cy="60" r="56" stroke="currentColor" strokeWidth="1" />
                        <circle
                          cx="130"
                          cy="60"
                          r="36"
                          stroke="currentColor"
                          strokeWidth="1"
                          strokeDasharray="3 4"
                          className="text-gold-400/45"
                        />
                      </svg>
                      <span className="relative z-10 font-mono text-xs text-gold-400">
                        {project.committeeCode ? `CAI | ${project.committeeCode}` : "CAI Lab"}
                      </span>
                      <span className="relative z-10 font-mono text-[11px] text-ink-light-muted">
                        Student Build
                      </span>
                    </div>
                  )}

                  <div className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {project.committeeCode ? (
                        <Link
                          href={`/team?committee=${encodeURIComponent(project.committeeCode)}`}
                          className="inline-flex items-center gap-1 rounded-[2px] border border-cobalt-500/30 bg-cobalt-500/8 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-cobalt-700 transition-colors hover:border-cobalt-500 hover:bg-cobalt-500 hover:text-ink-light"
                        >
                          CAI | {project.committeeCode}
                          <ArrowUpRight size={11} weight="bold" />
                        </Link>
                      ) : (
                        <span className="rounded-[2px] border border-ink-dark/14 bg-day-50 px-2.5 py-0.5 font-mono text-[11px] text-ink-dark-muted">
                          Interdisciplinary
                        </span>
                      )}

                      <span
                        className={`rounded-[2px] border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${statusBadge.classes}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>

                    <h2 className="mt-3 text-xl font-bold leading-snug tracking-tight text-ink-dark">
                      {project.title}
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-ink-dark-muted">
                      {project.summary}
                    </p>

                    <div className="mt-4 rounded-[2px] border border-ink-dark/10 bg-day-50 p-3.5">
                      <p className="font-sans text-[11px] font-semibold tracking-[0.06em] text-gold-700 uppercase">
                        Problem Statement
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-ink-dark">
                        {project.problemStatement}
                      </p>
                    </div>

                    {project.builders.length > 0 && (
                      <div className="mt-4 flex items-start gap-2 text-xs text-ink-dark-muted">
                        <UsersThree
                          size={15}
                          weight="bold"
                          className="mt-0.5 shrink-0 text-cobalt-700"
                        />
                        <span>{project.builders.join(", ")}</span>
                      </div>
                    )}

                    {project.techStack.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {project.techStack.map((tech) => (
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
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-dark/10 px-6 py-3.5">
                  <span className="font-mono text-[11px] text-ink-dark-muted">
                    {project.committeeName ?? "CAI Lavasa"}
                  </span>

                  <div className="flex items-center gap-4">
                    {githubHref && (
                      <a
                        href={githubHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-ink-dark hover:text-cobalt-700 hover:underline"
                      >
                        <GitBranch size={13} weight="bold" />
                        Repository
                        <ArrowUpRight size={12} weight="bold" />
                      </a>
                    )}
                    {demoHref && (
                      <a
                        href={demoHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cobalt-700 hover:underline"
                      >
                        Live demo
                        <ArrowUpRight size={12} weight="bold" />
                      </a>
                    )}
                    {!githubHref && !demoHref && (
                      <span className="font-mono text-[11px] text-ink-dark-muted">
                        Campus prototype
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
