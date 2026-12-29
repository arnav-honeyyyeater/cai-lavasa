"use client";

import { useSyncExternalStore } from "react";
import { useReducedMotion } from "motion/react";

export type AskCaiEmblemState = "waiting" | "reading" | "thinking" | "writing";

export interface CaiEmblemTransform {
  reticleScale: number;
  reticleOpacity: number;
  reticleRotationDeg: number;
  crescentShiftX: number;
  crescentShiftY: number;
  wedgeShiftY: number;
  nodeShiftX: number;
  nodeShiftY: number;
  stemShiftX: number;
}

export const CAI_EMBLEM_GEOMETRY = {
  viewBox: "0 0 240 200",
  centerX: 120,
  centerY: 94,
  reticleRadius: 84,
  crescentPath: "M 107 24 A 66 66 0 0 0 54 148 Z",
  wedgePath: "M 119 25 L 154 96 L 154 152 L 66 152 Z",
  nodeRect: { x: 166, y: 25, width: 22, height: 22 },
  stemRect: { x: 166, y: 59, width: 22, height: 93 },
} as const;

export const CAI_EMBLEM_STATE_TRANSFORMS: Record<AskCaiEmblemState, CaiEmblemTransform> = {
  waiting: {
    reticleScale: 1,
    reticleOpacity: 0.34,
    reticleRotationDeg: 0,
    crescentShiftX: 0,
    crescentShiftY: 0,
    wedgeShiftY: 0,
    nodeShiftX: 0,
    nodeShiftY: 0,
    stemShiftX: 0,
  },
  reading: {
    reticleScale: 0.91,
    reticleOpacity: 0.62,
    reticleRotationDeg: -12,
    crescentShiftX: 5,
    crescentShiftY: 2,
    wedgeShiftY: -2,
    nodeShiftX: -6,
    nodeShiftY: 4,
    stemShiftX: -5,
  },
  thinking: {
    reticleScale: 1.03,
    reticleOpacity: 0.78,
    reticleRotationDeg: 180,
    crescentShiftX: 1,
    crescentShiftY: 0,
    wedgeShiftY: 0,
    nodeShiftX: 0,
    nodeShiftY: -2,
    stemShiftX: 0,
  },
  writing: {
    reticleScale: 1.08,
    reticleOpacity: 0.88,
    reticleRotationDeg: 360,
    crescentShiftX: -4,
    crescentShiftY: -2,
    wedgeShiftY: -3,
    nodeShiftX: 6,
    nodeShiftY: -5,
    stemShiftX: 4,
  },
};

export const ASK_CAI_STATE_LABELS: Record<AskCaiEmblemState, string> = {
  waiting: "Waiting",
  reading: "Reading",
  thinking: "Thinking",
  writing: "Writing",
};

const emptySubscribe = () => () => {};
const subscribeVisibility = (onChange: () => void) => {
  if (typeof document === "undefined") return () => {};
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};
const getTabHidden = () => (typeof document === "undefined" ? false : document.hidden);
const getTabHiddenServer = () => false;

interface CaiEmblemChoreographyProps {
  state: AskCaiEmblemState;
  size?: number;
  showLabel?: boolean;
  className?: string;
}

export function CaiEmblemChoreography({
  state,
  size = 44,
  showLabel = false,
  className = "",
}: CaiEmblemChoreographyProps) {
  const reduced = useReducedMotion();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const tabHidden = useSyncExternalStore(
    subscribeVisibility,
    getTabHidden,
    getTabHiddenServer
  );

  const isReduced = mounted && Boolean(reduced);
  const pose = CAI_EMBLEM_STATE_TRANSFORMS[state];

  const transitionTiming =
    state === "thinking"
      ? "transform 780ms cubic-bezier(0.83, 0, 0.17, 1), opacity 320ms ease"
      : state === "reading"
        ? "transform 180ms cubic-bezier(0.16, 1, 0.3, 1), opacity 180ms ease"
        : state === "writing"
          ? "transform 420ms cubic-bezier(0.16, 1, 0.3, 1), opacity 300ms ease"
          : "transform 520ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease";

  const partStyle = (x: number, y: number) =>
    isReduced
      ? undefined
      : {
          transform: `translate3d(${x}px, ${y}px, 0)`,
          transition: transitionTiming,
        };

  const reticleStyle = isReduced
    ? { opacity: pose.reticleOpacity }
    : {
        transformOrigin: `${CAI_EMBLEM_GEOMETRY.centerX}px ${CAI_EMBLEM_GEOMETRY.centerY}px`,
        transform: `rotate(${pose.reticleRotationDeg}deg) scale(${pose.reticleScale})`,
        opacity: pose.reticleOpacity,
        transition: transitionTiming,
        animationPlayState: tabHidden ? ("paused" as const) : ("running" as const),
      };

  const ringClass =
    !isReduced && !tabHidden && state === "waiting" ? "animate-eclipse-breathe" : "";

  return (
    <div
      className={`inline-flex items-center gap-2.5 ${className}`.trim()}
      data-emblem-state={state}
      data-motion-paused={tabHidden || isReduced ? "true" : "false"}
    >
      <svg
        width={size}
        height={Math.round((size * 200) / 240)}
        viewBox={CAI_EMBLEM_GEOMETRY.viewBox}
        role="img"
        aria-label={`CAI Observatory emblem: ${ASK_CAI_STATE_LABELS[state]}`}
        className="shrink-0 overflow-visible"
      >
        <g style={reticleStyle} className={ringClass}>
          <circle
            cx={CAI_EMBLEM_GEOMETRY.centerX}
            cy={CAI_EMBLEM_GEOMETRY.centerY}
            r={CAI_EMBLEM_GEOMETRY.reticleRadius}
            fill="none"
            stroke="var(--color-gold-400)"
            strokeWidth="1.5"
            strokeDasharray="6 7"
          />
          <circle
            cx={CAI_EMBLEM_GEOMETRY.centerX + CAI_EMBLEM_GEOMETRY.reticleRadius}
            cy={CAI_EMBLEM_GEOMETRY.centerY}
            r="3.2"
            fill="var(--color-gold-400)"
          />
        </g>

        <path
          d={CAI_EMBLEM_GEOMETRY.crescentPath}
          fill="var(--color-cobalt-500)"
          style={partStyle(pose.crescentShiftX, pose.crescentShiftY)}
        />

        <path
          d={CAI_EMBLEM_GEOMETRY.wedgePath}
          fill="var(--color-gold-500)"
          style={partStyle(0, pose.wedgeShiftY)}
        />

        <rect
          x={CAI_EMBLEM_GEOMETRY.nodeRect.x}
          y={CAI_EMBLEM_GEOMETRY.nodeRect.y}
          width={CAI_EMBLEM_GEOMETRY.nodeRect.width}
          height={CAI_EMBLEM_GEOMETRY.nodeRect.height}
          fill="var(--color-gold-400)"
          style={partStyle(pose.nodeShiftX, pose.nodeShiftY)}
        />

        <rect
          x={CAI_EMBLEM_GEOMETRY.stemRect.x}
          y={CAI_EMBLEM_GEOMETRY.stemRect.y}
          width={CAI_EMBLEM_GEOMETRY.stemRect.width}
          height={CAI_EMBLEM_GEOMETRY.stemRect.height}
          fill="var(--color-gold-500)"
          style={partStyle(pose.stemShiftX, 0)}
        />
      </svg>

      {showLabel && (
        <span className="font-mono text-[11px] font-medium tracking-[0.08em] text-gold-400 uppercase">
          {ASK_CAI_STATE_LABELS[state]}
        </span>
      )}
    </div>
  );
}
