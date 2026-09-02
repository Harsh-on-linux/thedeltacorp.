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
- `js/scene-math.js` defines scene visibility and geometry transition progress.
- `AGENTS.md` describes design, accessibility, verification, and Git workflow expectations.
- `assets/fonts/` contains the self-hosted Instrument Serif Italic wordmark font and its license.
- `assets/logo.png` is the supplied logo, stored unchanged and framed with CSS.
- `tests/grid-math.test.mjs` protects interpolation and scroll-range edge cases.
- `tests/scene-math.test.mjs` protects scene separation, blank transitions, and point interpolation.
- `tests/grid-layouts.test.mjs` checks the actual desktop/mobile presets for ordered, bounded rules throughout transitions.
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
node scripts/check-site.mjs
node --test tests/*.test.mjs
```

In a browser, check scene changes, keyboard focus, deep links, navigation, contact actions, mobile layouts, and natural-flow fallbacks. Content must remain readable without JavaScript.

Enhanced mode requires a viewport at least 320px wide and 620px high, with no reduced-motion preference. A sticky viewport holds four absolute scenes while a `400svh` main element provides native scroll progress. Outgoing content clears completely before the grid moves; the next content appears only after the rules settle. Inactive scenes are inert and hidden from assistive technology; a scene becomes active only above `.5` opacity. Header anchors map to scene positions and preserve hash navigation.

JavaScript-free, reduced-motion, narrow, and short viewports use normal document flow. Rendering should stop when geometry settles and pause in background tabs.

The current full-grid/logo refinement passes 16 tests, JavaScript syntax checks, and local asset/font integrity checks. The tests cover strict fade-out → grid movement → fade-in sequencing and the actual desktop/mobile grid presets. Browser checks at 320×620, the default 392×843 viewport, and 1440×900 confirmed the supplied logo loads, no horizontal overflow, and a fully empty content interval while the stage stays pinned at position zero. Project slots and studio content were reviewed, with no console warnings/errors observed. The preceding scene-controller verification also exercised deep links, browser back, skip-link focus, contact feedback, and natural-flow resize continuity. Reduced-motion and JavaScript-free behavior were reviewed in source, not separately browser-emulated.

See `AGENTS.md` before making changes. Use focused branches and meaningful commits, and record validation in the corresponding pull request.

## History provenance

The redesign and its refinements were implemented on December 4, 2026. At the repository owner's explicit request, the first redesign uses retrospective Git author and committer dates on August 24, 25, 26, 28, and 30, 2026. Refinements continue that authorized workflow on September 1–2, 2026, previously verified empty dates. These timestamps do not record when the work was performed. The original August 18–19 commits are preserved. GitHub PR creation and merge times retain their actual dates.
