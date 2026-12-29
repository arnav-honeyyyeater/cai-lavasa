import fs from "fs";
import path from "path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb, resetDbForTests } from "@/db";
import { runSeed } from "@/db/seed";
import {
  getIssueBySlug,
  getPublicHomeData,
  getPublicTeamData,
  getPublishedIssues,
} from "@/lib/public-data";

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.resolve(process.cwd(), relPath), "utf8");
}

describe("Refinement plan static R5 & hydration guardrails", () => {
  it("provides styled observatory error.tsx and global-error.tsx boundaries without raw hex or em-dashes", () => {
    for (const rel of ["src/app/error.tsx", "src/app/global-error.tsx"]) {
      const abs = path.resolve(process.cwd(), rel);
      expect(fs.existsSync(abs), `${rel} must exist`).toBe(true);
      const content = fs.readFileSync(abs, "utf8");
      expect(content).toContain('"use client"');
      expect(content).toMatch(/reset/);
      expect(content.match(/#[0-9a-fA-F]{3,8}\b/g)).toBeNull();
      expect(content).not.toContain("—");
      expect(content).not.toContain("/admin");
    }
    const globalErr = readRepoFile("src/app/global-error.tsx");
    expect(globalErr).toContain('./globals.css');
  });

  it("removes raw hex literals and em-dashes from admin UI components while preserving globals.css @theme tokens", () => {
    const adminDir = path.resolve(process.cwd(), "src/components/admin");
    const adminFiles = fs
      .readdirSync(adminDir)
      .filter((name) => /\.(ts|tsx)$/.test(name))
      .map((name) => path.posix.join("src/components/admin", name));
    expect(adminFiles.length).toBeGreaterThanOrEqual(8);

    for (const rel of adminFiles) {
      const content = readRepoFile(rel);
      expect(content.match(/#[0-9a-fA-F]{3,8}\b/g), `${rel} should use theme tokens`).toBeNull();
      expect(content, `${rel} should not contain em-dashes`).not.toContain("—");
    }

    const css = readRepoFile("src/app/globals.css");
    for (const requiredToken of [
      "--color-night-950",
      "--color-day-50",
      "--color-gold-500",
      "--color-cobalt-500",
      "--font-sans",
      "--font-display",
      "--font-mono",
      "--ease-expo",
      "--ease-quint",
      ".btn-eclipse",
      ".btn-sweep",
      ".ev-thumb",
      ".eclipse-corona-motion",
      ".moon-rim-disk",
      ".stars-drift",
      ".stars-twinkle",
    ]) {
      expect(css).toContain(requiredToken);
    }
  });

  it("guards useReducedMotion() post-mount to prevent React Hydration Error #418", () => {
    const guardedComponents = [
      "src/components/motion/ScrollReveal.tsx",
      "src/components/home/TeamPreviewSection.tsx",
      "src/components/home/CommitteesSection.tsx",
      "src/components/home/HeroOrbGoals.tsx",
      "src/components/home/FacultySketchSection.tsx",
      "src/components/home/FeaturedAiToolsSection.tsx",
    ];

    for (const rel of guardedComponents) {
      const content = readRepoFile(rel);
      if (content.includes("useReducedMotion")) {
        expect(content, `${rel} must guard useReducedMotion post-mount`).toMatch(/mounted/);
        expect(content, `${rel} must gate mounted via useEffect or useSyncExternalStore`).toMatch(
          /useEffect|useSyncExternalStore/
        );
      }
    }
  });

  it("enforces scroll physics and visual craft guardrails on homepage components", () => {
    const hero = readRepoFile("src/components/home/HeroOrbGoals.tsx");
    expect(hero).not.toContain("dispatchSmoothGlide");
    expect(hero).not.toContain("isExitingSlide3");
    expect(hero).toContain("registerScrollInterceptor");
    expect(hero).not.toContain("registerSnapProvider");

    const homeDir = path.resolve(process.cwd(), "src/components/home");
    for (const name of fs.readdirSync(homeDir).filter((n) => n.endsWith(".tsx"))) {
      const content = fs.readFileSync(path.join(homeDir, name), "utf8");
      const scrubs = Array.from(content.matchAll(/scrub:\s*([0-9.]+)/g));
      for (const m of scrubs) {
        const value = Number(m[1]);
        expect(value, `${name} scrub value ${value} must be <= 0.3`).toBeLessThanOrEqual(0.3);
      }
    }

    const aiTools = readRepoFile("src/components/home/FeaturedAiToolsSection.tsx");
    expect(aiTools).toContain('from "motion/react"');
    expect(aiTools).not.toContain('from "framer-motion"');
    expect(aiTools).toContain('data-theme="day"');
    expect(aiTools).not.toContain("text-ink-light-muted");

    const newsletter = readRepoFile("src/components/home/NewsletterSection.tsx");
    expect(newsletter).not.toMatch(/scrub:/);
  });

  it("enforces replay=1 without useSearchParams and excludes /admin from ObservatoryCursor", () => {
    const homeClient = readRepoFile("src/components/home/HomeClient.tsx");
    expect(homeClient).not.toContain("useSearchParams");
    expect(homeClient).toContain("replay");

    const cursor = readRepoFile("src/components/motion/ObservatoryCursor.tsx");
    expect(cursor).toContain('"/admin"');
    expect(cursor).toContain("usePathname");
  });

  it("wires team committee deep-links, newsletter subpage props, and register field validation", () => {
    const teamPage = readRepoFile("src/app/team/page.tsx");
    expect(teamPage).toMatch(/committees\s*=\s*\{committees\}/);

    const teamGrid = readRepoFile("src/components/team/CadillacTeamGrid.tsx");
    expect(teamGrid).toContain("grid-cols-2");
    expect(teamGrid).toContain("Escape");
    expect(teamGrid).toContain("aria-pressed");

    const nlPage = readRepoFile("src/app/newsletter/page.tsx");
    expect(nlPage).toContain("showIssues={false}");
    expect(nlPage).toContain("showMembershipCard={false}");
    expect(nlPage).toContain("showBrowseLink={false}");

    const regForm = readRepoFile("src/components/register/RegistrationForm.tsx");
    expect(regForm).toContain("aria-invalid");
    expect(regForm).toContain("fieldErrors");

    const homeNews = readRepoFile("src/components/home/FallingNewsSection.tsx");
    expect(homeNews).not.toContain("matter-js");
    expect(homeNews).toContain('href="/news"');

    const newsArchive = readRepoFile("src/components/news/NewsArchiveGrid.tsx");
    expect(newsArchive).toContain("InteractiveNewsStage");
  });
});

describe("Public data contracts for refined views", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = "pglite://memory";
    await resetDbForTests();
    await runSeed();
  });

  afterAll(async () => {
    await resetDbForTests();
  });

  it("returns all 7 canonical committees including T2I and preserves empty-committee deep-link data", async () => {
    const db = getDb();
    expect(db).toBeDefined();
    const data = await getPublicTeamData();
    const codes = data.committees.map((c) => c.code);
    expect(codes).toEqual(["T2I", "NPU", "AGI", "NLG", "FIN", "RAG", "EVT"]);
    const t2iMembers = data.members.filter((m) => m.committeeCode === "T2I");
    expect(t2iMembers.length).toBe(0);
  });

  it("returns expected homepage news, issues, photos, and null for nonexistent issue slug", async () => {
    const home = await getPublicHomeData();
    expect(home.goals).toHaveLength(5);
    expect(home.news).toHaveLength(6);
    expect(home.news.some((n) => n.coverUrl === null)).toBe(true);
    expect(home.photos).toHaveLength(20);
    expect(home.issues).toHaveLength(2);

    const issues = await getPublishedIssues();
    expect(issues.map((i) => i.slug)).toEqual([
      "vidyalai-coimbatore-outreach",
      "centre-launch-oct-2025",
    ]);

    const missing = await getIssueBySlug("nonexistent-slug");
    expect(missing).toBeNull();
  });
});
