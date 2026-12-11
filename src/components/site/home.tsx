"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeroDisc } from "./disc";
import { NAV } from "./nav";
import { HeroStars } from "./shell";
import { EventList, GalleryGrid, Newsletter, NewsList, RecordedEvents } from "./sections";
import { useCentre } from "./provider";

const LEFT = NAV.slice(0, 3);
const RIGHT = NAV.slice(3);

export function HomePage() {
  const { rows, photos, contentError } = useCentre();
  const path = usePathname();
  return (
    <>
      <section className="hero" aria-labelledby="hero-title">
        <HeroStars />
        <div className="hero-copy">
          <p className="eyebrow">CHRIST (Deemed to be University) · Pune Lavasa</p>
          <h1 id="hero-title">Centre for<br />Artificial Intelligence</h1>
          <p className="mission">Transforming university education through the responsible use of AI.</p>
        </div>
        <div className="hero-stage">
          <nav className="side-nav side-nav--left" aria-label="The Centre">
            {LEFT.map((item) => (
              <Link key={item.href} href={item.href} aria-current={path === item.href ? "page" : undefined}>{item.label}</Link>
            ))}
          </nav>
          <HeroDisc />
          <nav className="side-nav side-nav--right" aria-label="Programmes">
            {RIGHT.map((item) => (
              <Link key={item.href} href={item.href} aria-current={path === item.href ? "page" : undefined}>{item.label}</Link>
            ))}
          </nav>
        </div>
        <div className="motto">
          <span className="motto-rule" aria-hidden="true"><i /></span>
          <p>[ Excellence and Service ]</p>
        </div>
        <nav className="hero-mobile-nav" aria-label="Primary">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}>{item.label}</Link>
          ))}
        </nav>
        <div className="hero-actions">
          <Link href="/the-centre" className="btn btn-gold">The Centre</Link>
          <Link href="/events" className="btn btn-line">Events</Link>
        </div>
      </section>

      <section className="band">
        <div className="band-inner">
          <p className="eyebrow">One centre</p>
          <h2>Three objectives</h2>
          <ol className="obj-index">
            <li>
              <span>01</span>
              <div>
                <h3>Interdisciplinary innovation</h3>
                <p>Advanced research, industry collaboration, and socially relevant AI solutions.</p>
              </div>
            </li>
            <li>
              <span>02</span>
              <div>
                <h3>Future-ready competence</h3>
                <p>Experiential learning and practical exposure for students and professionals.</p>
              </div>
            </li>
            <li>
              <span>03</span>
              <div>
                <h3>Transformative collaboration</h3>
                <p>Work with academia, industry, and institutions beyond the campus.</p>
              </div>
            </li>
          </ol>
          <Link href="/objectives" className="text-link">Read the objectives</Link>
        </div>
      </section>

      <section className="block">
        <div className="section-head">
          <div>
            <p className="eyebrow">Calendar</p>
            <h2>What comes next</h2>
          </div>
          <Link href="/events" className="text-link">Full calendar</Link>
        </div>
        <p className="lede">Dates appear only after the Centre confirms them. Until then, each programme stays marked to be announced.</p>
        {contentError && <p role="status" className="form-error">{contentError}</p>}
        <EventList rows={rows.slice(0, 3)} />
      </section>

      <section className="block">
        <div className="section-head">
          <div>
            <p className="eyebrow">Archive</p>
            <h2>From the sessions</h2>
          </div>
          <Link href="/gallery" className="text-link">Open the gallery</Link>
        </div>
        <p className="lede">Photographs from the Centre’s VidyalAI awareness sessions, 26–27 November 2026.</p>
        <GalleryGrid photos={photos} limit={4} />
      </section>

      <RecordedEvents />

      <Newsletter />
      <NewsList />
    </>
  );
}
