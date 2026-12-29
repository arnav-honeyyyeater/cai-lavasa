import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runAskCaiQuery } from "@/lib/ask-cai-engine";
import {
  getClientIp,
  isRequestRateLimited,
  recordAttempt,
  verifySameOrigin,
} from "@/lib/security";

const askCaiSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, "Enter at least 2 characters to ask CAI.")
    .max(500, "Query must be 500 characters or fewer."),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
  }

  const ip = getClientIp(req);
  const rateKey = `ask-cai:${ip}`;
  if (await isRequestRateLimited(rateKey, 30, 10)) {
    return NextResponse.json(
      { error: "Too many Ask CAI queries. Please wait a few minutes and try again." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = askCaiSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid Ask CAI query." },
      { status: 400 }
    );
  }

  await recordAttempt(rateKey, true);

  const result = await runAskCaiQuery(parsed.data.query);
  return NextResponse.json(result, { status: 200 });
}
