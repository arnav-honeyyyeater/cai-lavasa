"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight } from "@phosphor-icons/react";
import { Section } from "@/components/ui/Section";
import { KineticText } from "@/components/motion/KineticText";
import { Button } from "@/components/ui/Button";
import { EASE_OUT } from "@/lib/intro-phase";

export interface PublicCommittee {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  description: string;
  sortOrder: number;
  memberCount: number;
}

const CELL_LAYOUT_BY_CODE: Record<
  string,
  { span: string; surface: "night" | "cobalt" | "white" | "tinted" }
> = {
  NPU: { span: "lg:col-span-5", surface: "night" },
  T2I: { span: "lg:col-span-4", surface: "cobalt" },
  AGI: { span: "lg:col-span-3", surface: "white" },
  NLG: { span: "lg:col-span-3", surface: "tinted" },
  FIN: { span: "lg:col-span-3", surface: "white" },
  RAG: { span: "lg:col-span-3", surface: "tinted" },
  EVT: { span: "lg:col-span-3", surface: "white" },
};

const SURFACE_CLASSES = {
  night: "bg-night-950 text-ink-light border-night-950 hover:border-gold-500",
  cobalt: "bg-cobalt-500 text-ink-light border-cobalt-500 hover:border-night-950",
  white: "bg-day-white text-ink-dark border-ink-dark/12 hover:border-night-950",
  tinted: "bg-day-100 text-ink-dark border-ink-dark/12 hover:border-night-950",
};

const emptySubscribe = () => () => {};

export function CommitteesSection({ committees }: { committees: PublicCommittee[] }) {
  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isReduced = mounted && Boolean(reduced);

  // Put featured R&D (NPU) and Media (T2I) first to match the 5+4+3 asymmetric bento rhythm
  const orderPriority = ["NPU", "T2I", "AGI", "NLG", "FIN", "RAG", "EVT"];
  const ordered = [...committees].sort((a, b) => {
    const ia = orderPriority.indexOf(a.code);
    const ib = orderPriority.indexOf(b.code);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  return (
    <Section id="committees" theme="day" surface="raised" className="border-t border-ink-dark/10">
      <div className="max-w-2xl">
        <p className="font-mono text-xs tracking-[0.08em] text-gold-700 uppercase">
          Student Chapters
        </p>
        <KineticText
          as="h2"
          tone="day"
          text="Seven committees powering the Centre"
          className="mt-2 text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl"
        />
        <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-ink-dark-muted">
          Each working group owns a distinct track across research, media, documentation,
          editorial dispatches, and campus events at CHRIST Pune Lavasa.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
        {ordered.map((committee, idx) => {
          const layout = CELL_LAYOUT_BY_CODE[committee.code] ?? {
            span: "lg:col-span-4",
            surface: "white" as const,
          };
          const isDarkCell = layout.surface === "night" || layout.surface === "cobalt";

          return (
            <motion.div
              key={committee.id}
              initial={isReduced ? false : { opacity: 0, y: 36 }}
              animate={isReduced ? { opacity: 1, y: 0 } : undefined}
              whileInView={isReduced ? undefined : { opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.14 }}
              transition={
                isReduced
                  ? { duration: 0 }
                  : { duration: 0.72, delay: idx * 0.055, ease: EASE_OUT }
              }
              className={layout.span}
            >
              <Link
                href={`/team?committee=${encodeURIComponent(committee.code)}`}
                className={`btn-sweep group flex h-full min-h-[214px] flex-col justify-between rounded-[2px] border p-6 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cobalt-500 ${SURFACE_CLASSES[layout.surface]}`}
              >
                <div className="relative z-10 flex items-start justify-between gap-4">
                  <span
                    className={`font-mono text-xs font-semibold tracking-[0.06em] ${
                      layout.surface === "night"
                        ? "text-gold-400"
                        : layout.surface === "cobalt"
                          ? "text-corona"
                          : "text-gold-700"
                    }`}
                  >
                    CAI | {committee.code}
                  </span>
                  <ArrowUpRight
                    size={16}
                    weight="bold"
                    className={`transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1 group-hover:-translate-y-1 ${
                      isDarkCell ? "text-ink-light/80" : "text-ink-dark-muted"
                    }`}
                  />
                </div>

                <div className="relative z-10 mt-6">
                  <h3 className="text-xl font-bold tracking-tight">
                    {committee.name}
                    {committee.subtitle.toLowerCase() !== committee.name.toLowerCase() && (
                      <span
                        className={`ml-2 text-sm font-medium ${
                          isDarkCell ? "text-ink-light/75" : "text-ink-dark-muted"
                        }`}
                      >
                        ({committee.subtitle})
                      </span>
                    )}
                  </h3>
                  <p
                    className={`mt-2 text-sm leading-relaxed ${
                      isDarkCell ? "text-ink-light/85" : "text-ink-dark-muted"
                    }`}
                  >
                    {committee.description}
                  </p>
                </div>

                <p
                  className={`relative z-10 mt-6 border-t pt-3 font-mono text-xs ${
                    isDarkCell
                      ? "border-ink-light/15 text-ink-light/75"
                      : "border-ink-dark/10 text-ink-dark-muted"
                  }`}
                >
                  {committee.memberCount > 0
                    ? `${committee.memberCount} ${committee.memberCount === 1 ? "member" : "members"}`
                    : `Explore CAI | ${committee.code}`}
                </p>
              </Link>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-ink-dark/12 pt-6 sm:flex-row sm:items-center">
        <p className="text-sm text-ink-dark-muted">
          Student membership intake is open across all seven tracks.
        </p>
        <Button href="/register" variant="primary" tone="day">
          Apply to join a committee
          <ArrowUpRight size={14} weight="bold" />
        </Button>
      </div>
    </Section>
  );
}
