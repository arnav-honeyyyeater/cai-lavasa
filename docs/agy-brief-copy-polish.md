# Brief for Antigravity (agy): Polish the redesigned-copy hero design

You are working in repo C:/Code-projects/cei-lavasa (Windows). Read docs/MEMORY.md (latest bullets) and DEPLOY.md first — they document the architecture and redeploy recipe. Then execute this task fully and verify with screenshots before finishing.

## What this site is

- LIVE site: https://cai-lavasa.vercel.app (alias of https://cei-lavasa.vercel.app) — Centre for Artificial Intelligence, CHRIST (Deemed to be University) Pune Lavasa.
- It serves a **static edited copy** of a reference site (not the src/ Next app — do NOT touch src/, supabase/, or admin logic).
- Editable source: `redesign-stage/reference-copy/` (gitignored). Deploy tree mirror: `C:/Users/honey/AppData/Local/hermes/cache/scratch/cai-copy-deploy/public/` — **every change must be mirrored into both trees**.
- Local preview: `python redesign-stage/reference-copy/serve.py` serves port 3001.
- Screenshots: Chrome Beta at `C:/Program Files/Google/Chrome Beta/Application/chrome.exe` (headless: --headless=new --screenshot=<path> --window-size=1440,900 <url>). Evidence of current defects: qa/restore-cai-home.png and qa/live3-home2.png in repo root qa/.

## Owner verdict

"Design still sucks." Honey wants professional polish. Fix these hero defects (verified by screenshot critique):

1. **Crescent slivers behind the disc** at ~2, 3 and 6 o'clock — offset decorative circular layers peek out, breaking the disc edge and tick ring. Remove/hide/clip them so the disc edge is a perfect clean circle. (A previous JS attempt `fixDiscSlivers` in cai-overrides.js did not catch them — inspect the actual DOM to find what renders those layers.)
2. **Flat disc** — solid fill, hard edge, no depth/glow. Add subtle radial shading, inner shadow and soft outer glow via CSS so it reads premium. Gold tick ring must stay crisp and unbroken.
3. **Side labels straddle the disc edge mid-word** (THE CENTRE / OBJECTIVES / VISIT US left; EVENTS / EDUCATION / COLLABORATIONS right), collide with gold ticks, hairlines cross the disc arbitrarily. Reposition so labels sit fully readable (outside the disc with clean alignment, or fully inside with padding), zero tick collisions, hairlines end cleanly. They must remain working links to their sections/pages.
4. **Ring text uneven** — large gap top-right, letter spacing inconsistent, bottom inverted hard to read. Even out spacing (textLength/letter-spacing), keep the slow rotation and legible size.
5. **Motto `[ EXCELLENCE AND SERVICE ]`** under the disc is tiny and low-contrast — raise size/contrast to readable.
6. **Header defects**: globe icon near-invisible (raise contrast), hamburger line cropped at right edge (fix padding so nothing crops at 1440px or 390px), mini-logo corner brackets cropped at top-left (fix position/padding).
7. **ADMIN pill** floating isolated bottom-right — keep it functional (links to /admin) but restyle/reposition so it looks integrated and intentional, not a leaked debug button. Keep it discoverable.
8. **Transitions** — page navigation via side labels and hero entrance must be smooth with no flashes, jumps or stuck states. Test by clicking labels in the browser.
9. **Mobile 390px** — disc fits width, labels stack cleanly with no overlap/clipping (a CSS/JS mobile fit already exists in cai-overrides — preserve or improve it).

## Constraints (hard)

- Edit ONLY: `cai-overrides.js`, `cai-overrides.css` in both trees; plus small, documented, targeted patches inside `_next/static/chunks/*.js` only if a defect cannot be fixed from overrides (name every chunk patch in your final report). Prefer overrides.
- Do NOT rebuild or rewrite the site. Do NOT touch src/ (Next app), supabase/, admin.html behaviour, or translation content values.
- Do NOT invent text, dates, stats or partners. All copy stays sourced from the centre objectives already in the copy.
- Preserve: ADMIN link to /admin, newsletter band, hidden countdown behaviour, mobile disc-fit, per-locale titles, map-section handling — do not regress earlier fixes (check cai-overrides.js history in MEMORY.md).
- Honour prefers-reduced-motion already present in overrides.

## Verify + ship (required)

1. Before/after screenshots (desktop 1440x900 AND mobile 390x844) saved as qa/agy-hero-before.png, qa/agy-hero-after.png, qa/agy-hero-mobile-after.png using Chrome Beta headless against the local server (port 3001) or live URL.
2. Click-test at least two side labels (e.g. EVENTS, THE CENTRE) and confirm navigation lands correctly with no visual breakage.
3. Sync both trees, then redeploy from the deploy tree:
   `rm -rf .vercel/output && vercel build --yes --prod && vercel deploy --prebuilt --prod`
   (That tree is linked to the cei-lavasa Vercel project; cai-lavasa.vercel.app is an alias domain on it.)
4. curl https://cai-lavasa.vercel.app/ and https://cei-lavasa.vercel.app/ — both must be 200. Re-screenshot the live cai URL after deploy.
5. Append a dated bullet to docs/MEMORY.md describing exactly what you changed, and commit tracked files you changed (docs/MEMORY.md; reference-copy is gitignored so its edits live on disk only — say so in your report). Never commit .supabase-secrets.local.txt or any key.

## Final report (your stdout)

List per defect 1-9: what you changed and in which file(s)/which tree, screenshot paths proving it, deploy result (both URLs), and anything you could not fix with the reason. Be factual; if something remains imperfect, say so plainly.
