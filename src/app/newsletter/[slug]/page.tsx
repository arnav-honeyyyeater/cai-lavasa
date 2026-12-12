import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, DownloadSimple } from "@phosphor-icons/react/dist/ssr";
import { getIssueBySlug } from "@/lib/public-data";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { Button } from "@/components/ui/Button";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const issue = await getIssueBySlug(slug);
  if (!issue) {
    return { title: "Issue Not Found" };
  }
  return {
    title: `${issue.issueLabel}: ${issue.title}`,
    description: issue.excerpt,
  };
}

export default async function NewsletterIssuePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const issue = await getIssueBySlug(slug);
  if (!issue) {
    notFound();
  }

  const paragraphs = issue.bodyMarkdown
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-day-50 text-ink-dark">
      <SiteHeader defaultTheme="day" />
      <main data-theme="day" className="mx-auto w-full max-w-[780px] flex-1 px-4 pt-32 pb-24 sm:px-8">
        <Link
          href="/newsletter"
          className="inline-flex items-center gap-2 font-mono text-xs text-ink-dark-muted hover:text-ink-dark"
        >
          <ArrowLeft size={14} weight="bold" />
          All newsletter issues
        </Link>

        <header className="mt-8 border-b border-ink-dark/12 pb-8">
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-ink-dark-muted">
            <span className="font-semibold text-gold-700">{issue.issueLabel}</span>
            <span>·</span>
            <time dateTime={issue.publishedAt}>
              {new Date(issue.publishedAt).toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </time>
          </div>
          <h1 className="mt-3 text-3xl font-bold leading-[1.08] tracking-tight text-ink-dark sm:text-5xl">
            {issue.title}
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-ink-dark-muted">{issue.excerpt}</p>
        </header>

        <article className="mt-10 max-w-[65ch] space-y-6 text-base leading-[1.75] text-ink-dark">
          {paragraphs.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </article>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-ink-dark/12 pt-8">
          <Button href="/newsletter" variant="secondary" tone="day">
            <ArrowLeft size={14} weight="bold" />
            Back to archive
          </Button>
          {issue.pdfUrl && (
            <Button href={issue.pdfUrl} external variant="primary" tone="day">
              <DownloadSimple size={15} weight="bold" />
              Download PDF edition
            </Button>
          )}
        </footer>
      </main>
      <SiteFooter />
    </div>
  );
}
