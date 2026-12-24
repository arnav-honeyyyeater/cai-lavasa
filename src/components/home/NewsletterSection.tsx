"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight, CheckCircle, PaperPlaneTilt } from "@phosphor-icons/react";
import { KineticText } from "@/components/motion/KineticText";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { SITE_INFO } from "@/content/site";
import { EASE_OUT } from "@/lib/intro-phase";

gsap.registerPlugin(ScrollTrigger);

export interface PublicIssue {
  id: string;
  slug: string;
  issueLabel: string;
  title: string;
  excerpt: string;
  bodyMarkdown: string;
  pdfUrl: string | null;
  publishedAt: string;
}

const emptySubscribe = () => () => {};

interface NewsletterSectionProps {
  issues: PublicIssue[];
  showIssues?: boolean;
  showMembershipCard?: boolean;
  showBrowseLink?: boolean;
}

function MembershipWrapCard({ isReduced }: { isReduced: boolean }) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const wrap1Ref = useRef<HTMLDivElement | null>(null);
  const wrap2Ref = useRef<HTMLDivElement | null>(null);
  const wrap3Ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card || isReduced) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: card,
          start: "top 95%",
          end: "top 65%",
          scrub: 1.35,
          invalidateOnRefresh: true,
        },
      });

      if (wrap1Ref.current) {
        tl.fromTo(
          wrap1Ref.current,
          { scaleX: 1 },
          { scaleX: 0, duration: 0.55, ease: "power2.inOut" },
          0
        );
      }
      if (wrap2Ref.current) {
        tl.fromTo(
          wrap2Ref.current,
          { scaleX: 1 },
          { scaleX: 0, duration: 0.56, ease: "power2.inOut" },
          0.16
        );
      }
      if (wrap3Ref.current) {
        tl.fromTo(
          wrap3Ref.current,
          { scaleX: 1 },
          { scaleX: 0, duration: 0.56, ease: "power2.inOut" },
          0.32
        );
      }
    }, card);

    return () => ctx.revert();
  }, [isReduced]);

  return (
    <div
      ref={cardRef}
      className="rounded-[2px] border border-night-950/15 bg-night-950 p-7 text-ink-light"
    >
      <div className="relative overflow-hidden">
        <p className="font-mono text-xs tracking-[0.08em] text-gold-400 uppercase">
          Membership &amp; Dispatches
        </p>
        <h2 className="mt-2 text-2xl font-bold leading-snug text-ink-light">
          Join the Centre for AI
        </h2>
        {!isReduced && (
          <div
            ref={wrap1Ref}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 origin-right border-r border-gold-400/60 bg-night-950 will-change-transform"
          />
        )}
      </div>

      <div className="relative mt-2 overflow-hidden">
        <p className="text-sm leading-relaxed text-ink-light-muted">
          Register for one of our seven student committees. Screening updates are sent from{" "}
          {SITE_INFO.email}.
        </p>
        {!isReduced && (
          <div
            ref={wrap2Ref}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 origin-right border-r border-gold-400/60 bg-night-950 will-change-transform"
          />
        )}
      </div>

      <div className="relative mt-5 overflow-hidden">
        <Button href="/register" variant="primary" tone="night">
          Register as member
          <ArrowUpRight size={14} weight="bold" />
        </Button>
        {!isReduced && (
          <div
            ref={wrap3Ref}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 origin-right border-r border-gold-400/60 bg-night-950 will-change-transform"
          />
        )}
      </div>
    </div>
  );
}

