"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { EASE_OUT } from "@/lib/intro-phase";

interface ScrollRevealProps {
  children: ReactNode;
  variant?: "rise" | "clip-up";
  delay?: number;
  className?: string;
}

export function ScrollReveal({
  children,
  variant = "rise",
  delay = 0,
  className = "",
}: ScrollRevealProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  const initial =
    variant === "clip-up"
      ? { opacity: 0, y: 20, clipPath: "inset(14% 0% 0% 0%)" }
      : { opacity: 0, y: 28 };

  const visible =
    variant === "clip-up"
      ? { opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0%)" }
      : { opacity: 1, y: 0 };

  return (
    <motion.div
      initial={initial}
      whileInView={visible}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.82, delay, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
