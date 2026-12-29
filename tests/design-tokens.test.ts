import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

const PUBLIC_DIRS = [
  "src/components/ask",
  "src/components/events",
  "src/components/home",
  "src/components/layout",
  "src/components/news",
  "src/components/projects",
  "src/components/register",
  "src/components/team",
  "src/components/tools",
  "src/components/ui",
  "src/content",
];

const PUBLIC_APP_FILES = [
  "src/app/page.tsx",
  "src/app/layout.tsx",
  "src/app/not-found.tsx",
  "src/app/register/page.tsx",
  "src/app/team/page.tsx",
  "src/app/news/page.tsx",
  "src/app/projects/page.tsx",
  "src/app/events/page.tsx",
  "src/app/tools/page.tsx",
  "src/app/newsletter/page.tsx",
  "src/app/newsletter/[slug]/page.tsx",
];

function collectTsFiles(): { rel: string; content: string }[] {
  const out: { rel: string; content: string }[] = [];
  for (const dir of PUBLIC_DIRS) {
    const absDir = path.resolve(process.cwd(), dir);
    if (!fs.existsSync(absDir)) continue;
    for (const name of fs.readdirSync(absDir)) {
      if (!/\.(ts|tsx)$/.test(name)) continue;
      const rel = path.posix.join(dir, name);
      out.push({ rel, content: fs.readFileSync(path.join(absDir, name), "utf8") });
    }
  }
  for (const rel of PUBLIC_APP_FILES) {
    const abs = path.resolve(process.cwd(), rel);
    if (fs.existsSync(abs)) {
      out.push({ rel, content: fs.readFileSync(abs, "utf8") });
    }
  }
  return out;
}

describe("Public UI design token & anti-slop guardrails", () => {
  const files = collectTsFiles();

  it("contains zero raw hex colour literals in public components and pages", () => {
    const violations: string[] = [];
    for (const file of files) {
      // Meta theme-color requires a literal hex value (CSS variables are invalid in <meta>)
      const scrubbed =
        file.rel === "src/app/layout.tsx"
          ? file.content.replace(/themeColor:\s*"#00001c"/, "")
          : file.content;
      const matches = scrubbed.match(/#[0-9a-fA-F]{3,8}\b/g);
      if (matches && matches.length > 0) {
        violations.push(`${file.rel}: ${matches.join(", ")}`);
      }
    }
    expect(violations).toEqual([]);
  });

  it("enforces eyebrow restraint across homepage sections (<= 3 total)", () => {
    const homeFiles = [
      "src/components/home/HeroOrbGoals.tsx",
      "src/components/home/KineticManifesto.tsx",
      "src/components/home/EventGallerySection.tsx",
      "src/components/home/CommitteesSection.tsx",
      "src/components/home/FallingNewsSection.tsx",
      "src/components/home/FacultySketchSection.tsx",
      "src/components/home/TeamPreviewSection.tsx",
      "src/components/home/NewsletterSection.tsx",
      "src/components/home/ProjectsSpotlightSection.tsx",
      "src/components/home/UpcomingSessionsBand.tsx",
    ];
    let sectionsWithEyebrow = 0;
    for (const rel of homeFiles) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");
      if (/font-mono[^\n]*uppercase[^\n]*>/.test(content)) {
        sectionsWithEyebrow += 1;
      }
    }
    expect(sectionsWithEyebrow).toBeLessThanOrEqual(3);
  });

  it("contains zero em-dashes in public copy or components", () => {
    const violations: string[] = [];
    for (const file of files) {
      if (file.content.includes("—")) {
        violations.push(file.rel);
      }
    }
    expect(violations).toEqual([]);
  });

  it("contains zero leaked /admin links or developer-demo strings in public UI", () => {
    const banned = [
      "/admin",
      "GRID ALIGN",
      "Managed independently",
      "SIGNAL ACQUISITION",
      "Publish your first",
    ];
    const violations: string[] = [];
    for (const file of files) {
      for (const term of banned) {
        if (file.content.includes(term)) {
          violations.push(`${file.rel} -> "${term}"`);
        }
      }
    }
    expect(violations).toEqual([]);
  });
});