function IssueWrapCard({
  issue,
  index,
  isReduced,
}: {
  issue: PublicIssue;
  index: number;
  isReduced: boolean;
}) {
  const cardRef = useRef<HTMLElement | null>(null);
  const wrap1Ref = useRef<HTMLDivElement | null>(null);
  const wrap2Ref = useRef<HTMLDivElement | null>(null);
  const wrap3Ref = useRef<HTMLDivElement | null>(null);
  const wrap4Ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const card = cardRef.current;
    if (!card || isReduced) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: card,
          start: `top ${95 - (index % 2) * 2}%`,
          end: `top ${65 - (index % 2) * 2}%`,
          scrub: 1.35,
          invalidateOnRefresh: true,
        },
      });

      if (wrap1Ref.current) {
        tl.fromTo(
          wrap1Ref.current,
          { scaleX: 1 },
          { scaleX: 0, duration: 0.55, ease: "power2.inOut" },
          0
        );
      }
      if (wrap2Ref.current) {
        tl.fromTo(
          wrap2Ref.current,
          { scaleX: 1 },
          { scaleX: 0, duration: 0.56, ease: "power2.inOut" },
          0.12
        );
      }
      if (wrap3Ref.current) {
        tl.fromTo(
          wrap3Ref.current,
          { scaleX: 1 },
          { scaleX: 0, duration: 0.58, ease: "power2.inOut" },
          0.24
        );
      }
      if (wrap4Ref.current) {
        tl.fromTo(
          wrap4Ref.current,
          { scaleX: 1 },
          { scaleX: 0, duration: 0.6, ease: "power2.inOut" },
          0.36
        );
      }
    }, card);

    return () => ctx.revert();
  }, [index, isReduced]);

  return (
    <article
      ref={cardRef}
      className="btn-sweep group rounded-[2px] border border-ink-dark/12 bg-day-white p-6 transition-colors hover:border-night-950/40"
    >
      <div className="relative z-10 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-ink-dark-muted">
          <span className="font-semibold text-gold-700">{issue.issueLabel}</span>
          <span>
            {new Date(issue.publishedAt).toLocaleDateString("en-IN", {
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>
        {!isReduced && (
          <div
            ref={wrap1Ref}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 origin-right bg-night-950 will-change-transform"
          />
        )}
      </div>

      <div className="relative z-10 mt-2.5 overflow-hidden">
        <h3 className="text-xl font-bold text-ink-dark">{issue.title}</h3>
        {!isReduced && (
          <div
            ref={wrap2Ref}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 origin-right bg-night-950 will-change-transform"
          />
        )}
      </div>

      <div className="relative z-10 mt-2 overflow-hidden">
        <p className="text-sm leading-relaxed text-ink-dark-muted">{issue.excerpt}</p>
        {!isReduced && (
          <div
            ref={wrap3Ref}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 origin-right bg-night-950 will-change-transform"
          />
        )}
      </div>

      <div className="relative z-10 mt-5 overflow-hidden">
        <div className="flex items-center gap-6">
          <Link
            href={`/newsletter/${issue.slug}`}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-cobalt-500 hover:underline"
          >
            Read full issue
            <ArrowUpRight
              size={14}
              weight="bold"
              className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </Link>
          {issue.pdfUrl && (
            <a
              href={issue.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono text-xs text-ink-dark-muted hover:text-ink-dark"
            >
              Download PDF
            </a>
          )}
        </div>
        {!isReduced && (
          <div
            ref={wrap4Ref}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 origin-right bg-night-950 will-change-transform"
          />
        )}
      </div>
    </article>
  );
}

export function NewsletterSection({
  issues,
  showIssues = true,
  showMembershipCard = true,
  showBrowseLink = true,
}: NewsletterSectionProps) {
  const [email, setEmail] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isReduced = mounted && Boolean(reduced);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setMessage("");

    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, website }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "Unable to subscribe right now.");
        return;
      }
      setStatus("success");
      setMessage(data.message || "Subscribed to the CAI Lavasa newsletter.");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Network error. Please try again.");
    }
  }

  const subscribeForm = (
    <form onSubmit={onSubmit} className={showIssues ? "mt-5 space-y-3" : "space-y-3"} noValidate>
      <label
        htmlFor="newsletter-email"
        className="block font-mono text-xs font-medium text-ink-dark"
      >
        University or personal email
      </label>
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <input
          id="newsletter-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@christuniversity.in"
          className="h-11 flex-1 rounded-[2px] border border-ink-dark/25 bg-day-white px-4 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none"
        />
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          className="hidden"
          aria-hidden="true"
        />
        <Button
          type="submit"
          variant="primary"
          tone="day"
          disabled={status === "submitting"}
          className="shrink-0"
        >
          <PaperPlaneTilt size={15} weight="bold" />
          {status === "submitting" ? "Joining..." : "Subscribe"}
        </Button>
      </div>

      <AnimatePresence mode="wait">
        {status === "success" && (
          <motion.p
            key="nl-ok"
            initial={isReduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
            role="status"
            className="flex items-center gap-2 text-xs font-medium text-ok-dark"
          >
            <CheckCircle size={15} weight="fill" />
            {message}
          </motion.p>
        )}
        {status === "error" && (
          <motion.p
            key="nl-err"
            initial={isReduced ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EASE_OUT }}
            role="alert"
            className="text-xs font-medium text-err-dark"
          >
            {message}
          </motion.p>
        )}
      </AnimatePresence>
    </form>
  );

  if (!showIssues) {
    return (
      <Section id="newsletter" theme="day" surface="raised" className="border-t border-ink-dark/10">
        <ScrollReveal immediate>
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5">
              <h2 className="text-3xl font-bold leading-[1.08] tracking-tight text-ink-dark sm:text-4xl">
                Subscribe to dispatches
              </h2>
              <p className="mt-2.5 max-w-[46ch] text-sm leading-relaxed text-ink-dark-muted">
                Monthly editions covering campus workshops, faculty seminars, student research, and
                VidyalAI outreach.
              </p>
              {showBrowseLink && (
                <div className="mt-5">
                  <Button href="/newsletter" variant="text" tone="day">
                    Browse all issues
                    <ArrowUpRight size={14} weight="bold" />
                  </Button>
                </div>
              )}
            </div>
            <div className="lg:col-span-7">{subscribeForm}</div>
          </div>
        </ScrollReveal>
      </Section>
    );
  }

  return (
    <Section id="newsletter" theme="day" surface="raised" className="border-t border-ink-dark/10">
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="space-y-8 lg:col-span-5">
          {showMembershipCard && <MembershipWrapCard isReduced={isReduced} />}

          <ScrollReveal variant="rise" delay={showMembershipCard ? 0.1 : 0}>
            <div>
              <KineticText
                as="h3"
                tone="day"
                text="Subscribe to dispatches"
                className="text-3xl font-bold leading-[1.08] tracking-tight text-ink-dark"
              />
              <p className="mt-2 max-w-[46ch] text-sm leading-relaxed text-ink-dark-muted">
                Monthly editions covering campus workshops, faculty seminars, student research, and
                VidyalAI outreach.
              </p>

              {subscribeForm}

              {showBrowseLink && (
                <div className="mt-6">
                  <Button href="/newsletter" variant="text" tone="day">
                    Browse all issues
                    <ArrowUpRight size={14} weight="bold" />
                  </Button>
                </div>
              )}
            </div>
          </ScrollReveal>
        </div>

        <div className="lg:col-span-7">
          <div className="space-y-4">
            {issues.length === 0 ? (
              <div className="rounded-[2px] border border-ink-dark/12 bg-day-white p-8 text-sm text-ink-dark-muted">
                No published newsletter issues yet. Check back soon for our upcoming campus issue.
              </div>
            ) : (
              issues.map((issue, idx) => (
                <IssueWrapCard key={issue.id} issue={issue} index={idx} isReduced={isReduced} />
              ))
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
