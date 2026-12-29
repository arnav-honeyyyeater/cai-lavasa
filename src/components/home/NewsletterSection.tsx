"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, CheckCircle, PaperPlaneTilt } from "@phosphor-icons/react";
import { KineticText } from "@/components/motion/KineticText";
import { ScrollReveal } from "@/components/motion/ScrollReveal";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { SITE_INFO } from "@/content/site";
import { EASE_OUT } from "@/lib/intro-phase";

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

function MembershipCard() {
  return (
    <ScrollReveal variant="rise">
      <div className="relative overflow-hidden rounded-[2px] border border-night-950/15 border-t-2 border-t-gold-500 bg-night-950 p-7 text-ink-light sm:p-8">
        <svg
          viewBox="0 0 180 180"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 text-ink-light/[0.07]"
        >
          <circle cx="90" cy="90" r="82" stroke="currentColor" strokeWidth="1" />
          <circle
            cx="90"
            cy="90"
            r="56"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
          <circle cx="90" cy="90" r="28" stroke="currentColor" strokeWidth="1" />
        </svg>

        <div className="relative z-10">
          <p className="font-mono text-xs tracking-[0.08em] text-gold-400 uppercase">
            Membership &amp; Dispatches
          </p>
          <h2 className="mt-2 text-2xl font-bold leading-snug text-ink-light">
            Join the Centre for AI
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-light-muted">
            Register for one of our seven student committees. Screening updates are sent from{" "}
            {SITE_INFO.email}.
          </p>
          <div className="mt-6">
            <Button href="/register" variant="primary" tone="night">
              Register as member
              <ArrowUpRight size={14} weight="bold" />
            </Button>
          </div>
        </div>
      </div>
    </ScrollReveal>
  );
}

function IssueCard({ issue, index }: { issue: PublicIssue; index: number }) {
  return (
    <ScrollReveal variant="rise" delay={index * 0.06}>
      <article className="btn-sweep group rounded-[2px] border border-ink-dark/12 border-l-2 border-l-transparent bg-day-white p-6 transition-all duration-300 hover:border-night-950/35 hover:border-l-gold-500 hover:shadow-[0_10px_24px_rgba(10,21,48,0.06)] sm:p-7">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-ink-dark-muted">
          <span className="font-semibold text-gold-700">{issue.issueLabel}</span>
          <span>
            {new Date(issue.publishedAt).toLocaleDateString("en-IN", {
              month: "short",
              year: "numeric",
            })}
          </span>
        </div>

        <h3 className="relative z-10 mt-2.5 text-xl font-bold tracking-tight text-ink-dark">
          {issue.title}
        </h3>

        <p className="relative z-10 mt-2 text-sm leading-relaxed text-ink-dark-muted">
          {issue.excerpt}
        </p>

        <div className="relative z-10 mt-5 flex items-center gap-6">
          <Link
            href={`/newsletter/${issue.slug}`}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-cobalt-700 hover:underline"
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
      </article>
    </ScrollReveal>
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
          {showMembershipCard && <MembershipCard />}

          <ScrollReveal variant="rise" delay={showMembershipCard ? 0.08 : 0}>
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
              <div className="rounded-[2px] border border-ink-dark/12 bg-day-white p-10 text-center">
                <p className="text-sm text-ink-dark-muted">
                  Published newsletter editions will appear here soon.
                </p>
              </div>
            ) : (
              issues.map((issue, idx) => <IssueCard key={issue.id} issue={issue} index={idx} />)
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
