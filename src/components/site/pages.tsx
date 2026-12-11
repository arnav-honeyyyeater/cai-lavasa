"use client";

import Link from "next/link";
import { INSTA_URL } from "@/lib/content";
import { MAP_SEARCH, OFFICIAL_CENTRE } from "./nav";
import Image from "next/image";
import { useCentre } from "./provider";
import { EventList, GalleryGrid, PageIntro, RecordedEvents } from "./sections";

export function CentrePage() {
  return (
    <article className="page">
      <PageIntro
        eyebrow="The Centre"
        title="A centre for responsible AI."
        lede="The Centre for Artificial Intelligence at CHRIST (Deemed to be University), Pune Lavasa, exists to change how the university teaches, researches and uses artificial intelligence — with Excellence and Service as the standard."
      />
      <div className="prose">
        <p>The Centre is the campus home for responsible AI in university education: research that crosses departments, learning that students can practise, and collaborations that leave the building only when they are real.</p>
        <p>It sits in Block 4, First Floor, Innovation Centre, on the Pune Lavasa campus. That room is a working space for exploration and development, not a showcase with invented partners on the wall.</p>
      </div>
      <ol className="obj-index">
        <li><span>01</span><div><h2>Interdisciplinary innovation</h2><p>Encouraging interdisciplinary innovation through advanced research, industry collaboration, and socially relevant AI solutions.</p></div></li>
        <li><span>02</span><div><h2>Future-ready AI competencies</h2><p>Equipping students and professionals with future-ready AI competencies through experiential learning and practical exposure.</p></div></li>
        <li><span>03</span><div><h2>Transformative collaborations</h2><p>Building meaningful collaborations with academia, industry, and global institutions to drive transformative AI initiatives.</p></div></li>
      </ol>
      <p className="fine"><a href={OFFICIAL_CENTRE} target="_blank" rel="noreferrer">Read the Centre’s page on christuniversity.in</a></p>
      <RecordedEvents />
    </article>
  );
}

export function ObjectivesPage() {
  return (
    <article className="page">
      <PageIntro
        eyebrow="Objectives"
        title="What the Centre is for."
        lede="Three strategic objectives, in the Centre’s own terms. They are the brief for research, teaching and partnership — not a list of dated programmes."
      />
      <ol className="obj-index obj-index--full">
        <li>
          <span>01</span>
          <div>
            <h2>Interdisciplinary innovation</h2>
            <p>Encouraging interdisciplinary innovation through advanced research, industry collaboration, and socially relevant AI solutions.</p>
            <Link href="/collaborations">How collaboration is framed</Link>
          </div>
        </li>
        <li>
          <span>02</span>
          <div>
            <h2>Future-ready AI competencies</h2>
            <p>Equipping students and professionals with future-ready AI competencies through experiential learning and practical exposure.</p>
            <Link href="/education">Education at the Centre</Link>
          </div>
        </li>
        <li>
          <span>03</span>
          <div>
            <h2>Transformative collaborations</h2>
            <p>Building meaningful collaborations with academia, industry, and global institutions to drive transformative AI initiatives.</p>
            <Link href="/collaborations">Collaborations</Link>
          </div>
        </li>
      </ol>
    </article>
  );
}

export function EducationPage() {
  return (
    <article className="page">
      <PageIntro
        eyebrow="Education"
        title="Practice, not a slogan."
        lede="Equipping students and professionals with future-ready AI competencies through experiential learning and practical exposure."
      />
      <div className="prose">
        <p>The Centre’s teaching brief is practical. Students should meet AI tools that belong to their own discipline, and they should also meet the ethical questions those tools raise: privacy, transparency, and accountability.</p>
        <p>The direction set at the Centre’s inauguration was an AI student chapter in every department, sessions on AI ethics, faculty development, and bootcamps. Those are areas of work. Sessions that do not yet have a confirmed date stay on the calendar as to be announced.</p>
      </div>
      <p><Link href="/events" className="btn btn-line">See the calendar</Link></p>
    </article>
  );
}

