"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";

interface ScrambleTextProps {
  text: string;
  play?: boolean;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  duration?: number;
}

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+=/<>";

/**
 * 1:1 ported observatory glyph decoder (divulgacion.trioeclipses.es ScrambleText):
 * - Scrambles active edge glyphs with quadratic ease-out progression via RAF
 * - Preserves sr-only accessible full string & settles immediately under reduced motion
 */
export function ScrambleText({
  text,
  play,
  as: Tag = "h2",
  className = "",
  duration = 1150,
}: ScrambleTextProps) {
  const lines = useMemo(() => text.split(/\n/).map((l) => l.trim()), [text]);
  const full = useMemo(() => lines.join(" "), [lines]);
  const rootRef = useRef<HTMLElement | null>(null);
  const [inView, setInView] = useState(false);
  const [renderedLines, setRenderedLines] = useState<string[] | null>(null);

  const active = play ?? inView;

  useEffect(() => {
    if (play !== undefined || !rootRef.current) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(rootRef.current);
    return () => io.disconnect();
  }, [play]);

  useEffect(() => {
    if (!active || !full) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = window.setTimeout(() => setRenderedLines(null), 0);
      return () => window.clearTimeout(t);
    }

    const totalChars = lines.reduce((acc, l) => acc + l.length, 0);
    const start = performance.now();
    let rafId = 0;
    let lastPaint = 0;

    const initialTimer = window.setTimeout(() => {
      setRenderedLines(lines.map((l) => l.replace(/[^\s]/g, "\u00A0")));
    }, 0);

    const step = (now: number) => {
      const raw = Math.min(1, (now - start) / duration);
      const cursor = Math.floor((1 - Math.pow(1 - raw, 2)) * (totalChars + 7));
      if (now - lastPaint > 38 || raw === 1) {
        lastPaint = now;
        let idx = 0;
        setRenderedLines(
          lines.map((line) =>
            [...line]
              .map((ch) => {
                const pos = idx++;
                if (ch === " ") return " ";
                if (pos < cursor - 7) return ch;
                if (pos < cursor) return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
                return "\u00A0";
              })
              .join("")
          )
        );
      }
      if (raw < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setRenderedLines(null);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.clearTimeout(initialTimer);
      window.cancelAnimationFrame(rafId);
    };
  }, [active, duration, full, lines]);

  let charCounter = 0;

  return (
    <Tag ref={rootRef as never} className={className}>
      <span className="sr-only">{full}</span>
      {lines.map((line, lineIdx) => {
        const words = line.split(" ");
        return (
          <span key={`${line}-${lineIdx}`} aria-hidden="true">
            {words.map((word, wordIdx) => {
              const chars = [...word].map((ch) => {
                const myIdx = charCounter++;
                const lineOffset = lines
                  .slice(0, lineIdx)
                  .reduce((acc, prev) => acc + prev.length + 1, 0);
                const localIdx = myIdx - lineOffset;
                const display = renderedLines
                  ? [...(renderedLines[lineIdx] || "")][localIdx] ?? "\u00A0"
                  : active
                    ? ch
                    : "\u00A0";

                return (
                  <span key={myIdx} className="relative inline-block">
                    <span className="invisible">{ch}</span>
                    <span className="absolute top-0 left-0">{display}</span>
                  </span>
                );
              });
              charCounter++;
              return (
                <Fragment key={`${word}-${wordIdx}`}>
                  <span className="inline-block whitespace-nowrap">{chars}</span>
                  {wordIdx < words.length - 1 ? " " : null}
                </Fragment>
              );
            })}
            {lineIdx < lines.length - 1 ? <br /> : null}
          </span>
        );
      })}
    </Tag>
  );
}
