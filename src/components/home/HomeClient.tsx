"use client";

import { useState, useCallback, useEffect } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { EclipsePreloader } from "@/components/home/EclipsePreloader";
import { HeroOrbGoals, type HeroGoal } from "@/components/home/HeroOrbGoals";
import { AskCaiPromptBar } from "@/components/ask/AskCaiPromptBar";
import { KineticManifesto } from "@/components/home/KineticManifesto";
import {
  EventGallerySection,
  type PublicEventInfo,
  type PublicPhoto,
} from "@/components/home/EventGallerySection";
import { CommitteesSection, type PublicCommittee } from "@/components/home/CommitteesSection";
import { ProjectsSpotlightSection } from "@/components/home/ProjectsSpotlightSection";
import { UpcomingSessionsBand } from "@/components/home/UpcomingSessionsBand";
import { FeaturedAiToolsSection } from "@/components/home/FeaturedAiToolsSection";
import { FallingNewsSection, type PublicNewsItem } from "@/components/home/FallingNewsSection";
import { FacultySketchSection, type FacultyMember } from "@/components/home/FacultySketchSection";
import { TeamPreviewSection } from "@/components/home/TeamPreviewSection";
import { NewsletterSection, type PublicIssue } from "@/components/home/NewsletterSection";
import type { TeamCardMember } from "@/components/team/CadillacTeamGrid";
import type { PublicEventDetail, PublicProjectItem } from "@/lib/public-data";
import { resetIntroPhase } from "@/lib/intro-phase";

interface HomeClientProps {
  goals: HeroGoal[];
  committees: PublicCommittee[];
  news: PublicNewsItem[];
  issues: PublicIssue[];
  photos: PublicPhoto[];
  events: PublicEventInfo[];
  upcomingEvents: PublicEventDetail[];
  featuredProjects: PublicProjectItem[];
  facultySpotlight: FacultyMember[];
  teamPreview: TeamCardMember[];
}

export function HomeClient({
  goals,
  committees,
  news,
  issues,
  photos,
  events,
  upcomingEvents,
  featuredProjects,
  facultySpotlight,
  teamPreview,
}: HomeClientProps) {
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const handleComplete = useCallback(() => {
    setPreloaderDone(true);
    if (!window.location.hash && window.scrollY > 2) {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      window.dispatchEvent(new Event("cai-scroll-top"));
    }
  }, []);

  const handleReplay = useCallback(() => {
    resetIntroPhase();
    setPreloaderDone(false);
    setReplayKey((k) => k + 1);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    window.dispatchEvent(new Event("cai-scroll-top"));
  }, []);

  useEffect(() => {
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    if (!window.location.hash && window.scrollY > 2) {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      window.dispatchEvent(new Event("cai-scroll-top"));
    }
    if (new URLSearchParams(window.location.search).get("replay") === "1") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      handleReplay();
      window.history.replaceState(null, "", "/");
    }
  }, [handleReplay]);

  return (
    <>
      <EclipsePreloader key={replayKey} onComplete={handleComplete} />
      <SiteHeader defaultTheme="night" transparentOnTop syncWithIntro />
      <div
        data-rubberband=""
        className="bg-night-950"
      >
        <main>
          {/* Act I: Seamless Eclipse Intro -> Totality Hero -> 5 Orbital Pillars */}
          <HeroOrbGoals goals={goals} photos={photos} preloaderDone={preloaderDone} />

          {/* Ask CAI Observatory Prompt Bar */}
          <AskCaiPromptBar />

          {/* Act I -> Act II Horizon Dome Transition */}
          <KineticManifesto />

          {/* Act II: Daylight Institutional Chapters */}
          <CommitteesSection committees={committees} />
          <ProjectsSpotlightSection projects={featuredProjects} />
          <UpcomingSessionsBand events={upcomingEvents} />
          <EventGallerySection photos={photos} events={events} />
          <FeaturedAiToolsSection />
          <FallingNewsSection items={news} />
          <FacultySketchSection faculty={facultySpotlight} />
          <TeamPreviewSection members={teamPreview} />
          <NewsletterSection issues={issues} />
        </main>
        <SiteFooter onReplayEclipse={handleReplay} />
      </div>
    </>
  );
}
