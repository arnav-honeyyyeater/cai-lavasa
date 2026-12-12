"use client";

import { useState } from "react";
import { ArrowUpRight, X } from "@phosphor-icons/react";
import { MemberPortrait } from "@/components/ui/MemberPortrait";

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

interface CadillacTeamGridProps {
  members: TeamCardMember[];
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

/**
 * 1:1 Cadillac Formula 1 Team (cadillacf1team.com Image 3) Staggered Editorial Card Grid:
 * - Daylight architectural backdrop, sharp 0px corners, staggered vertical offsets
 * - Top-right CHRIST Gold accent bar, bottom night-navy scrim, exact Cadillac 48x48 diagonal arrow
 * - Renders real photos when present, deterministic constellation monograms otherwise
 */
export function CadillacTeamGrid({
  members,
  showFilters = false,
  initialFilter = "All",
}: CadillacTeamGridProps) {
  const departments = ["All", ...Array.from(new Set(members.map((m) => m.department)))];
  const resolvedInitial =
    initialFilter !== "All"
      ? members.find((m) => m.committeeCode?.toLowerCase() === initialFilter.toLowerCase())
          ?.department ??
        (departments.includes(initialFilter) ? initialFilter : "All")
      : "All";

  const [activeDept, setActiveDept] = useState(resolvedInitial);
  const [selectedMember, setSelectedMember] = useState<TeamCardMember | null>(null);

  const visible =
    activeDept === "All" ? members : members.filter((m) => m.department === activeDept);

  const staggerClasses = ["md:mt-10", "md:mt-0", "md:mt-14", "md:mt-4"];

  return (
    <div>
      {showFilters && (
        <div className="mb-12 flex flex-wrap gap-2 border-b border-ink-dark/12 pb-6">
          {departments.map((dept) => {
            const active = activeDept === dept;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => setActiveDept(dept)}
                className={`cursor-pointer rounded-[2px] border px-4 py-2 font-mono text-xs font-medium transition-colors ${
                  active
                    ? "border-night-950 bg-night-950 text-ink-light"
                    : "border-ink-dark/18 bg-day-white text-ink-dark hover:border-night-950"
                }`}
              >
                {dept}
              </button>
            );
          })}
        </div>
      )}

      {visible.length === 0 ? (
        <div className="rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center text-sm text-ink-dark-muted">
          No profiles are assigned to this filter yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {visible.map((member, idx) => (
            <div key={member.id} className={staggerClasses[idx % staggerClasses.length]}>
              <button
                type="button"
                onClick={() => setSelectedMember(member)}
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

                <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between gap-3 p-4 text-ink-light">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-gold-400">
                      {member.committeeCode ? `CAI | ${member.committeeCode}` : member.roleTitle}
                    </p>
                    <h3 className="mt-1 truncate text-base font-bold leading-snug text-ink-light">
                      {member.fullName}
                    </h3>
                  </div>
                  <CadillacArrow className="h-6 w-6 shrink-0 fill-ink-light transition-transform duration-300 group-hover:scale-110" />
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
          onClick={() => setSelectedMember(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-night-950/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-[2px] border border-ink-dark/20 bg-day-white p-7 text-ink-dark shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs text-gold-700">
                  {selectedMember.department} · {selectedMember.roleTitle}
                </p>
                <h3 className="mt-1 text-2xl font-bold tracking-tight text-ink-dark">
                  {selectedMember.fullName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMember(null)}
                aria-label="Close member details"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] border border-ink-dark/20 text-ink-dark hover:bg-night-950 hover:text-ink-light"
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