export function CollaborationsPage() {
  return (
    <article className="page">
      <PageIntro
        eyebrow="Collaborations"
        title="Named when they are real."
        lede="Building meaningful collaborations with academia, industry, and global institutions to drive transformative AI initiatives."
      />
      <div className="prose">
        <p>The Centre’s third objective is partnership: research with other disciplines, work with industry, and relationships with institutions beyond Lavasa. A partner appears on this site when the Centre confirms the relationship. There is no placeholder row of logos.</p>
        <p>Outreach already on record includes the VidyalAI awareness sessions with schools in November 2026. Further collaborations will be added with the same standard: a name, a purpose, and no invented scale.</p>
      </div>
      <p className="fine">For a conversation about working with the Centre, write via the official page or Instagram.</p>
      <p><a className="btn btn-line" href={INSTA_URL} target="_blank" rel="noreferrer">@cai.christlavasa</a></p>
    </article>
  );
}

export function VisitPage() {
  return (
    <article className="page">
      <PageIntro
        eyebrow="Visit us"
        title="Block 4, Innovation Centre."
        lede="The Centre for Artificial Intelligence is on the first floor of Block 4, Innovation Centre, CHRIST (Deemed to be University), Pune Lavasa Campus."
      />
      <div className="visit-card">
        <p>CHRIST (Deemed to be University)</p>
        <p>Pune Lavasa Campus</p>
        <p>Block 4 · First Floor · Innovation Centre</p>
        <a href={MAP_SEARCH} target="_blank" rel="noreferrer">Find the campus</a>
      </div>
      <div className="prose">
        <p>Visits and public sessions are scheduled by the Centre. If a date is not on the events calendar, it has not been announced. Follow @cai.christlavasa for the notice, then look for the date here.</p>
      </div>
    </article>
  );
}

export function EventsPage() {
  const { rows, contentError } = useCentre();
  return (
    <article className="page">
      <PageIntro
        eyebrow="Events"
        title="The calendar is honest."
        lede="Talks, chapters, ideathons and outreach. A date is shown only after the Centre confirms it. Everything else is marked to be announced."
      />
      {contentError && <p role="status" className="form-error">{contentError}</p>}
      <EventList rows={rows} filterable />
      <RecordedEvents />
    </article>
  );
}

export function GalleryPage() {
  const { photos, social } = useCentre();
  return (
    <article className="page">
      <PageIntro
        eyebrow="Gallery"
        title="Sessions, not stock."
        lede="Photographs from the Centre’s own archive. The frames below are from VidyalAI awareness sessions on 26–27 November 2026."
      />
      <GalleryGrid photos={photos} />
      {social.length > 0 && (
        <section className="block">
          <h2>Pinned from Instagram</h2>
          <ul className="gallery-grid">
            {social.map((post) => (
              <li key={post.url}>
                <a href={post.url} target="_blank" rel="noreferrer">
                  {post.imageUrl || photos[0]?.src ? (
                    <Image
                      src={post.imageUrl || photos[0].src}
                      alt={post.caption || "CAI Lavasa post"}
                      width={900}
                      height={900}
                      loading="lazy"
                      sizes="(max-width: 720px) 100vw, (max-width: 1100px) 50vw, 33vw"
                      unoptimized={Boolean(post.imageUrl && !post.imageUrl.startsWith("/"))}
                    />
                  ) : null}
                </a>
                <p>{post.caption || "View the post"}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="fine">More day-of photographs are posted to <a href={INSTA_URL} target="_blank" rel="noreferrer">@cai.christlavasa</a>.</p>
    </article>
  );
}

export function PrivacyPage() {
  return (
    <article className="page">
      <PageIntro
        eyebrow="Privacy"
        title="What this site keeps."
        lede="A short account of the only personal data this website asks for."
      />
      <div className="prose">
        <p>The newsletter form asks for an email address so the Centre can send its dispatch. When online signup is configured, that address is stored in the Centre’s subscriber list. The form uses Cloudflare Turnstile to reject automated signups. You can stop receiving mail by contacting the Centre.</p>
        <p>The public pages do not ask for an account. Admin sign-in is for Centre staff and uses the Centre’s own authentication. It is not a public registration.</p>
        <p>Headlines in “AI, today” are links to MIT Technology Review, TechCrunch and The Verge. Leaving this site for those stories is your choice; their policies apply there.</p>
        <p>Photographs in the gallery are from Centre sessions. They are published as event documentation, without naming students in the captions.</p>
      </div>
    </article>
  );
}
