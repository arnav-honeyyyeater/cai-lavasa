"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Matter from "matter-js";
import { ArrowUpRight, InstagramLogo } from "@phosphor-icons/react";
import type { PublicNewsItem } from "@/components/home/FallingNewsSection";

interface InteractiveNewsStageProps {
  items: PublicNewsItem[];
  aligned: boolean;
  dropVersion: number;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "";
  }
}

export function InteractiveNewsStage({
  items,
  aligned,
  dropVersion,
}: InteractiveNewsStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bodiesRef = useRef<Matter.Body[]>([]);
  const targetMorphRef = useRef(aligned ? 1 : 0);
  const prevAlignedRef = useRef(aligned);

  const dragStateRef = useRef<{ down: boolean; x: number; y: number; moved: boolean }>({
    down: false,
    x: 0,
    y: 0,
    moved: false,
  });

  const [stageWidth, setStageWidth] = useState(0);
  const stageItems = useMemo(() => items.slice(0, 6), [items]);

  useEffect(() => {
    targetMorphRef.current = aligned ? 1 : 0;
    const wasAligned = prevAlignedRef.current;
    prevAlignedRef.current = aligned;

    if (wasAligned && !aligned) {
      bodiesRef.current.forEach((body, idx) => {
        Matter.Sleeping.set(body, false);
        Matter.Body.setVelocity(body, {
          x: (idx % 2 === 0 ? 1 : -1) * (1.2 + (idx % 3) * 0.4),
          y: -1.5 - (idx % 2) * 0.8,
        });
        Matter.Body.setAngularVelocity(body, (idx % 2 === 0 ? 1 : -1) * 0.03);
      });
    }
  }, [aligned]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateWidth = () => {
      const next = stage.clientWidth;
      setStageWidth((prev) => (Math.abs(next - prev) >= 16 || prev === 0 ? next : prev));
    };

    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || stageItems.length === 0 || stageWidth <= 0) return;

    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const cols = 3;
    const gap = 18;
    const padX = 20;
    const padY = 26;
    const cardW = Math.floor((width - padX * 2 - gap * (cols - 1)) / cols);
    const cardH = 268;

    const targets = stageItems.map((_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      return {
        x: padX + col * (cardW + gap) + cardW / 2,
        y: padY + row * (cardH + gap) + cardH / 2,
      };
    });

    const engine = Matter.Engine.create({ enableSleeping: true });
    engine.gravity.y = 0.65;

    const wallOpts = { isStatic: true, friction: 1 };
    const floor = Matter.Bodies.rectangle(width / 2, height + 25, width + 400, 50, wallOpts);
    const ceiling = Matter.Bodies.rectangle(width / 2, -cardH * 2, width + 400, 50, wallOpts);
    const leftWall = Matter.Bodies.rectangle(-25, height / 2, 50, height * 6, wallOpts);
    const rightWall = Matter.Bodies.rectangle(width + 25, height / 2, 50, height * 6, wallOpts);

    const n = stageItems.length;
    const bodies = stageItems.map((_, i) => {
      const spawnX = n > 1 ? width * (0.16 + (0.68 * i) / (n - 1)) : width * 0.5;
      const spawnY = cardH / 2 + 16 + (i % 2) * 32;
      return Matter.Bodies.rectangle(spawnX, spawnY, cardW, cardH, {
        chamfer: { radius: 14 },
        restitution: 0.16,
        friction: 0.45,
        frictionAir: 0.018,
        density: 0.003,
        angle: (i % 2 === 0 ? 1 : -1) * (0.04 + i * 0.016),
      });
    });

    bodiesRef.current = bodies;
    Matter.Composite.add(engine.world, [floor, ceiling, leftWall, rightWall, ...bodies]);

    const mouse = Matter.Mouse.create(stage);
    const mouseEl = mouse.element as HTMLElement & {
      removeEventListener: HTMLElement["removeEventListener"];
    };
    const mouseWithWheel = mouse as Matter.Mouse & { mousewheel?: EventListener };
    if (mouseWithWheel.mousewheel) {
      mouseEl.removeEventListener("mousewheel", mouseWithWheel.mousewheel);
      mouseEl.removeEventListener("DOMMouseScroll", mouseWithWheel.mousewheel);
    }

    const mouseConstraint = Matter.MouseConstraint.create(engine, {
      mouse,
      constraint: { stiffness: 0.22, render: { visible: false } },
    });
    Matter.Composite.add(engine.world, mouseConstraint);

    let morph = targetMorphRef.current;
    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(32, now - lastTime);
      lastTime = now;

      morph += (targetMorphRef.current - morph) * 0.14;
      if (Math.abs(targetMorphRef.current - morph) < 0.001) {
        morph = targetMorphRef.current;
      }

      if (!document.hidden && morph < 0.05) {
        Matter.Engine.update(engine, dt);
        const minX = cardW / 2;
        const maxX = Math.max(minX, width - cardW / 2);
        const minY = -cardH * 1.5;
        const maxY = Math.max(minY, height - cardH / 2);
        for (const body of bodies) {
          const cx = Math.min(maxX, Math.max(minX, body.position.x));
          const cy = Math.min(maxY, Math.max(minY, body.position.y));
          if (cx !== body.position.x || cy !== body.position.y) {
            Matter.Body.setPosition(body, { x: cx, y: cy });
          }
        }
      }

      const eased = 1 - Math.pow(1 - morph, 3);

      bodies.forEach((body, idx) => {
        const el = cardRefs.current[idx];
        const target = targets[idx];
        if (!el || !target) return;

        const cx = body.position.x + (target.x - body.position.x) * eased;
        const cy = body.position.y + (target.y - body.position.y) * eased;
        const angle = body.angle * (1 - eased);

        el.style.width = `${cardW}px`;
        el.style.height = `${cardH}px`;
        el.style.transform = `translate3d(${(cx - cardW / 2).toFixed(1)}px, ${(
          cy -
          cardH / 2
        ).toFixed(1)}px, 0px) rotate(${angle.toFixed(4)}rad)`;
      });

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      bodiesRef.current = [];
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    };
  }, [stageItems, dropVersion, stageWidth]);

  return (
    <div
      ref={stageRef}
      onPointerDown={(e) => {
        dragStateRef.current = { down: true, x: e.clientX, y: e.clientY, moved: false };
      }}
      onPointerMove={(e) => {
        const st = dragStateRef.current;
        if (!st.down || st.moved) return;
        if (Math.hypot(e.clientX - st.x, e.clientY - st.y) > 6) {
          st.moved = true;
        }
      }}
      onPointerUp={() => {
        dragStateRef.current.down = false;
      }}
      onPointerCancel={() => {
        dragStateRef.current.down = false;
      }}
      onClickCapture={(e) => {
        if (dragStateRef.current.moved) {
          e.preventDefault();
          e.stopPropagation();
          dragStateRef.current.moved = false;
        }
      }}
      className="relative h-[620px] w-full overflow-hidden rounded-[2px] border border-ink-dark/14 bg-day-100/60"
    >
      {stageItems.map((item, idx) => (
        <div
          key={item.id}
          ref={(el) => {
            cardRefs.current[idx] = el;
          }}
          className={`absolute top-0 left-0 will-change-transform select-none ${
            aligned ? "cursor-default" : "cursor-grab active:cursor-grabbing"
          }`}
        >
          <NewsStageCard item={item} />
        </div>
      ))}
    </div>
  );
}

