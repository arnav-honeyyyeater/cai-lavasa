import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { newsletterIssues, newsletterSubscribers } from "@/db/schema";
import { getClientIp, isValidUuid, requireApiRole, writeAuditLog } from "@/lib/security";
import { getMailerStatus, sendNewsletterIssueEmail } from "@/lib/mailer";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(req, ["root", "newsletter"]);
  if ("error" in auth) return auth.error;

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid issue ID." }, { status: 400 });
  }
  const db = getDb();

  const [issue] = await db
    .select()
    .from(newsletterIssues)
    .where(eq(newsletterIssues.id, id))
    .limit(1);

  if (!issue) {
    return NextResponse.json({ error: "Newsletter issue not found." }, { status: 404 });
  }
  if (!issue.published) {
    return NextResponse.json(
      { error: "Publish this newsletter issue before sending it to subscribers." },
      { status: 400 }
    );
  }

  const subscribers = await db
    .select({ email: newsletterSubscribers.email })
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.isActive, true));

  const mailer = getMailerStatus();
  if (!mailer.configured) {
    return NextResponse.json({
      status: "queued",
      configured: false,
      recipientCount: subscribers.length,
      senderEmail: mailer.senderEmail,
      message: `SMTP_PASS for ${mailer.senderEmail} is not set in .env yet. ${subscribers.length} subscriber(s) ready once configured.`,
    });
  }

  const siteBase = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || req.nextUrl.origin).replace(
    /\/$/,
    ""
  );
  const issueUrl = `${siteBase}/newsletter/${issue.slug}`;

  let sentCount = 0;
  let failedCount = 0;
  for (let i = 0; i < subscribers.length; i += 10) {
    const batch = subscribers.slice(i, i + 10);
    const results = await Promise.all(
      batch.map((s) =>
        sendNewsletterIssueEmail({
          to: s.email,
          issueLabel: issue.issueLabel,
          title: issue.title,
          excerpt: issue.excerpt,
          issueUrl,
        })
      )
    );
    for (const r of results) {
      if (r.status === "sent") sentCount += 1;
      else failedCount += 1;
    }
  }

  await writeAuditLog({
    actor: auth.user,
    action: "newsletter.broadcast",
    entityType: "newsletter_issue",
    entityId: issue.id,
    metadata: { sentCount, failedCount, recipientCount: subscribers.length },
    ipAddress: getClientIp(req),
  });

  return NextResponse.json({
    status: "sent",
    configured: true,
    recipientCount: subscribers.length,
    sentCount,
    failedCount,
    message: `Sent ${issue.issueLabel} to ${sentCount} subscriber(s) from ${mailer.senderEmail}.`,
  });
}
