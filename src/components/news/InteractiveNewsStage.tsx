"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Matter from "matter-js";
import { ArrowUpRight, BookOpenText, InstagramLogo } from "@phosphor-icons/react";
import type { PublicNewsItem } from "@/components/home/FallingNewsSection";
import { isScrollLocked } from "@/lib/smooth-scroll";

interface InteractiveNewsStageProps {
  items: PublicNewsItem[];
  aligned: boolean;
  dropVersion: number;
  drawerOpen?: boolean;
  onOpen: (id: string, triggerEl: HTMLButtonElement) => void;
}

const HEADER_CLEARANCE = 72;
const SCATTER_OFFSETS: readonly (readonly [number, number, number])[] = [
  [-22, -44, -0.048],
  [16, -68, 0.042],
  [-14, -52, -0.036],
  [20, -48, 0.052],
  [-18, -62, -0.044],
  [14, -40, 0.038],
];

const emptySubscribe = () => () => {};
const getBoundsServerSnapshot = () => null;
const getBoundsClientSnapshot = () => document.getElementById("news-page-bounds");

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

function safeExternalUrl(url: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }
  return null;
}

export function InteractiveNewsStage({
  items,
  aligned,
  dropVersion,
  drawerOpen = false,
  onOpen,
}: InteractiveNewsStageProps) {
  const spacerRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const bodiesRef = useRef<Matter.Body[]>([]);
  const engineRef = useRef<Matter.Engine | null>(null);
  const targetMorphRef = useRef(aligned ? 1 : 0);
  const prevAlignedRef = useRef(aligned);
  const alignedRef = useRef(aligned);
  const drawerOpenRef = useRef(Boolean(drawerOpen));
  const zCounterRef = useRef(21);
  const activeDragRef = useRef<{
    body: Matter.Body;
    constraint: Matter.Constraint;
    el: HTMLDivElement | null;
    pointerId: number;
    startX: number;
    startY: number;
    moved: boolean;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | undefined>(undefined);

  const boundsEl = useSyncExternalStore(
    emptySubscribe,
    getBoundsClientSnapshot,
    getBoundsServerSnapshot
  );
  const [spacerWidth, setSpacerWidth] = useState(0);
  const stageItems = useMemo(() => items.slice(0, 6), [items]);

  useEffect(() => {
    drawerOpenRef.current = Boolean(drawerOpen);
  }, [drawerOpen]);

  useEffect(() => {
    alignedRef.current = aligned;
    targetMorphRef.current = aligned ? 1 : 0;
    const wasAligned = prevAlignedRef.current;
    prevAlignedRef.current = aligned;

    if (aligned && activeDragRef.current && engineRef.current) {
      if (activeDragRef.current.el) {
        activeDragRef.current.el.style.boxShadow = "";
      }
      Matter.Composite.remove(engineRef.current.world, activeDragRef.current.constraint);
      activeDragRef.current = null;
    }

    if (wasAligned && !aligned) {
      bodiesRef.current.forEach((body, i) => {
        Matter.Sleeping.set(body, false);
        Matter.Body.setVelocity(body, {
          x: i % 2 === 0 ? -1.6 : 1.6,
          y: i < 3 ? -1.1 : 1.2,
        });
        Matter.Body.setAngularVelocity(body, i % 2 === 0 ? -0.014 : 0.014);
      });
    }
  }, [aligned]);

  useEffect(() => {
    const spacer = spacerRef.current;
    if (!spacer) return;

    const updateWidth = () => {
      const next = spacer.clientWidth;
      setSpacerWidth((prev) => (Math.abs(next - prev) >= 16 || prev === 0 ? next : prev));
    };

    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(spacer);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const spacer = spacerRef.current;
    if (!spacer || !boundsEl || stageItems.length === 0 || spacerWidth <= 0) return;

    const cols = 3;
    const gap = 18;
    const padX = 20;
    const padY = 26;
    const cardW = Math.floor((spacerWidth - padX * 2 - gap * (cols - 1)) / cols);
    const cardH = 268;
    const dropBoost = dropVersion > 0 ? 1.75 : 1.0;

    let pageW = boundsEl.clientWidth;
    let pageH = Math.max(boundsEl.clientHeight, HEADER_CLEARANCE + cardH + 64);

    const getLocalSpacerOrigin = () => {
      const bRect = boundsEl.getBoundingClientRect();
      const sRect = spacer.getBoundingClientRect();
      return {
        left: sRect.left - bRect.left,
        top: sRect.top - bRect.top,
      };
    };

    let spacerOrigin = getLocalSpacerOrigin();

    const computeTargets = () =>
      stageItems.map((_, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        return {
          x: spacerOrigin.left + padX + col * (cardW + gap) + cardW / 2,
          y: spacerOrigin.top + padY + row * (cardH + gap) + cardH / 2,
        };
      });

    let targets = computeTargets();

    const engine = Matter.Engine.create({ enableSleeping: true });
    engine.gravity.y = 0;
    engineRef.current = engine;

    const wallThick = 120;
    const wallOpts = { isStatic: true, friction: 1 };
    const floor = Matter.Bodies.rectangle(
      pageW / 2,
      pageH + wallThick / 2,
      pageW * 3,
      wallThick,
      wallOpts
    );
    const ceiling = Matter.Bodies.rectangle(
      pageW / 2,
      HEADER_CLEARANCE - wallThick / 2,
      pageW * 3,
      wallThick,
      wallOpts
    );
    const leftWall = Matter.Bodies.rectangle(
      -wallThick / 2,
      pageH / 2,
      wallThick,
      pageH * 4,
      wallOpts
    );
    const rightWall = Matter.Bodies.rectangle(
      pageW + wallThick / 2,
      pageH / 2,
      wallThick,
      pageH * 4,
      wallOpts
    );

    const bodies = stageItems.map((_, i) => {
      const target = targets[i];
      const [offX, offY, baseAngle] = SCATTER_OFFSETS[i % SCATTER_OFFSETS.length];
      const rawX = target.x + offX * dropBoost;
      const rawY = target.y + offY * dropBoost;
      const clampedX = Math.max(cardW / 2 + 12, Math.min(pageW - cardW / 2 - 12, rawX));
      const clampedY = Math.max(
        HEADER_CLEARANCE + cardH / 2 + 8,
        Math.min(pageH - cardH / 2 - 12, rawY)
      );
      const body = Matter.Bodies.rectangle(clampedX, clampedY, cardW, cardH, {
        chamfer: { radius: 14 },
        restitution: 0.3,
        friction: 0.2,
        frictionAir: 0.085,
        density: 0.003,
        angle: baseAngle * (dropVersion > 0 ? 1.25 : 1.0),
      });
      Matter.Sleeping.set(body, false);
      Matter.Body.setVelocity(body, {
        x: (i % 2 === 0 ? 0.85 : -0.85) * dropBoost,
        y: (1.6 + (i % 3) * 0.45) * dropBoost,
      });
      Matter.Body.setAngularVelocity(body, i % 2 === 0 ? -0.006 : 0.006);
      return body;
    });

    bodiesRef.current = bodies;
    Matter.Composite.add(engine.world, [floor, ceiling, leftWall, rightWall, ...bodies]);

    const lastTransforms = bodies.map((body, idx) => {
      const el = cardRefs.current[idx];
      const target = targets[idx];
      const m = targetMorphRef.current;
      const cx = target ? body.position.x + (target.x - body.position.x) * m : body.position.x;
      const cy = target ? body.position.y + (target.y - body.position.y) * m : body.position.y;
      const angle = body.angle * (1 - m);
      if (el) {
        el.style.width = `${cardW}px`;
        el.style.height = `${cardH}px`;
        el.style.transform = `translate3d(${(cx - cardW / 2).toFixed(1)}px, ${(
          cy -
          cardH / 2
        ).toFixed(1)}px, 0px) rotate(${angle.toFixed(4)}rad)`;
      }
      return { x: cx, y: cy, angle };
    });

    const syncBounds = () => {
      pageW = boundsEl.clientWidth;
      pageH = Math.max(boundsEl.clientHeight, HEADER_CLEARANCE + cardH + 64);
      Matter.Body.setPosition(floor, { x: pageW / 2, y: pageH + wallThick / 2 });
      Matter.Body.setPosition(ceiling, { x: pageW / 2, y: HEADER_CLEARANCE - wallThick / 2 });
      Matter.Body.setPosition(leftWall, { x: -wallThick / 2, y: pageH / 2 });
      Matter.Body.setPosition(rightWall, { x: pageW + wallThick / 2, y: pageH / 2 });
      spacerOrigin = getLocalSpacerOrigin();
      targets = computeTargets();
    };

    const boundsRo = new ResizeObserver(syncBounds);
    boundsRo.observe(boundsEl);

    const toLocalCoords = (clientX: number, clientY: number) => {
      const rect = boundsEl.getBoundingClientRect();
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    };

    const onPointerMove = (e: PointerEvent) => {
      const drag = activeDragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      const local = toLocalCoords(e.clientX, e.clientY);
      drag.constraint.pointA = {
        x: Math.max(cardW / 2, Math.min(pageW - cardW / 2, local.x)),
        y: Math.max(HEADER_CLEARANCE + cardH / 2, Math.min(pageH - cardH / 2, local.y)),
      };
      Matter.Sleeping.set(drag.body, false);
      if (!drag.moved && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 6) {
        drag.moved = true;
      }
    };

    const releaseDrag = (e: PointerEvent) => {
      const drag = activeDragRef.current;
      if (!drag || e.pointerId !== drag.pointerId) return;
      if (drag.el) {
        drag.el.style.boxShadow = "";
      }
      if (drag.moved) {
        suppressClickRef.current = true;
        window.clearTimeout(suppressTimerRef.current);
        suppressTimerRef.current = window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 60);
      }
      Matter.Composite.remove(engine.world, drag.constraint);
      activeDragRef.current = null;
    };

    window.addEventListener("resize", syncBounds, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", releaseDrag, { passive: true });
    window.addEventListener("pointercancel", releaseDrag, { passive: true });

    let morph = targetMorphRef.current;
    let rafId = 0;
    let lastTime = performance.now();

    const renderFrame = (now: number) => {
      const dt = Math.min(32, now - lastTime);
      lastTime = now;

      const prevMorph = morph;
      morph += (targetMorphRef.current - morph) * 0.14;
      if (Math.abs(targetMorphRef.current - morph) < 0.001) {
        morph = targetMorphRef.current;
      }
      const morphChanged = morph !== prevMorph;

      if (!document.hidden && morph < 0.05) {
        Matter.Engine.update(engine, dt);
        const minX = cardW / 2;
        const maxX = Math.max(minX, pageW - cardW / 2);
        const minY = HEADER_CLEARANCE + cardH / 2;
        const maxY = Math.max(minY, pageH - cardH / 2);
        for (const body of bodies) {
          const cx = Math.min(maxX, Math.max(minX, body.position.x));
          const cy = Math.min(maxY, Math.max(minY, body.position.y));
          if (cx !== body.position.x || cy !== body.position.y) {
            Matter.Body.setPosition(body, { x: cx, y: cy });
          }
        }
      }

      const eased = 1 - Math.pow(1 - morph, 3);

      for (let idx = 0; idx < bodies.length; idx += 1) {
        const body = bodies[idx];
        const el = cardRefs.current[idx];
        const target = targets[idx];
        if (!el || !target) continue;

        const cx = body.position.x + (target.x - body.position.x) * eased;
        const cy = body.position.y + (target.y - body.position.y) * eased;
        const angle = body.angle * (1 - eased);
        const prev = lastTransforms[idx];

        if (
          !morphChanged &&
          Math.abs(cx - prev.x) < 0.05 &&
          Math.abs(cy - prev.y) < 0.05 &&
          Math.abs(angle - prev.angle) < 0.0005
        ) {
          continue;
        }

        prev.x = cx;
        prev.y = cy;
        prev.angle = angle;
        el.style.transform = `translate3d(${(cx - cardW / 2).toFixed(1)}px, ${(
          cy -
          cardH / 2
        ).toFixed(1)}px, 0px) rotate(${angle.toFixed(4)}rad)`;
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(suppressTimerRef.current);
      boundsRo.disconnect();
      window.removeEventListener("resize", syncBounds);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", releaseDrag);
      window.removeEventListener("pointercancel", releaseDrag);
      if (activeDragRef.current?.el) {
        activeDragRef.current.el.style.boxShadow = "";
      }
      activeDragRef.current = null;
      bodiesRef.current = [];
      engineRef.current = null;
      Matter.World.clear(engine.world, false);
      Matter.Engine.clear(engine);
    };
  }, [stageItems, dropVersion, spacerWidth, boundsEl]);

  const handleCardPointerDown = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
    if (alignedRef.current || !boundsEl || drawerOpenRef.current || isScrollLocked()) return;
    if ((e.target as Element | null)?.closest("a, button")) return;
    const engine = engineRef.current;
    const body = bodiesRef.current[idx];
    const el = cardRefs.current[idx];
    if (!engine || !body) return;

    if (activeDragRef.current) {
      if (activeDragRef.current.el) {
        activeDragRef.current.el.style.boxShadow = "";
      }
      Matter.Composite.remove(engine.world, activeDragRef.current.constraint);
      activeDragRef.current = null;
    }

    const rect = boundsEl.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;

    Matter.Sleeping.set(body, false);
    const pointB = {
      x: localX - body.position.x,
      y: localY - body.position.y,
    };
    const constraint = Matter.Constraint.create({
      pointA: { x: localX, y: localY },
      bodyB: body,
      pointB,
      stiffness: 0.24,
      damping: 0.15,
      length: 0,
    });
    Matter.Composite.add(engine.world, constraint);

    if (el) {
      zCounterRef.current += 1;
      el.style.zIndex = String(zCounterRef.current);
      el.style.boxShadow = "0 20px 44px rgba(10, 21, 48, 0.22)";
    }

    activeDragRef.current = {
      body,
      constraint,
      el,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    };
  };

  const overlay = boundsEl
    ? createPortal(
        <div className="pointer-events-none absolute inset-0 z-20 hidden overflow-hidden lg:block">
          {stageItems.map((item, idx) => (
            <div
              key={item.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              onPointerDown={(e) => handleCardPointerDown(idx, e)}
              onClickCapture={(e) => {
                if (suppressClickRef.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  suppressClickRef.current = false;
                }
              }}
              className={`pointer-events-auto absolute top-0 left-0 will-change-transform select-none touch-none ${
                aligned ? "cursor-default" : "cursor-grab active:cursor-grabbing"
              }`}
            >
              <NewsStageCard item={item} onOpen={onOpen} />
            </div>
          ))}
        </div>,
        boundsEl
      )
    : null;

  return (
    <>
      <div ref={spacerRef} className="relative h-[620px] w-full" aria-hidden="true" />
      {overlay}
    </>
  );
}

function NewsStageCard({
  item,
  onOpen,
}: {
  item: PublicNewsItem;
  onOpen: (id: string, triggerEl: HTMLButtonElement) => void;
}) {
  const isIg = item.sourceType === "instagram" || item.sourceLabel.startsWith("@");
  const isApiMedia = Boolean(item.coverUrl?.startsWith("/api/media/"));
  const externalHref = safeExternalUrl(item.externalUrl);

  return (
    <article className="group flex h-full flex-col justify-between overflow-hidden rounded-[2px] border border-ink-dark/14 bg-day-white shadow-[0_12px_28px_rgba(10,21,48,0.12)] transition-colors hover:border-night-950/40">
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
            <button
              type="button"
              onClick={(e) => onOpen(item.id, e.currentTarget)}
              className="cursor-pointer text-left transition-colors hover:text-cobalt-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
            >
              {item.title}
            </button>
          </h2>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-ink-dark-muted">
            {item.summary}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-ink-dark/10 px-4 py-2.5">
        <span className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-xs text-ink-dark-muted">
          {isIg && <InstagramLogo size={13} weight="bold" className="shrink-0 text-cobalt-500" />}
          <span className="truncate">{item.sourceLabel}</span>
        </span>
        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            onClick={(e) => onOpen(item.id, e.currentTarget)}
            className="inline-flex cursor-pointer items-center gap-1 font-mono text-xs font-semibold text-ink-dark transition-colors hover:text-cobalt-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt-500"
          >
            <BookOpenText size={13} weight="bold" />
            Read dispatch
          </button>
          {externalHref && (
            <a
              href={externalHref}
              target="_blank"
              rel="noopener noreferrer"
              draggable={false}
              className="inline-flex items-center gap-0.5 font-mono text-xs font-semibold text-cobalt-500 hover:underline"
            >
              {isIg ? "Open post" : "Source"}
              <ArrowUpRight size={12} weight="bold" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