function NewsStageCard({ item }: { item: PublicNewsItem }) {
  const isIg = item.sourceType === "instagram" || item.sourceLabel.startsWith("@");
  const isApiMedia = Boolean(item.coverUrl?.startsWith("/api/media/"));

  return (
    <article className="group flex h-full flex-col justify-between overflow-hidden rounded-[2px] border border-ink-dark/14 bg-day-white shadow-[0_12px_28px_rgba(10,21,48,0.08)] transition-colors hover:border-night-950/40">
      <div>
        {item.coverUrl ? (
          <div className="relative h-28 w-full overflow-hidden bg-day-100">
            <Image
              src={item.coverUrl}
              alt={item.title}
              fill
              sizes="(max-width: 1024px) 90vw, 400px"
              unoptimized={isApiMedia}
              draggable={false}
              className="ev-thumb object-cover object-[50%_35%]"
            />
          </div>
        ) : (
          <div className="relative flex h-28 w-full items-end justify-between overflow-hidden bg-night-950 p-4 text-ink-light">
            <svg
              viewBox="0 0 200 112"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 -right-6 h-36 w-36 text-ink-light/15"
            >
              <circle cx="120" cy="48" r="46" stroke="currentColor" strokeWidth="1" />
              <circle
                cx="120"
                cy="48"
                r="30"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 4"
                className="text-gold-400/45"
              />
              <circle cx="120" cy="48" r="2.5" fill="currentColor" className="text-gold-400/70" />
            </svg>
            <span className="relative z-10 font-mono text-xs text-gold-400">
              {item.category}
            </span>
            <span className="relative z-10 font-mono text-[10px] tracking-[0.14em] text-ink-light-muted">
              CAI Lavasa
            </span>
          </div>
        )}
        <div className="p-4">
          <div className="flex items-center justify-between gap-2 font-mono text-xs text-ink-dark-muted">
            <span className="font-medium text-gold-700">{item.category}</span>
            <span>{formatDate(item.publishedAt)}</span>
          </div>
          <h2 className="mt-2 line-clamp-2 text-sm font-bold leading-snug text-ink-dark">
            {item.title}
          </h2>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-dark-muted">
            {item.summary}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-ink-dark/10 px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted">
          {isIg && <InstagramLogo size={13} weight="bold" className="text-cobalt-500" />}
          {item.sourceLabel}
        </span>
        {item.externalUrl && (
          <a
            href={item.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            draggable={false}
            className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-cobalt-500 hover:underline"
          >
            {isIg ? "Open post" : "Read"}
            <ArrowUpRight size={13} weight="bold" />
          </a>
        )}
      </div>
    </article>
  );
}
