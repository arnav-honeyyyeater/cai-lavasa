import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, resetDbForTests } from "@/db";
import {
  committees,
  departmentPlaybooks,
  eventRsvps,
  events,
  loginAttempts,
  memberRegistrations,
  newsItems,
  projects,
} from "@/db/schema";
import { runSeed } from "@/db/seed";
import { runAskCaiQuery } from "@/lib/ask-cai-engine";
import { retrieveAskCaiContext } from "@/lib/ask-cai-retrieval";
import { POST as askCaiRoute } from "@/app/api/ask-cai/route";

function makeReq(
  body: unknown,
  headers: Record<string, string> = {}
): NextRequest {
  return new NextRequest("http://localhost:3000/api/ask-cai", {
    method: "POST",
    headers: new Headers({
      host: "localhost:3000",
      origin: "http://localhost:3000",
      "content-type": "application/json",
      ...headers,
    }),
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

describe("Ask CAI grounding, cost control, security & Gemini fallback", () => {
  const originalGeminiKey = process.env.GEMINI_API_KEY;
  const originalGoogleKey = process.env.GOOGLE_AI_STUDIO_API_KEY;
  const originalGeminiModel = process.env.GEMINI_MODEL;
  const originalGeminiCap = process.env.ASK_CAI_GEMINI_MAX_PER_10M;

  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
    await resetDbForTests();
    await runSeed();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGeminiKey;
    if (originalGoogleKey === undefined) delete process.env.GOOGLE_AI_STUDIO_API_KEY;
    else process.env.GOOGLE_AI_STUDIO_API_KEY = originalGoogleKey;
    if (originalGeminiModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = originalGeminiModel;
    if (originalGeminiCap === undefined) delete process.env.ASK_CAI_GEMINI_MAX_PER_10M;
    else process.env.ASK_CAI_GEMINI_MAX_PER_10M = originalGeminiCap;
  });

  afterAll(async () => {
    await resetDbForTests();
  });

  it("answers greetings, FAQs, and directory lookups locally with 0 external fetch calls even when GEMINI_API_KEY is set", async () => {
    process.env.GEMINI_API_KEY = "AIzaSyTestKeyShouldNotBeCalled";
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    const queries = [
      "hello",
      "Where is CAI located on campus?",
      "How do I join CAI Lavasa?",
      "When was CAI inaugurated?",
      "What committees exist?",
      "Show T2I builds",
      "Show campus projects",
      "Where are upcoming workshops?",
      "What upcoming workshops are open for RSVP?",
      "Tools for Law students",
      "Tell me about Nano Banana",
    ];

    for (const q of queries) {
      const res = await runAskCaiQuery(q);
      expect(res.mode, `Query "${q}" should resolve locally`).toBe("local");
      expect(res.answer.length).toBeGreaterThan(20);
      expect(res.answer).not.toContain("—");
      expect(res.links.length).toBeGreaterThan(0);
      for (const link of res.links) {
        expect(link.href.startsWith("/")).toBe(true);
        expect(link.href).not.toContain("/admin");
      }
    }

    const campusProjectsRes = await runAskCaiQuery("Show campus projects");
    expect(campusProjectsRes.links.some((l) => l.href.startsWith("/projects"))).toBe(true);
    expect(campusProjectsRes.answer.toLowerCase()).toMatch(/project|build/);

    const workshopsRes = await runAskCaiQuery("Where are upcoming workshops?");
    expect(workshopsRes.links.some((l) => l.href.startsWith("/events"))).toBe(true);
    expect(workshopsRes.answer.toLowerCase()).toMatch(/session|workshop|event/);

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("invokes Gemini REST API with separated systemInstruction for open-ended queries when keyed", async () => {
    process.env.GEMINI_API_KEY = "AIzaSyFakeGeminiKeyForTest";
    process.env.GEMINI_MODEL = "gemini-2.5-flash";

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: "Compare Ollama for local open-weight experimentation with Cursor for IDE coding — both pair well in the Computer Science playbook.",
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );

    const openQuery =
      "Compare Ollama and Cursor and recommend a learning roadmap for a first-year student";
    const res = await runAskCaiQuery(openQuery);

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [calledUrl, calledInit] = fetchSpy.mock.calls[0]!;
    expect(String(calledUrl)).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent"
    );
    expect(String(calledUrl)).not.toContain("AIzaSyFakeGeminiKeyForTest");

    const reqHeaders = new Headers(calledInit?.headers);
    expect(reqHeaders.get("x-goog-api-key")).toBe("AIzaSyFakeGeminiKeyForTest");

    const parsedBody = JSON.parse(String(calledInit?.body)) as {
      systemInstruction?: { parts?: Array<{ text?: string }> };
      contents?: Array<{ role?: string; parts?: Array<{ text?: string }> }>;
    };
    expect(parsedBody.systemInstruction?.parts?.[0]?.text).toContain("VERIFIED CONTEXT:");
    expect(parsedBody.contents?.[0]?.role).toBe("user");
    expect(parsedBody.contents?.[0]?.parts?.[0]?.text).toBe(openQuery);

    expect(res.mode).toBe("gemini");
    expect(res.answer).not.toContain("—");
    expect(res.links.length).toBeGreaterThan(0);
  });

  it("answers open-ended queries locally with 0 fetch calls when unconfigured and falls back cleanly on 429, 5xx, or network error", async () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.GOOGLE_AI_STUDIO_API_KEY;
    const noKeySpy = vi.spyOn(globalThis, "fetch");

    const openQuery =
      "Compare NotebookLM and Perplexity and recommend a plan for legal research";
    const noKeyRes = await runAskCaiQuery(openQuery);
    expect(noKeySpy).not.toHaveBeenCalled();
    expect(noKeyRes.mode).toBe("local");
    expect(noKeyRes.links.length).toBeGreaterThan(0);

    process.env.GEMINI_API_KEY = "AIzaSyRateLimitedKey";

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "rate limited" }), { status: 429 })
    );
    const rateLimitedRes = await runAskCaiQuery(openQuery);
    expect(rateLimitedRes.mode).toBe("local-fallback");
    expect(rateLimitedRes.answer.length).toBeGreaterThan(20);
    expect(rateLimitedRes.links.length).toBeGreaterThan(0);

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ error: "upstream failure" }), { status: 503 })
    );
    const serverErrRes = await runAskCaiQuery(openQuery);
    expect(serverErrRes.mode).toBe("local-fallback");

    vi.spyOn(globalThis, "fetch").mockRejectedValueOnce(new Error("AbortError: timeout"));
    const timeoutRes = await runAskCaiQuery(openQuery);
    expect(timeoutRes.mode).toBe("local-fallback");
    expect(timeoutRes.links.length).toBeGreaterThan(0);
  });

  it("enforces strict published = true filtering and never exposes PII or admin records", async () => {
    const db = getDb();
    const [npu] = await db.select().from(committees).limit(1);

    const secretMarker = "ZXQSECRET991";
    await db.insert(projects).values({
      slug: "unpublished-secret-project",
      title: `Draft ${secretMarker} Project`,
      summary: `Unpublished ${secretMarker} summary`,
      problemStatement: "Internal draft problem statement only.",
      committeeId: npu.id,
      published: false,
    });

    const [draftEvent] = await db
      .insert(events)
      .values({
        slug: "unpublished-secret-event",
        title: `Private ${secretMarker} Session`,
        eventType: "workshop",
        eventDate: "2027-03-01",
        summary: `Draft ${secretMarker} event summary`,
        published: false,
        rsvpEnabled: true,
      })
      .returning();

    await db.insert(newsItems).values({
      title: `Unpublished ${secretMarker} News`,
      summary: `Draft ${secretMarker} news summary`,
      published: false,
    });

    await db.insert(departmentPlaybooks).values({
      slug: "unpublished-secret-playbook",
      department: `Hidden ${secretMarker} Dept`,
      title: `Draft ${secretMarker} Playbook`,
      summary: `Unpublished ${secretMarker} workflow summary`,
      published: false,
    });

    await db.insert(memberRegistrations).values({
      referenceCode: "CAI-SECRET-1",
      fullName: "PiiApplicantMarker",
      email: "pii.applicant@christuniversity.in",
      registerNumber: "2499999",
      program: "BCA",
      yearOfStudy: "2nd Year",
    });

    await db.insert(eventRsvps).values({
      eventId: draftEvent.id,
      fullName: "RsvpAttendeeMarker",
      email: "rsvp.attendee@christuniversity.in",
      registerNumber: "2488888",
      department: "Law",
    });

    const retrieval = await retrieveAskCaiContext(secretMarker);
    expect(retrieval.topScore).toBe(0);
    expect(retrieval.projects).toHaveLength(0);
    expect(retrieval.events).toHaveLength(0);
    expect(retrieval.news).toHaveLength(0);
    expect(retrieval.playbooks).toHaveLength(0);
    const { query: _q, tokens: _t, ...retrievedPayload } = retrieval;
    void _q;
    void _t;
    const serializedContext = JSON.stringify(retrievedPayload);
    expect(serializedContext).not.toContain(secretMarker);
    expect(serializedContext).not.toContain("PiiApplicantMarker");
    expect(serializedContext).not.toContain("pii.applicant@christuniversity.in");
    expect(serializedContext).not.toContain("RsvpAttendeeMarker");
    expect(serializedContext).not.toContain("rsvp.attendee@christuniversity.in");
    expect(serializedContext).not.toContain("adminpassword");

    const piiRes = await runAskCaiQuery("PiiApplicantMarker rsvp.attendee@christuniversity.in");
    expect(piiRes.answer).not.toContain("PiiApplicantMarker");
    expect(piiRes.answer).not.toContain("2499999");
    expect(piiRes.answer).not.toContain("2488888");
  });

  it("enforces same-origin CSRF, Zod validation, and request rate-limiting on POST /api/ask-cai", async () => {
    const csrfRes = await askCaiRoute(
      makeReq(
        { query: "What committees exist?" },
        { origin: "https://evil.example" }
      )
    );
    expect(csrfRes.status).toBe(403);

    const secFetchRes = await askCaiRoute(
      makeReq(
        { query: "What committees exist?" },
        { "sec-fetch-site": "cross-site" }
      )
    );
    expect(secFetchRes.status).toBe(403);

    const shortRes = await askCaiRoute(makeReq({ query: "a" }));
    expect(shortRes.status).toBe(400);

    const tooLongRes = await askCaiRoute(makeReq({ query: "x".repeat(501) }));
    expect(tooLongRes.status).toBe(400);

    const okRes = await askCaiRoute(
      makeReq(
        { query: "What committees exist?" },
        { "x-forwarded-for": "198.51.100.42" }
      )
    );
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.mode).toBe("local");
    expect(Array.isArray(okJson.links)).toBe(true);

    // Exhaust the 30 requests / 10 min limit on a dedicated test IP
    const rateIp = "198.51.100.77";
    let status = 200;
    for (let i = 0; i < 31; i += 1) {
      const r = await askCaiRoute(
        makeReq({ query: "hello" }, { "x-forwarded-for": rateIp })
      );
      status = r.status;
    }
    expect(status).toBe(429);
  });

  it("populates baseline committees, upcoming events, and playbooks in contextSnippets for open-ended queries without explicit keywords", async () => {
    const firstYearRetrieval = await retrieveAskCaiContext(
      "Which club track fits a first-year student?"
    );
    const firstYearJoined = firstYearRetrieval.contextSnippets.join("\n");
    expect(firstYearJoined).toMatch(/Committee [A-Z0-9]+/);
    expect(firstYearJoined).toContain("Departmental Playbook (");
    expect(firstYearJoined).toContain("Upcoming Event");

    const zeroKeywordRetrieval = await retrieveAskCaiContext(
      "Where should a beginner begin?"
    );
    const zeroKeywordJoined = zeroKeywordRetrieval.contextSnippets.join("\n");
    expect(zeroKeywordJoined).toContain("Committee T2I");
    expect(zeroKeywordJoined).toContain("Committee NPU");
    expect(zeroKeywordJoined).toContain("Departmental Playbook (School of Law)");
    expect(zeroKeywordJoined).toContain("Upcoming Event");
  });

  it("blocks spoofed X-Forwarded-For rotation on POST /api/ask-cai and enforces the global Gemini spend cap", async () => {
    // 1. Rotating spoofed left-side hops cannot bypass the 30/10m per-IP limit
    let status = 200;
    for (let i = 0; i < 31; i += 1) {
      const r = await askCaiRoute(
        makeReq({ query: "hello" }, { "x-forwarded-for": `10.0.0.${i + 1}, 198.51.100.88` })
      );
      status = r.status;
    }
    expect(status).toBe(429);

    // 2. Global Gemini cap hard-limits paid upstream calls across distinct IPs
    const db = getDb();
    await db
      .delete(loginAttempts)
      .where(eq(loginAttempts.identifier, "ask-cai:gemini:global"));

    process.env.GEMINI_API_KEY = "AIzaSyGlobalCapTestKey";
    process.env.ASK_CAI_GEMINI_MAX_PER_10M = "2";

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: "Concise grounded Gemini answer." }],
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );

    const openQuery =
      "Compare Ollama and Cursor and recommend a learning plan for students";

    const first = await askCaiRoute(
      makeReq({ query: openQuery }, { "x-forwarded-for": "203.0.113.101" })
    );
    expect(first.status).toBe(200);
    expect((await first.json()).mode).toBe("gemini");

    const second = await askCaiRoute(
      makeReq({ query: openQuery }, { "x-forwarded-for": "203.0.113.102" })
    );
    expect(second.status).toBe(200);
    expect((await second.json()).mode).toBe("gemini");

    const third = await askCaiRoute(
      makeReq({ query: openQuery }, { "x-forwarded-for": "203.0.113.103" })
    );
    expect(third.status).toBe(200);
    const thirdJson = await third.json();
    expect(thirdJson.mode).toBe("local-fallback");
    expect(thirdJson.links.length).toBeGreaterThan(0);

    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
