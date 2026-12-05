# Working on TheDeltaCorp

## Purpose and scope

TheDeltaCorp is a three-person software studio building focused utilities. This repository contains its public, buildless landing page. Keep the content grounded in the studio's supplied facts: Harsh works on backend and infrastructure, Pranav on product and design, and Ashmit on growth and operations.

## Design

- Keep the reference's quiet full-page grid, with modest differences in spacing and proportions. The latest clarification replaces the stepped-frame interpretation. Use one stationary viewport in enhanced mode.
- Four vertical and four horizontal SVG rules reshape between home, work, studio, and contact. Keep each axis ordered and align content to the resulting cells.
- Use the geometric trace `assets/logo.svg` beside the self-hosted Instrument Serif Italic wordmark. Preserve the supplied `assets/logo.png` unchanged as its source. Keep the silhouette, seams, and central rotated rectangular aperture. Do not restore the delta definition, kickers, invented metaphors, decorative artwork, or team symbols.
- Keep only functional navigation, factual studio copy, contact actions, and supplied project work. Work contains Hacko (`https://hacko.in/`), Ad Aangan (`https://ad-aangan.in/`), and Samcon (`https://samcon-two.vercel.app/`). Add further project names, claims, or links only when supplied and verified. Do not infer studio roles, client relationships, or results from a site's content.
- A project card expands from its grid cell into a gallery within the Work grid. Use curated screenshots and available real demo recordings. Samcon uses its footer screenshot as the cover and its product hover showcase for the requested recording. Keep ordinary live-site links as the JavaScript-free fallback.
- Ad Aangan's supplied homepage occupies the larger desktop cell. Hacko uses its supplied opening screen as the cover. Images fill each project card, with only a small overlaid project name and no separate caption or domain bar. Apply the same image-first treatment on mobile. Galleries display the complete supplied screenshots; Ad Aangan's homepage is first, followed by its welcome screen and footer. Use the saved Samcon demo; no Hacko or Ad Aangan recordings are available.
- Keep the off-white background, dark typography, and generous whitespace. Use paper `#f2f2ee`, ink `#20201e`, muted text `#646460`, rules `#d2d2cc`, and cobalt accent `#294ecc`. Every visible element needs a content or interaction purpose.
- The opening draws four thin paper-white lines inward from the screen edges along the inner logo seams, followed by the central rectangle on solid black. Use flat monochrome styling with sharp miter corners and no blue tint. Keep the outer triangle absent from the intro. Four shutters must follow those seams and carry their matching lines outward. Expand the reveal from the central rectangle. Replay on every full reload, including non-home hashes and restored scroll positions, without changing the destination or scroll. Fresh home visits at the top also play; fresh deep links and restored non-reload visits bypass it. Keep it brief, dismissible through native input, and absent for reduced motion, hidden documents, and natural-flow fallbacks. Do not display a Skip intro button.
- Support narrow mobile screens and large desktop screens without horizontal overflow.

## Implementation and accessibility

