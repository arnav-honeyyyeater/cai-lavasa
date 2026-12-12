import Link from "next/link";
import type { ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "text";
type ButtonTone = "night" | "day";

interface BaseProps {
  variant?: ButtonVariant;
  tone?: ButtonTone;
  className?: string;
  children: ReactNode;
}

interface LinkButtonProps extends BaseProps {
  href: string;
  external?: boolean;
  onClick?: never;
  type?: never;
  disabled?: never;
}

interface NativeButtonProps extends BaseProps {
  href?: never;
  external?: never;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}

const TEXT_MAP: Record<ButtonTone, string> = {
  night:
    "bg-transparent text-gold-400 border-b border-gold-400/40 px-0 py-1 hover:border-gold-400 focus-visible:outline-gold-400",
  day: "bg-transparent text-gold-700 border-b border-gold-700/40 px-0 py-1 hover:border-gold-700 focus-visible:outline-cobalt-500",
};

export function Button({
  variant = "primary",
  tone = "night",
  className = "",
  children,
  ...rest
}: LinkButtonProps | NativeButtonProps) {
  const isText = variant === "text";

  const base = isText
    ? `inline-flex items-center gap-2 whitespace-nowrap text-xs font-semibold tracking-[0.08em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 ${TEXT_MAP[tone]}`
    : `btn-eclipse inline-flex h-11 items-center justify-center whitespace-nowrap rounded-[2px] px-5 text-xs font-semibold tracking-[0.08em] uppercase focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-55 ${
        tone === "day" ? "focus-visible:outline-cobalt-500" : "focus-visible:outline-gold-400"
      }`;

  const classes = `${base} ${className}`.trim();

  const inner = isText ? (
    children
  ) : (
    <>
      <span className="be-sweep" aria-hidden="true" />
      <span className="be-label relative z-10 inline-flex items-center gap-2">{children}</span>
    </>
  );

  if ("href" in rest && rest.href) {
    if (rest.external) {
      return (
        <a
          href={rest.href}
          target="_blank"
          rel="noopener noreferrer"
          data-tone={isText ? undefined : tone}
          data-variant={isText ? undefined : variant}
          className={classes}
        >
          {inner}
        </a>
      );
    }
    return (
      <Link
        href={rest.href}
        data-tone={isText ? undefined : tone}
        data-variant={isText ? undefined : variant}
        className={classes}
      >
        {inner}
      </Link>
    );
  }

  return (
    <button
      type={rest.type ?? "button"}
      onClick={rest.onClick}
      disabled={rest.disabled}
      data-tone={isText ? undefined : tone}
      data-variant={isText ? undefined : variant}
      className={`cursor-pointer ${classes}`}
    >
      {inner}
    </button>
  );
}
