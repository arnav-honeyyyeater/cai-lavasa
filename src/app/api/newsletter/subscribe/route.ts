import { NextRequest, NextResponse } from "next/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { ensureInitialized } from "@/db/seed";
import { newsletterSubscribers } from "@/db/schema";
import { getClientIp, isRateLimited, recordAttempt, verifySameOrigin } from "@/lib/security";
import { sendNewsletterWelcomeEmail } from "@/lib/mailer";

const subscribeSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(180),
  website: z.string().optional(), // honeypot
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const parsed = subscribeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid email." },
      { status: 400 }
    );
  }

  // Silently accept honeypot traps without writing to DB
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return NextResponse.json({ ok: true, message: "Subscribed to CAI Lavasa dispatches." });
  }

  await ensureInitialized();
  const ip = getClientIp(req);
  const rateKey = `newsletter:${ip}`;
  if (await isRateLimited(rateKey, 10, 60)) {
    return NextResponse.json(
      { error: "Too many subscription requests. Please try again later." },
      { status: 429 }
    );
  }

  await recordAttempt(rateKey, false);
  const db = getDb();
  const normalized = parsed.data.email.toLowerCase();

  const existing = await db
    .select({ id: newsletterSubscribers.id })
    .from(newsletterSubscribers)
    .where(eq(sql`lower(${newsletterSubscribers.email})`, normalized))
    .limit(1);

  if (existing.length === 0) {
    await db
      .insert(newsletterSubscribers)
      .values({ email: normalized, isActive: true })
      .onConflictDoNothing();
    void sendNewsletterWelcomeEmail(normalized).catch(() => undefined);
  }

  return NextResponse.json({
    ok: true,
    message: "You are subscribed to the Centre for AI newsletter.",
  });
}
