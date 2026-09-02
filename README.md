# TheDeltaCorp

A buildless landing page for a three-person software studio. Four scenes share one stationary viewport: home, work, studio, and contact. Native scrolling changes the frame geometry and replaces the content rather than moving sections up the screen.

## Preview locally

No package installation or build step is required. From the repository root, run:

```sh
python -m http.server 4173
```

Open [localhost:4173](http://localhost:4173). Serve the files over HTTP so browser JavaScript modules load correctly.

## Files

- `index.html` contains the page structure, studio copy, and project slots.
- `css/style.css` defines the responsive layout, typography, grid, and interaction states.
- `js/main.js` initializes page interactions.
- `js/grid.js` manages the stationary scenes and four vertical/four horizontal SVG rules.
- `js/grid-math.js` supplies bounded interpolation and scroll geometry.
- `js/scene-math.js` defines scene visibility and geometry transition progress.
- `js/brand-math.js` places the persistent logo between its hero and grid positions.
- `js/intro.js` manages the optional opening, cancellation, session memory, and cleanup.
- `js/intro-math.js` derives the opening geometry from the logo's aperture and four seams.
- `js/intro-art.js` builds the SVG curtain and its attached logo pieces.
- `AGENTS.md` describes design, accessibility, verification, and Git workflow expectations.
- `assets/fonts/` contains the self-hosted Instrument Serif Italic wordmark font and its license.
- `assets/logo.png` is the supplied source logo, stored unchanged.
- `assets/logo.svg` is its geometric vector trace, used for the displayed logo.
- `tests/grid-math.test.mjs` protects interpolation and scroll-range edge cases.
- `tests/scene-math.test.mjs` protects scene separation, blank transitions, and point interpolation.
- `tests/grid-layouts.test.mjs` checks the actual desktop/mobile presets for ordered, bounded rules throughout transitions.
- `tests/brand-math.test.mjs` checks the moving logo, grid alignment, viewport bounds, and reversed travel.
- `tests/intro.test.mjs` checks opening eligibility, cancellation, focus, session memory, and failure cleanup.
- `tests/intro-geometry.test.mjs` checks shutter partitions, outward movement, and complete viewport coverage.
- `scripts/check-site.mjs` verifies page anchors, local assets, and module references.
- `docs/design.md` records the clarified design plan and transition phases.

## Adding real projects

The numbered work slots are intentionally empty placeholders. Replace a slot with verified project information when the studio supplies it. Add a link only when its destination exists, and retain the scene layout and accessible reading order.

Do not invent product names, capabilities, results, or decorative artwork to fill an empty slot.

## Verification

Run these checks locally; the GitHub Actions workflow runs them on branches and pull requests:

```sh
node --check js/main.js
node --check js/grid.js
node --check js/grid-math.js
node --check js/scene-math.js
node --check js/brand-math.js
node --check js/intro.js
node --check js/intro-math.js
node --check js/intro-art.js
node scripts/check-site.mjs
node --test tests/*.test.mjs
```

In a browser, check scene changes, keyboard focus, deep links, navigation, contact actions, mobile layouts, and natural-flow fallbacks. Content must remain readable without JavaScript.

Enhanced mode requires a viewport at least 320px wide and 620px high, with no reduced-motion preference. A sticky viewport holds four absolute scenes while a `400svh` main element provides native scroll progress. Outgoing content clears completely before the grid moves; the next content appears only after the rules settle. Inactive scenes are inert and hidden from assistive technology; a scene becomes active only above `.5` opacity. Header anchors map to scene positions and preserve hash navigation.

JavaScript-free, reduced-motion, narrow, and short viewports use normal document flow. Rendering should stop when geometry settles and pause in background tabs.

The palette uses paper `#f2f2ee`, ink `#20201e`, muted text `#646460`, grid rules `#d2d2cc`, and a cobalt accent `#294ecc`. Four lines draw inward from the screen edges along the logo's inner seams, then the central rectangle forms on black. The outer triangle stays absent from the intro. Four shutters separate along those seams, carrying the lines with them. The reveal grows from the rectangle until the whole page is clear. Drawing and holding take 1.25 seconds, followed by a shared 2-second opening with gradual acceleration and deceleration. Geometry is calculated once for the viewport; CSS animates the sequence.

It plays on the first eligible home visit per tab session. Playback memory is versioned so a visitor who saw the earlier opening can see the corrected version once. The intro has no visible Skip intro button. Native input, navigation, resizing, a motion-preference change, or hiding the page dismisses it immediately. Deep links, restored scroll positions, and natural-flow fallbacks bypass it. A 3.9-second failsafe uncovers the page if animation completion fails.

During the first grid transition, the logo moves from the wordmark to a compact Home target at the top left. It follows the grid in later scenes and retraces its path when scrolling home. This persistent navigation mark is the exception to the scene-content blank interval; scene text still clears completely before grid motion. Its Home target remains at least 44px.

The edge-drawn opening passes all 38 tests, JavaScript syntax checks, and site-integrity checks. Geometry tests protect screen-edge line origins, inward direction, aperture endpoints, seam partitions, outward shutter travel, and complete viewport coverage. At 1280×720, paused drawing and opening frames confirmed that the four lines grow inward from the edges before the rectangle forms and the shutters open. Real-time playback completed and removed the artwork, without horizontal overflow or console warnings/errors. Previous 320×620 browser checks covered the same shutter geometry; the current line endpoints are tested across five viewport proportions.

The preceding scene verification at 1280×720, 1440×900, and 320×620 covered logo docking and return, visible keyboard focus, a blank scene-content interval with the stage pinned at zero, navigation/history, deep links, and copy-email feedback. At 320×560 the page used natural document flow. Reduced-motion and JavaScript-free behavior were reviewed in source, not separately browser-emulated. Local browser previews used loopback port 4174 because port 4173 was unavailable in this session.

See `AGENTS.md` before making changes. Use focused branches and meaningful commits, and record validation in the corresponding pull request.

## History provenance

The redesign and its refinements were implemented on December 4, 2026. At the repository owner's explicit request, the first redesign uses retrospective Git author and committer dates on August 24, 25, 26, 28, and 30, 2026. Refinements continue that authorized workflow on September 1–2, 2026, previously verified empty dates. These timestamps do not record when the work was performed. The original August 18–19 commits are preserved. GitHub PR creation and merge times retain their actual dates.
