"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Cpu,
  FolderOpen,
  Sparkle,
  UsersThree,
  X,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { MemberPortrait } from "@/components/ui/MemberPortrait";
import { acquireScrollLock } from "@/lib/smooth-scroll";
import {
  getCommitteeHubMeta,
  getCuratedToolsForCommittee,
} from "@/lib/committee-hubs";
import type { PublicProjectItem } from "@/lib/public-data";

export interface TeamCardMember {
  id: string;
  fullName: string;
  roleTitle: string;
  department: string;
  committeeId?: string | null;
  committeeCode?: string | null;
  committeeName?: string | null;
  bio: string;
  colorUrl: string | null;
  linkedinUrl: string | null;
}

export interface CommitteeFilterOption {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  description: string;
}

interface CadillacTeamGridProps {
  members: TeamCardMember[];
  committees?: CommitteeFilterOption[];
  projects?: PublicProjectItem[];
  showFilters?: boolean;
  initialFilter?: string;
}

/** Exact Cadillac F1 48x48 chamfered diagonal arrow SVG from cadillacf1team.com */
export function CadillacArrow({ className = "w-7 h-7 fill-current" }: { className?: string }) {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 48 48"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path d="M5.75281 48L0 42.3371L34.6067 7.73033H1.16853L8.89886 0H48V39.191L40.3595 46.9213V13.3933L5.75281 48Z" />
    </svg>
  );
}

function resolveInitialFilter(
  initialFilter: string,
  committees: CommitteeFilterOption[],
  members: TeamCardMember[],
  hasUnassigned: boolean
): string {
  const query = initialFilter.trim().toLowerCase();
  if (!query || query === "all") return "All";
  if (query === "faculty") return "Faculty";
  if (query === "unassigned" && hasUnassigned) return "Unassigned";

  const matchedCommittee = committees.find(
    (c) => c.code.toLowerCase() === query || c.name.toLowerCase() === query
  );
  if (matchedCommittee) return matchedCommittee.code;

  const matchedMember = members.find(
    (m) =>
      m.committeeCode?.toLowerCase() === query ||
      m.committeeName?.toLowerCase() === query ||
      m.department.toLowerCase() === query
  );
  if (matchedMember?.committeeCode) return matchedMember.committeeCode;

  return "All";
}

function getMemberBadge(member: TeamCardMember): string {
  if (member.committeeCode) return `CAI | ${member.committeeCode}`;
  if (member.department === "Faculty") return "Faculty Mentor";
  return "Student Member";
}

/**
 * 1:1 Cadillac Formula 1 Team Editorial Card Grid + Rich Committee Hub:
 * - Daylight architectural backdrop, sharp 0px corners, aligned baselines
 * - Active committee tabs render Mandate, Assigned Members, Active Builds, and Curated Tools
 */
