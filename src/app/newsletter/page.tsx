import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import { getPublishedIssues } from "@/lib/public-data";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { NewsletterSection } from "@/components/home/NewsletterSection";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Newsletter Archive",
  description:
    "Published issues of the Centre for Artificial Intelligence newsletter at CHRIST Pune Lavasa.",
};

export default async function NewsletterArchivePage() {
  const issues = await getPublishedIssues();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[linear-gradient(to_bottom,var(--color-day-50)_50%,var(--color-night-950)_50%)] text-ink-dark">
      <SiteHeader defaultTheme="day" />
      <div data-rubberband="" className="flex flex-1 flex-col">
        <main data-theme="day" className="w-full flex-1 pt-28">
        <div className="mx-auto max-w-[1320px] px-4 pb-12 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted hover:text-cobalt-500"
          >
            <ArrowLeft size={14} weight="bold" />
            Back to home
          </Link>
          <h1 className="mt-4 text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl">
            Newsletter archive
          </h1>
          <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-ink-dark-muted">
            Long-form campus dispatches documenting workshops, VidyalAI field outreach, and
            student research milestones.
          </p>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
            {issues.map((issue) => (
              <article
                key={issue.id}
                className="flex flex-col justify-between rounded-[2px] border border-ink-dark/12 bg-day-white p-7"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-xs text-ink-dark-muted">
                    <span className="font-semibold text-gold-700">{issue.issueLabel}</span>
                    <span>
                      {new Date(issue.publishedAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                  <h2 className="mt-3 text-2xl font-bold leading-snug text-ink-dark">
                    {issue.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-dark-muted">
                    {issue.excerpt}
                  </p>
                </div>
                <div className="mt-6 flex items-center gap-6 border-t border-ink-dark/10 pt-4">
                  <Link
                    href={`/newsletter/${issue.slug}`}
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-cobalt-500 hover:underline"
                  >
                    Read issue
                    <ArrowUpRight size={14} weight="bold" />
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
            ))}
          </div>
        </div>

        <NewsletterSection
          issues={[]}
          showIssues={false}
          showMembershipCard={false}
          showBrowseLink={false}
        />
      </main>
      <SiteFooter />
      </div>
    </div>
  );
}
