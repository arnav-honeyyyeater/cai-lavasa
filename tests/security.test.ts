import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { detectVerifiedMime, validateUploadBuffer } from "@/lib/storage";
import { csvEscape, sanitizeExternalUrl } from "@/lib/security";

describe("Security primitives", () => {
  it("hashes and verifies passwords via scrypt with constant-time compare", () => {
    const hash = hashPassword("StrongPass!2026");
    expect(hash.startsWith("scrypt$16384$8$1$")).toBe(true);
    expect(verifyPassword("StrongPass!2026", hash)).toBe(true);
    expect(verifyPassword("WrongPass!2026", hash)).toBe(false);
    expect(verifyPassword("StrongPass!2026", "plaintext")).toBe(false);
  });

  it("verifies upload magic bytes and rejects disguised XSS/SVG or EXE files", () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const pdf = Buffer.from("%PDF-1.7\n1 0 obj\n");
    const svgXss = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>');

    expect(detectVerifiedMime(jpeg)).toBe("image/jpeg");
    expect(detectVerifiedMime(png)).toBe("image/png");
    expect(detectVerifiedMime(pdf)).toBe("application/pdf");
    expect(detectVerifiedMime(svgXss)).toBeNull();
    expect(() => validateUploadBuffer(svgXss)).toThrow(/Unsupported file format/);
  });

  it("neutralizes CSV formula injection and dangerous URL schemes", () => {
    expect(csvEscape("=SUM(A1:A2)")).toBe("'=SUM(A1:A2)");
    expect(csvEscape("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(csvEscape('normal, "quoted"')).toBe('"normal, ""quoted"""');

    expect(sanitizeExternalUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalUrl("data:text/html,<h1>hi</h1>")).toBeNull();
    expect(sanitizeExternalUrl("https://christuniversity.in/")).toBe(
      "https://christuniversity.in/"
    );
  });
});
