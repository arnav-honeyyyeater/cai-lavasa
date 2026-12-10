import { createClient } from "@supabase/supabase-js";

const json = (body: Record<string, string>, status: number) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

type TurnstileResponse = { success: boolean; hostname?: string };

export async function POST(request: Request) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (!supabaseUrl || !serviceKey || !turnstileSecret) {
    return json({ error: "Online signup is not configured yet." }, 503);
  }

  try {
    const raw = await request.text();
    if (raw.length > 8192) return json({ error: "Request is too large." }, 413);
    const body = JSON.parse(raw) as { email?: unknown; token?: unknown };
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const token = typeof body.token === "string" ? body.token : "";
    if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || token.length < 1 || token.length > 4096) {
      return json({ error: "Enter a valid email address and complete the human check." }, 400);
    }

    const verifyResponse = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: turnstileSecret, response: token }),
      cache: "no-store",
    });
    if (!verifyResponse.ok) return json({ error: "Human verification is temporarily unavailable. Please retry." }, 503);
    const verification = await verifyResponse.json() as TurnstileResponse;
    const allowedHosts = (process.env.TURNSTILE_HOSTNAME || new URL(request.url).hostname)
      .split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
    if (!verification.success || !verification.hostname || !allowedHosts.includes(verification.hostname.toLowerCase())) {
      return json({ error: "Human verification expired or failed. Please try again." }, 400);
    }

    const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error } = await db.from("subscribers").insert({ email });
    if (error && error.code !== "23505") return json({ error: "We couldn’t save your subscription right now." }, 503);
    return json({ ok: "true" }, error ? 200 : 201);
  } catch {
    return json({ error: "We couldn’t process that signup. Please try again." }, 400);
  }
}
