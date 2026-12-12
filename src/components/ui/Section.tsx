import type { ReactNode } from "react";

interface SectionProps {
  id?: string;
  theme: "night" | "day";
  surface?: "base" | "raised";
  horizonTransition?: boolean;
  className?: string;
  children: ReactNode;
}

export function Section({
  id,
  theme,
  surface = "base",
  horizonTransition = false,
  className = "",
  children,
}: SectionProps) {
  const bg =
    theme === "night"
      ? surface === "raised"
        ? "bg-night-900 text-ink-light"
        : "bg-night-950 text-ink-light"
      : surface === "raised"
        ? "bg-day-100 text-ink-dark"
        : "bg-day-50 text-ink-dark";

  return (
    <section
      id={id}
      data-theme={theme}
      className={`relative py-24 sm:py-32 ${bg} ${className}`.trim()}
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">{children}</div>

      {horizonTransition && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold-500 to-transparent"
        >
          <span className="absolute top-1/2 left-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-corona shadow-[0_0_18px_3px_var(--color-gold-400)]" />
        </div>
      )}
    </section>
  );
}