export function CadillacTeamGrid({
  members,
  committees = [],
  projects = [],
  showFilters = false,
  initialFilter = "All",
}: CadillacTeamGridProps) {
  const hasUnassigned = useMemo(
    () => members.some((m) => !m.committeeCode && m.department !== "Faculty"),
    [members]
  );

  const filterTabs = useMemo(() => {
    const tabs: { key: string; label: string }[] = [
      { key: "All", label: "All" },
      { key: "Faculty", label: "Faculty" },
      ...committees.map((c) => ({ key: c.code, label: `CAI | ${c.code}` })),
    ];
    if (hasUnassigned) {
      tabs.push({ key: "Unassigned", label: "Unassigned" });
    }
    return tabs;
  }, [committees, hasUnassigned]);

  const [activeFilter, setActiveFilter] = useState(() =>
    resolveInitialFilter(initialFilter, committees, members, hasUnassigned)
  );
  const [prevInitialFilter, setPrevInitialFilter] = useState(initialFilter);
  if (initialFilter !== prevInitialFilter) {
    setPrevInitialFilter(initialFilter);
    setActiveFilter(resolveInitialFilter(initialFilter, committees, members, hasUnassigned));
  }
  const [selectedMember, setSelectedMember] = useState<TeamCardMember | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const closeModal = useCallback(() => {
    setSelectedMember(null);
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!selectedMember) return;

    const releaseLock = acquireScrollLock("team-modal");
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeModal();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      releaseLock();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [selectedMember, closeModal]);

  const visible = useMemo(() => {
    if (activeFilter === "All") return members;
    if (activeFilter === "Faculty") {
      return members.filter((m) => m.department === "Faculty");
    }
    if (activeFilter === "Unassigned") {
      return members.filter((m) => !m.committeeCode && m.department !== "Faculty");
    }
    const target = activeFilter.toUpperCase();
    return members.filter((m) => m.committeeCode?.toUpperCase() === target);
  }, [members, activeFilter]);

  const activeCommittee = useMemo(
    () => committees.find((c) => c.code.toUpperCase() === activeFilter.toUpperCase()) ?? null,
    [committees, activeFilter]
  );

  const activeHubMeta = useMemo(
    () => (activeCommittee ? getCommitteeHubMeta(activeCommittee.code) : null),
    [activeCommittee]
  );

  const activeBuilds = useMemo(() => {
    if (!activeCommittee) return [];
    const targetCode = activeCommittee.code.toUpperCase();
    return projects.filter(
      (p) =>
        p.committeeId === activeCommittee.id ||
        p.committeeCode?.toUpperCase() === targetCode
    );
  }, [activeCommittee, projects]);

  const curatedTools = useMemo(
    () => (activeCommittee ? getCuratedToolsForCommittee(activeCommittee.code) : []),
    [activeCommittee]
  );

  return (
    <div>
      {showFilters && (
        <div className="mb-10 flex flex-wrap gap-2 border-b border-ink-dark/12 pb-6">
          {filterTabs.map((tab) => {
            const active = activeFilter.toUpperCase() === tab.key.toUpperCase();
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveFilter(tab.key)}
                className={`cursor-pointer rounded-[2px] border px-3.5 py-2 font-mono text-xs font-medium transition-colors ${
                  active
                    ? "border-night-950 bg-night-950 text-ink-light"
                    : "border-ink-dark/18 bg-day-white text-ink-dark hover:border-night-950"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* COMMITTEE HUB PANEL when a specific committee tab is active */}
      {activeCommittee && (
        <section
          aria-label={`CAI ${activeCommittee.code} Committee Hub`}
          className="mb-10 overflow-hidden rounded-[2px] border border-ink-dark/14 bg-day-white"
        >
          {/* Mandate Banner */}
          <div className="border-b border-ink-dark/12 bg-night-950 p-6 text-ink-light sm:p-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold tracking-[0.08em] text-gold-400">
                    CAI | {activeCommittee.code}
                  </span>
                  {activeHubMeta?.activityTags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-[2px] border border-ink-light/20 bg-night-900 px-2.5 py-0.5 font-mono text-[11px] text-ink-light/90"
                    >
                      {tag}
                    </span>
                  ))}
                </div>

                <h2 className="mt-2.5 text-2xl font-bold tracking-tight text-ink-light sm:text-3xl">
                  {activeCommittee.name}
                  {activeCommittee.subtitle.toLowerCase() !==
                    activeCommittee.name.toLowerCase() && (
                    <span className="ml-2 text-base font-medium text-ink-light-muted">
                      ({activeCommittee.subtitle})
                    </span>
                  )}
                </h2>

                <p className="mt-3 text-sm leading-relaxed text-ink-light-muted sm:text-base">
                  {activeCommittee.description}
                </p>

                {activeHubMeta?.focusSummary && (
                  <p className="mt-2 font-mono text-xs text-gold-400/90">
                    Mandate focus: {activeHubMeta.focusSummary}
                  </p>
                )}
              </div>

              <div className="shrink-0">
                <Button href="/register" variant="primary" tone="night">
                  Join {activeCommittee.code}
                  <ArrowUpRight size={14} weight="bold" />
                </Button>
              </div>
            </div>
          </div>

          {/* Hub Pillars: Assigned Members, Active Builds & Curated Tools */}
          <div className="grid grid-cols-1 divide-y divide-ink-dark/12 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
            {/* Assigned Members Summary */}
            <div className="p-6 lg:col-span-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-ink-dark uppercase">
                  <UsersThree size={15} weight="bold" className="text-cobalt-700" />
                  Assigned Members
                </h3>
                <span className="font-mono text-xs font-semibold text-gold-700">
                  {visible.length}
                </span>
              </div>

              {visible.length === 0 ? (
                <div className="mt-4 space-y-3">
                  <p className="text-xs leading-relaxed text-ink-dark-muted">
                    Student member assignments for CAI | {activeCommittee.code} are open for the
                    current intake cycle.
                  </p>
                  <Link
                    href="/register"
                    className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cobalt-700 hover:underline"
                  >
                    Apply during membership intake
                    <ArrowUpRight size={12} weight="bold" />
                  </Link>
                </div>
              ) : (
                <ul className="mt-4 space-y-2">
                  {visible.slice(0, 5).map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center justify-between gap-2 border-b border-ink-dark/8 pb-1.5 text-xs last:border-b-0"
                    >
                      <span className="font-semibold text-ink-dark">{member.fullName}</span>
                      <span className="truncate font-mono text-[11px] text-ink-dark-muted">
                        {member.roleTitle}
                      </span>
                    </li>
                  ))}
                  {visible.length > 5 && (
                    <li className="font-mono text-[11px] text-ink-dark-muted">
                      +{visible.length - 5} more below
                    </li>
                  )}
                </ul>
              )}
            </div>

            {/* Active Builds */}
            <div className="p-6 lg:col-span-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-ink-dark uppercase">
                  <FolderOpen size={15} weight="bold" className="text-cobalt-700" />
                  Active Builds
                </h3>
                <Link
                  href={`/projects?committee=${encodeURIComponent(activeCommittee.code)}`}
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-cobalt-700 hover:underline"
                >
                  All builds
                  <ArrowUpRight size={11} weight="bold" />
                </Link>
              </div>

              {activeBuilds.length === 0 ? (
                <div className="mt-4 space-y-3">
                  <p className="text-xs leading-relaxed text-ink-dark-muted">
                    No published builds are tagged to {activeCommittee.code} yet. Explore
                    cross-committee prototypes in the student showcase.
                  </p>
                  <Link
                    href="/projects"
                    className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cobalt-700 hover:underline"
                  >
                    Browse student builds
                    <ArrowUpRight size={12} weight="bold" />
                  </Link>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {activeBuilds.slice(0, 3).map((project) => (
                    <Link
                      key={project.id}
                      href={`/projects#${project.slug}`}
                      className="block rounded-[2px] border border-ink-dark/12 bg-day-50 p-3 transition-colors hover:border-night-950/40"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-ink-dark">{project.title}</span>
                        <span className="shrink-0 font-mono text-[10px] font-semibold text-gold-700 uppercase">
                          {project.status}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-ink-dark-muted">
                        {project.summary}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {/* Curated Tools */}
            <div className="p-6 lg:col-span-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-ink-dark uppercase">
                  <Cpu size={15} weight="bold" className="text-cobalt-700" />
                  Curated Tools
                </h3>
                <Link
                  href="/tools"
                  className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-cobalt-700 hover:underline"
                >
                  AI Atlas
                  <ArrowUpRight size={11} weight="bold" />
                </Link>
              </div>

              {curatedTools.length === 0 ? (
                <p className="mt-4 text-xs text-ink-dark-muted">
                  Explore the full CAI AI Atlas for curated research and build utilities.
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                  {curatedTools.map((tool) => (
                    <Link
                      key={tool.id}
                      href={`/tools?tool=${encodeURIComponent(tool.id)}`}
                      className="flex items-center justify-between gap-2 rounded-[2px] border border-ink-dark/12 bg-day-50 px-3 py-2 text-left transition-colors hover:border-night-950/40"
                    >
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 truncate text-xs font-bold text-ink-dark">
                          <Sparkle size={11} weight="fill" className="shrink-0 text-gold-700" />
                          {tool.name}
                        </p>
                        <p className="truncate font-mono text-[10px] text-ink-dark-muted">
                          {tool.purpose}
                        </p>
                      </div>
                      <ArrowUpRight size={13} weight="bold" className="shrink-0 text-cobalt-700" />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {visible.length === 0 ? (
        activeCommittee ? (
          <div className="rounded-[2px] border border-ink-dark/12 bg-day-white p-8 sm:p-10">
            <p className="font-mono text-xs font-semibold text-ink-dark">
              Open chapter intake for CAI | {activeCommittee.code}
            </p>
            <p className="mt-2 max-w-[60ch] text-sm leading-relaxed text-ink-dark-muted">
              Student member assignments for this committee are open for the current intake cycle.
              Apply online to join the upcoming screening round at Block 4 Innovation Centre.
            </p>
            <div className="mt-5">
              <Button href="/register" variant="primary" tone="day">
                Apply to join this committee
                <ArrowUpRight size={14} weight="bold" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center text-sm text-ink-dark-muted">
            No profiles are assigned to this filter yet.
          </div>
        )
      ) : (
        <div className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-4">
          {visible.map((member) => (
            <div key={member.id} data-team-card="">
              <button
                type="button"
                onClick={(e) => {
                  triggerRef.current = e.currentTarget;
                  setSelectedMember(member);
                }}
                className="group relative block aspect-[4/5] w-full cursor-pointer overflow-hidden rounded-none bg-night-950 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500"
              >
                <div
                  aria-hidden="true"
                  className="absolute top-0 right-0 z-20 h-[6px] w-[36%] bg-gold-500 transition-all duration-300 group-hover:w-[54%]"
                />

                <MemberPortrait
                  fullName={member.fullName}
                  roleTitle={member.roleTitle}
                  src={member.colorUrl}
                  className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1/2 bg-gradient-to-t from-night-950/92 via-night-950/45 to-transparent"
                />

                <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-2 p-3 text-ink-light sm:gap-3 sm:p-4">
                  <div className="min-w-0">
                    <p className="truncate font-mono text-[11px] text-gold-400 sm:text-xs">
                      {getMemberBadge(member)}
                    </p>
                    <h3 className="mt-1 truncate text-sm font-bold leading-snug text-ink-light sm:text-base">
                      {member.fullName}
                    </h3>
                  </div>
                  <CadillacArrow className="h-5 w-5 shrink-0 fill-ink-light transition-transform duration-300 group-hover:scale-110 sm:h-6 sm:w-6" />
                </div>
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedMember.fullName}
          onClick={closeModal}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-night-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[2px] border border-ink-dark/20 bg-day-white p-7 text-ink-dark shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-gold-700">
                  {getMemberBadge(selectedMember)} · {selectedMember.roleTitle}
                </p>
                <h3 className="mt-1 text-2xl font-bold tracking-tight text-ink-dark">
                  {selectedMember.fullName}
                </h3>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeModal}
                aria-label="Close member details"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border border-ink-dark/20 text-ink-dark hover:bg-night-950 hover:text-ink-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
              >
                <X size={18} />
              </button>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-ink-dark-muted">
              {selectedMember.bio ||
                "Core member at the Centre for Artificial Intelligence, CHRIST Pune Lavasa."}
            </p>

            <div className="mt-6 flex items-center justify-between border-t border-ink-dark/12 pt-4">
              <span className="font-mono text-xs text-ink-dark-muted">
                CAI · CHRIST Pune Lavasa
              </span>
              {selectedMember.linkedinUrl && (
                <a
                  href={selectedMember.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cobalt-500 hover:underline"
                >
                  Profile
                  <ArrowUpRight size={14} weight="bold" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
