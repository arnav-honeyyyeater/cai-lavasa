# Centre for Artificial Intelligence (CAI Lavasa) - Product Truth

The Centre for Artificial Intelligence (CAI) at CHRIST (Deemed to be University), Pune Lavasa Campus builds an institutional digital platform connecting students, faculty mentors, research committees, event photography, and automated Instagram dispatches.

## Architectural & Content Standards

1. **Truthful Campus Content**:
   - **Never invent** event dates, student headcounts, benchmark metrics, faculty bios, or AI-generated portraits.
   - All faculty portraits come strictly from official CHRIST University records (`Dr. Vandana Yadav`, `Dr. Alwin Joseph`).
   - Unphotographed student members use deterministic geometric constellation monograms (`src/components/ui/constellation.ts`) until individual portraits are uploaded via `/admin`.
2. **Continuous Eclipse-to-Daylight Editorial Architecture**:
   - **Act I (Midnight Sky)**: 4-phase seamless WebGL-to-DOM Solar Eclipse intro (`christ-crest-seal.png` eclipsed by the refined `cai-eclipse-emblem.webp` medallion) cross-dissolving directly into a centered Totality Observatory Hero (rotating SVG orbital ring, 6 directional photo-wipe links, liquid-sweep CTAs) and ScrollTrigger-scrubbed Stage 2 lower horizon (dashed orbit with 5 pulsing `+` strategic pillar hotspots and `ScrambleText` mission reveal).
   - **Act I -> Act II Horizon Dome**: Curved Planetary Daylight Dome scrubbing smoothly from Midnight Sky into architectural alabaster Daylight surfaces.
   - **Act II (Daylight Flow)**: Logical institutional order (`Committees -> Field Gallery -> News & Instagram Physics -> Faculty Mentors -> People Builders Strip -> Join & Newsletter Hub -> Night Observatory Footer`), preserving contrast and `prefers-reduced-motion` accessibility across every animation.
3. **Seven Committees (Seeded Roster & Intake)**:
   - `T2I` (Text-to-Image / Media & Graphics), `NPU` (NPU / R&D), `AGI` (AGI / General), `NLG` (NLG / Newsletter), `FIN` (Finance), `RAG` (RAG / Documentation), and `EVT` (Event Planning).
   - Seeded student members (`12` confirmed builders/coordinators) default to `Unassigned` so committee leads and administrators assign committees directly in `/admin -> Team & Faculty`.
4. **Member Registration & CHRIST Correspondence**:
   - Public intake at `/register` accepts student details and committee preferences, stores extensible `answers` JSONB for future screening questions, assigns a `CAI-YYYY-XXXX` reference ID, and triggers confirmation email via `ai.lavasa@christuniversity.in`.
   - `/admin -> Registrations` lets root administrators review, filter, export CSV, update statuses, or click **Approve & Add to Team**.
5. **Instagram Auto-Sync & Editorial Security**:
   - Automated ingestion from `@cai.christlavasa` (`src/lib/instagram-sync.ts`) deduplicates by shortcode and supports Meta Graph API, feed bridge JSON, and admin manual triggers.
   - Public pages never link to `/admin`, contain zero em-dashes, and use CSS custom properties from `src/app/globals.css` rather than raw hex literals in TSX.
