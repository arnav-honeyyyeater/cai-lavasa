import { NextResponse } from "next/server";

const DEMO_USERS: Record<string, { env: string; role: "root" | "documentation" | "media" }> = {
  root: { env: "CAI_DEMO_ROOT_PASSWORD", role: "root" },
  documentation: { env: "CAI_DEMO_DOCUMENTATION_PASSWORD", role: "documentation" },
  media: { env: "CAI_DEMO_MEDIA_PASSWORD", role: "media" },
};

export async function POST(request: Request) {
  // Placeholders exist only for local development. Production must use Supabase Auth.
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json({ error: "Demo sign-in is disabled. Connect Supabase Auth." }, { status: 404, headers: { "cache-control": "no-store" } });
  }
  try {
    const { username, password } = await request.json();
    const account = typeof username === "string" ? DEMO_USERS[username.toLowerCase().trim()] : undefined;
    if (!account || !process.env[account.env] || password !== process.env[account.env])
      return NextResponse.json({ error: "Invalid demo credentials." }, { status: 401, headers: { "cache-control": "no-store" } });
    return NextResponse.json({ role: account.role }, { headers: { "cache-control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: { "cache-control": "no-store" } });
  }
}