- Prefer semantic HTML, CSS, and small native JavaScript modules. Do not add a framework, build pipeline, or CDN dependency without a concrete need.
- Default HTML must use natural document flow. Enhance only at widths of at least 320px and heights of at least 620px, with no reduced-motion preference.
- Enhanced mode uses four absolute scenes in one sticky viewport and a `400svh` main scroll range. Native page scroll drives scene progress; do not intercept wheel or touch scrolling.
- Fade outgoing content away completely, move the grid only while content is absent, then introduce the next scene after the rules settle. Keep scene containers stationary. Animate letters and words over short local offsets: text exits upward and enters from just below when scrolling down, retracing when scrolling up. Keep the blank interval and prevent overlapping scenes.
- Center text groups within their grid cells. Keep home, studio, and contact groups centered on mobile; project cards use full-area images and small name overlays. Preserve natural document flow in fallback layouts.
- Do not capture further project screenshots or recordings; the owner will provide replacement media.
- The persistent logo is navigation chrome and an exception to the scene-content blank interval. Move it from the home wordmark to the top-left grid position during the first 35–65% grid transition; follow later grid geometry and retrace the path on reverse scroll. Preserve a 44px Home target.
- The intro must not intercept native input. Dismiss it on input, external focus, navigation, resize, motion-preference changes, or page hiding. Keep a 3.9-second failure deadline and clean up temporary listeners and artwork. Do not suppress replay through session storage or previous playback history. Let initial page and scroll restoration settle before playback so startup events do not cancel a reload opening. Precompute viewport geometry and use one shared smooth timing curve for the 2-second opening after the 1.25-second drawing and hold.
- Mark inactive scenes `inert` and `aria-hidden`. A scene becomes interactive only when its opacity exceeds `.5`; handle focus before hiding a focused scene.
- Map header anchors to scene positions, preserve hash deep links, and manage keyboard focus. Keep page content usable if JavaScript fails.
- Use real links and buttons, visible keyboard focus, meaningful labels, and sensible heading order. Keep touch targets comfortable.
- Use a native gallery dialog with visible Close, Escape handling, focus containment, and opener focus return. Keep controls inactive while the card expands. Pause video when hidden; release it when changing media or closing. Reduced motion disables expansion and autoplay. Close the gallery when Work becomes inactive and recalculate its bounds on resize without reloading selected media.
- Reduced-motion, narrow, and short viewports use natural document flow. Avoid forced smooth scrolling for visitors requesting reduced motion.
- Recalculate viewport-dependent geometry on resize. Avoid unnecessary work when the page is hidden and keep scroll work lightweight.
- Keep credentials, local environment files, browser state, temporary recordings, and QA screenshots out of version control. User-requested curated project screenshots and real demo clips are publication assets and may be tracked under `assets/work/`. Do not configure a video path until its recording exists.

## Local verification

From the repository root, serve the page with:

```sh
python -m http.server 4173
```

Open `http://localhost:4173` and check stationary scene transitions, all three project covers and expanding galleries, team content, navigation, hash deep links, and contact actions. Check image selection, available video playback, Close/Escape focus return, resize, hidden-page pause, desktop and mobile layouts, reduced motion, natural-flow fallbacks, console errors, and missing assets when browser tooling is available. Report verification limits and recordings still pending honestly.

Check JavaScript syntax after edits:

```sh
node --check js/main.js
```

Run the same syntax check for other JavaScript files that changed, including `js/brand-math.js`, `js/intro.js`, `js/intro-math.js`, `js/intro-art.js`, and `js/projects.js`, `node scripts/check-site.mjs`, and `node --test tests/*.test.mjs`. Scene tests must protect the blank transition interval and prevent overlapping visible content. Logo tests must cover grid alignment, viewport bounds, and reverse travel. Intro tests must cover eligibility, repeated reload playback, initial restoration, cancellation, focus, ignored legacy playback history, and cleanup after failures. Geometry tests must protect the logo seam partitions, outward normal travel, and full viewport coverage. Gallery tests must protect frame bounds, interrupted animation, focus, media selection, resize, reduced motion, and playback cleanup. Add tests for meaningful behavior; avoid tests that merely repeat markup.

## Branches, commits, and pull requests

- Use focused `codex/` branches and conventional commit messages, such as `feat:`, `fix:`, `docs:`, and `refactor:`.
- Each commit must represent a meaningful, reviewable change. Never create empty commits or split trivial edits solely to inflate activity.
- Preserve existing history. Do not rewrite unrelated commits or force-push.
- Use a pull request for each coherent branch, summarize the resulting behavior and actual validation, and merge after the relevant checks pass. Prefer merge commits when preserving branch boundaries is requested.
- Do not claim a remote push, PR, check, or merge succeeded without confirming its result. If remote access fails, retain completed local work and report the exact limitation.
- Use actual author and committer dates by default. Override dates only when the user explicitly authorizes it; never infer permission from a contribution graph or this file. The user authorized retrospective dating for this redesign. Its follow-ups continue on September 1–2, 2026, previously verified empty contribution dates after the first redesign's August dates. This records the current workflow and does not authorize backdating unrelated future work. Preserve the actual December 4, 2026 implementation date in the documentation.
- PR creation and merge timestamps are controlled by the hosting service. Do not claim that changing Git commit dates changes those timestamps.
