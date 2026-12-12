"use client";

import { useRef } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowUpRight, EnvelopeSimple, InstagramLogo, Sparkle } from "@phosphor-icons/react";
import { SITE_INFO } from "@/content/site";

export function SiteFooter({ onReplayEclipse }: { onReplayEclipse?: () => void }) {
  const footerRef = useRef<HTMLElement | null>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ["start end", "end end"],
  });
  const wordmarkY = useTransform(scrollYProgress, [0, 1], reduced ? [0, 0] : [-24, 12]);

  return (
    <footer
      ref={footerRef}
      data-theme="night"
      className="overflow-hidden border-t border-ink-light/10 bg-night-950 pt-16 pb-10 text-ink-light"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
        <div className="grid grid-cols-1 gap-10 border-b border-ink-light/12 pb-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/christ-crest-seal.png"
                alt="CHRIST University official crest"
                className="h-11 w-11 rounded-full bg-day-white p-0.5 object-contain"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/cai-emblem.svg"
                alt="Centre for AI emblem"
                className="h-11 w-11 object-contain"
              />
            </div>
            <p className="mt-5 max-w-[46ch] text-sm leading-relaxed text-ink-light-muted">
              {SITE_INFO.address}.
            </p>
            <p className="mt-2 font-mono text-xs text-gold-400">{SITE_INFO.tagline}</p>
          </div>

          <div className="md:col-span-3">
            <p className="font-mono text-xs tracking-[0.06em] text-gold-400 uppercase">
              Directory
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-ink-light/85">
              <li>
                <Link href="/register" className="hover:text-gold-400">
                  Member Registration
                </Link>
              </li>
              <li>
                <Link href="/#committees" className="hover:text-gold-400">
                  Committees
                </Link>
              </li>
              <li>
                <Link href="/news" className="hover:text-gold-400">
                  News & Dispatches
                </Link>
              </li>
              <li>
                <Link href="/#events" className="hover:text-gold-400">
                  Field Notes Gallery
                </Link>
              </li>
              <li>
                <Link href="/team" className="hover:text-gold-400">
                  People & Faculty
                </Link>
              </li>
              <li>
                <Link href="/newsletter" className="hover:text-gold-400">
                  Newsletter Archive
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="font-mono text-xs tracking-[0.06em] text-gold-400 uppercase">
              Connect
            </p>
            <div className="mt-4 flex flex-col items-start gap-3 text-sm">
              <a
                href={`mailto:${SITE_INFO.email}`}
                className="inline-flex items-center gap-2 text-ink-light/90 hover:text-gold-400"
              >
                <EnvelopeSimple size={16} weight="bold" />
                {SITE_INFO.email}
              </a>
              <a
                href={SITE_INFO.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-ink-light/90 hover:text-gold-400"
              >
                <InstagramLogo size={16} weight="bold" />
                Instagram {SITE_INFO.instagramHandle}
                <ArrowUpRight size={14} weight="bold" />
              </a>
              <a
                href={SITE_INFO.christLavasaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-ink-light/90 hover:text-gold-400"
              >
                CHRIST Pune Lavasa Campus
                <ArrowUpRight size={14} weight="bold" />
              </a>
              <a
                href={SITE_INFO.christBangaloreCaiUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-ink-light/90 hover:text-gold-400"
              >
                CHRIST Bangalore Centre for AI
                <ArrowUpRight size={14} weight="bold" />
              </a>
              {onReplayEclipse && (
                <button
                  type="button"
                  onClick={onReplayEclipse}
                  className="btn-sweep group mt-2 inline-flex cursor-pointer items-center gap-2 rounded-[2px] border border-ink-light/20 px-4 py-2 font-mono text-xs text-ink-light/90 transition-colors hover:border-gold-400 hover:text-gold-400"
                >
                  <Sparkle
                    size={14}
                    weight="fill"
                    className="relative z-10 transition-transform duration-500 group-hover:rotate-90"
                  />
                  <span className="relative z-10">Replay eclipse intro</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="pt-8">
          <motion.p
            style={{ y: wordmarkY }}
            aria-hidden="true"
            className="select-none text-[14vw] font-extrabold leading-[0.86] tracking-tight text-ink-light/[0.07] uppercase sm:text-[10.5vw]"
          >
            CAI LAVASA
          </motion.p>
          <div className="mt-4 flex flex-col justify-between gap-2 font-mono text-xs text-ink-light-muted sm:flex-row">
            <span>
              {new Date().getFullYear()} Centre for Artificial Intelligence, CHRIST Pune Lavasa
            </span>
            <span>{SITE_INFO.vision}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
