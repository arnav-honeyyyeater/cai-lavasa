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

type MarkdownBlock =
  | { type: "h2" | "h3" | "p"; text: string }
  | { type: "ul"; items: string[] };

function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  let paragraphLines: string[] = [];
  let listItems: string[] = [];

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      blocks.push({ type: "p", text: paragraphLines.join(" ") });
      paragraphLines = [];
    }
  };
  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: "ul", items: listItems });
      listItems = [];
    }
  };

  for (const rawLine of markdown.replace(/\r\n/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
    } else if (line.startsWith("### ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "h3", text: line.slice(4).trim() });
    } else if (line.startsWith("## ")) {
      flushParagraph();
      flushList();
      blocks.push({ type: "h2", text: line.slice(3).trim() });
    } else if (line.startsWith("- ")) {
      flushParagraph();
      listItems.push(line.slice(2).trim());
    } else {
      flushList();
      paragraphLines.push(line);
    }
  }
  flushParagraph();
  flushList();
  return blocks;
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

  const blocks = parseMarkdownBlocks(issue.bodyMarkdown);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[linear-gradient(to_bottom,var(--color-day-50)_50%,var(--color-night-950)_50%)] text-ink-dark">
      <SiteHeader defaultTheme="day" />
      <div data-rubberband="" className="flex flex-1 flex-col">
        <main data-theme="day" className="mx-auto w-full max-w-[780px] flex-1 px-4 pt-32 pb-24 sm:px-8">
        <Link
          href="/newsletter"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted hover:text-cobalt-500"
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
          {blocks.map((block, i) => {
            if (block.type === "h2") {
              return (
                <h2
                  key={i}
                  className="pt-2 text-2xl font-bold leading-snug tracking-tight text-ink-dark"
                >
                  {block.text}
                </h2>
              );
            }
            if (block.type === "h3") {
              return (
                <h3 key={i} className="pt-1 text-lg font-semibold leading-snug text-ink-dark">
                  {block.text}
                </h3>
              );
            }
            if (block.type === "ul") {
              return (
                <ul key={i} className="list-disc space-y-2 pl-5 text-ink-dark">
                  {block.items.map((item, j) => (
                    <li key={j}>{item}</li>
                  ))}
                </ul>
              );
            }
            return <p key={i}>{block.text}</p>;
          })}
        </article>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-ink-dark/12 pt-8">
          <div className="flex flex-wrap items-center gap-5">
            <Button href="/newsletter" variant="secondary" tone="day">
              <ArrowLeft size={14} weight="bold" />
              Back to archive
            </Button>
            <Button href="/newsletter#newsletter" variant="text" tone="day">
              Subscribe to future dispatches
            </Button>
          </div>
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
    </div>
  );
}
