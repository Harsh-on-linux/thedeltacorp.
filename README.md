# TheDeltaCorp

A buildless landing page for a three-person software studio. Four scenes share one stationary viewport: home, work, studio, and contact. Native scrolling changes the frame geometry and replaces the content rather than moving sections up the screen.

## Preview locally

No package installation or build step is required. From the repository root, run:

```sh
python -m http.server 4173
```

Open [localhost:4173](http://localhost:4173). Serve the files over HTTP so browser JavaScript modules load correctly.

## Files

- `index.html` contains the page structure, studio copy, project cards, and gallery dialog.
- `css/style.css` defines the responsive layout, typography, grid, and interaction states.
- `js/main.js` initializes page interactions.
- `js/grid.js` manages the stationary scenes and four vertical/four horizontal SVG rules.
- `js/grid-math.js` supplies bounded interpolation and scroll geometry.
- `js/scene-math.js` defines scene visibility and geometry transition progress.
- `js/brand-math.js` places the persistent logo between its hero and grid positions.
- `js/intro-startup.js` installs a cancellable first-paint cover before page content is parsed.
- `js/intro.js` manages opening eligibility, reload replay, cancellation, and cleanup.
- `js/intro-math.js` derives the opening geometry from the logo's aperture and four seams.
- `js/intro-art.js` builds the SVG curtain and its attached logo pieces.
- `js/projects.js` defines project media and manages gallery expansion, selection, focus, and playback.
- `AGENTS.md` describes design, accessibility, verification, and Git workflow expectations.
- `assets/fonts/` contains the self-hosted Instrument Serif Italic wordmark font and its license.
- `assets/logo.png` is the supplied source logo, stored unchanged.
- `assets/logo.svg` is its geometric vector trace, used for the displayed logo.
- `assets/work/` holds curated project covers, screenshots, and available demo recordings.
- `tests/grid-math.test.mjs` protects interpolation and scroll-range edge cases.
- `tests/scene-math.test.mjs` protects scene separation, blank transitions, and point interpolation.
- `tests/grid-layouts.test.mjs` checks the actual desktop/mobile presets for ordered, bounded rules throughout transitions.
- `tests/brand-math.test.mjs` checks the moving logo, grid alignment, viewport bounds, and reversed travel.
- `tests/intro.test.mjs` checks opening eligibility, repeated reload playback, initial restoration, cancellation, focus, and failure cleanup.
- `tests/intro-geometry.test.mjs` checks shutter partitions, outward movement, and complete viewport coverage.
- `tests/projects.test.mjs` checks gallery bounds, opening and closing, interrupted animation, focus, and media lifecycle.
- `js/text-motion.js` and `js/text-motion-math.js` provide reversible letter and word reveals within the scene fades.
- `tests/text-motion.test.mjs` protects directional travel, staggering, the blank interval, semantics, and fallback cleanup.
- `scripts/check-site.mjs` verifies page anchors, local assets, and module references.
- `docs/design.md` records the clarified design plan and transition phases.

## Project galleries

Work contains the three owner-supplied sites: [Hacko](https://hacko.in/), [Ad Aangan](https://ad-aangan.in/), and [Samcon](https://samcon-two.vercel.app/). Each card expands from its grid cell into a native gallery dialog within the Work grid. Visitors can select screenshots, play an available demo, close the gallery, or visit the live site. Without JavaScript or native dialog support, the cards remain ordinary links to those sites.

Ad Aangan uses its homepage as its cover and occupies the larger desktop grid cell. Hacko uses its opening screen, and Samcon uses its footer. Images fill the complete cards on desktop and mobile, with small project-name overlays replacing caption and domain bars. A subtle bottom gradient keeps the names readable. Ad Aangan's cover uses a slight crop anchored at the bottom to keep the captured fullscreen hint outside the card; the gallery preserves the complete source image. Its gallery opens with the homepage, followed by the welcome screen and footer. The ten owner-supplied screenshots are optimized WebP files in `assets/work/`; the galleries retain their complete proportions. Samcon's saved product-hover recording is available as a muted WebM demo. Hacko and Ad Aangan have image galleries without configured videos. Do not substitute fabricated motion for a captured interaction or invent project capabilities, results, client relationships, or studio roles. See `assets/work/README.md` for provenance and recording cadence.

The gallery loads its selected media after expansion. Available video is muted, has playback controls, and may start automatically after opening; reduced motion and hidden documents suppress autoplay. Switching media or closing the gallery releases the player, and hiding the page pauses it. Close and Escape restore the opener's focus. Leaving Work closes the gallery; resizing recalculates its bounds while retaining selected media. Reduced motion uses immediate opening and closing.

Curated project captures requested for publication belong in version control under `assets/work/`. Temporary capture files, browser state, and QA screenshots stay in ignored `.local/` or `.artifacts/` directories.

The owner stopped further capture on December 5, 2026, then supplied replacement screenshots and requested reuse of the saved recordings. Those images replace the earlier captures, and the real Samcon recording is now used. No new recording or screenshots are needed.

## Text motion and mobile layout

Headings reveal by letter and supporting copy by word over short local offsets. Scrolling down lifts outgoing text and raises incoming text into its resting position; reverse scrolling retraces the same motion. Travel is limited to `.4em` for the wordmark and `.55em` elsewhere. Scene containers stay fixed, and every text unit clears during the grid's blank transition interval. Original accessible text remains separate from its presentational visual copy. Reduced motion and natural-flow fallbacks show the original text without animation.

Home, studio, and contact groups are centered inside the actual grid cells. Mobile project images fill their cards beneath small project-name overlays. The studio heading, copy, and team occupy successive cells; contact actions have distinct, centered rows. Short screens keep normal document flow.

## Verification

Run these checks locally; the GitHub Actions workflow runs them on branches and pull requests:

```sh
node --check js/main.js
node --check js/grid.js
node --check js/grid-math.js
node --check js/scene-math.js
node --check js/brand-math.js
node --check js/intro-startup.js
node --check js/intro.js
node --check js/intro-math.js
node --check js/intro-art.js
node --check js/projects.js
node --check js/text-motion.js
node --check js/text-motion-math.js
node scripts/check-site.mjs
node --test tests/*.test.mjs
```

In a browser, check scene changes, keyboard focus, deep links, navigation, contact actions, mobile layouts, and natural-flow fallbacks. For every project, verify the cover, cell expansion, image selection, available video playback, Visit site link, Close/Escape focus return, resize, and hidden-page pause. Confirm that Samcon uses the footer cover and the product-showcase recording when available. Content and live-site links must remain usable without JavaScript.

Enhanced mode requires a viewport at least 320px wide and 620px high, with no reduced-motion preference. A sticky `100dvh` viewport holds four absolute scenes while a `400svh` main element provides native scroll progress. The stage fills the available height as mobile browser controls hide or return. Scroll progress uses the stable large viewport height, keeping settled scenes visible throughout toolbar motion without writing to native scroll. Full window and orientation changes preserve the current scene. Outgoing content clears completely before the grid moves; the next content appears only after the rules settle. Inactive scenes are inert and hidden from assistive technology; a scene becomes active only above `.5` opacity. Header anchors map to scene positions and preserve hash navigation.

JavaScript-free, reduced-motion, narrow, and short viewports use normal document flow. Rendering should stop when geometry settles and pause in background tabs.

The site palette uses paper `#f2f2ee`, ink `#20201e`, muted text `#646460`, grid rules `#d2d2cc`, and a cobalt accent `#294ecc`. The intro is flat and monochrome: four thin paper-white lines draw inward from the screen edges along the logo's inner seams, then the central rectangle forms on solid black with sharp miter corners and no blue tint. The outer triangle stays absent from the intro. Four shutters separate along those seams, carrying the lines with them. The reveal grows from the rectangle until the whole page is clear. Drawing and holding take 1.25 seconds, followed by a shared 2-second opening with gradual acceleration and deceleration. Geometry is calculated once for the viewport; CSS animates the sequence.

The intro replays on every full reload, including a reload at Work, Studio, Contact, or a restored scroll position, while preserving that destination and position. Fresh home visits at the top also play. Fresh deep links and restored non-reload visits bypass it, as do reduced motion, hidden documents, and natural-flow fallbacks. Previous playback and legacy session-storage flags do not suppress a new opening. Playback waits for initial page and scroll restoration to settle. The intro has no visible Skip intro button. Native input, navigation, resizing, a motion-preference change, or hiding the page dismisses it immediately. A 3.9-second failsafe uncovers the page if animation completion fails.

A small synchronous head script covers eligible visits before page content can paint, then hands off to the fully opaque intro artwork after restoration and font measurement. The cover accepts native input and has its own 3.9-second failure deadline; cancellation or a missing module prevents any delayed replay. History restores, fresh deep links, reduced motion, and natural-flow layouts bypass this first-paint cover. Without JavaScript, the original document remains visible in normal flow.

During the first grid transition, the logo moves from the wordmark to a compact Home target at the top left. It follows the grid in later scenes and retraces its path when scrolling home. This persistent navigation mark is the exception to the scene-content blank interval; scene text still clears completely before grid motion. Its Home target remains at least 44px.

The preceding edge-drawn opening verification passed 38 tests, JavaScript syntax checks, and site-integrity checks. Geometry tests protect screen-edge line origins, inward direction, aperture endpoints, seam partitions, outward shutter travel, and complete viewport coverage. At 1280×720, paused drawing and opening frames confirmed that the four lines grow inward from the edges before the rectangle forms and the shutters open. Real-time playback completed and removed the artwork, without horizontal overflow or console warnings/errors. Previous 320×620 browser checks covered the same shutter geometry; the current line endpoints are tested across five viewport proportions. Record gallery validation and final media availability with the project-gallery change; the preceding results do not establish its browser verification.

The preceding scene verification at 1280×720, 1440×900, and 320×620 covered logo docking and return, visible keyboard focus, a blank scene-content interval with the stage pinned at zero, navigation/history, deep links, and copy-email feedback. At 320×560 the page used natural document flow. Reduced-motion and JavaScript-free behavior were reviewed in source, not separately browser-emulated. Local browser previews used loopback port 4174 because port 4173 was unavailable in this session.

December 5 verification passed all 62 tests, JavaScript syntax checks, site integrity, and whitespace checks. Browser DOM and keyboard checks on port 4173 confirmed upward departure, staggered rising text, reverse scroll, and a completely blank interval with the stage pinned at zero at 1280×720. At 320×620, home, studio, contact, and project captions fit without horizontal overflow; Samcon's gallery opened at the Work-grid bounds, loaded its footer image, and returned focus on Escape without moving the background. At 320×560, original text and all scenes remained available in natural flow. At 1440×900, the studio groups aligned with their grid cells without overflow. No browser console warnings or errors appeared. No further screenshots or recordings were taken. Reduced-motion behavior is covered by source and automated checks; final video playback awaits owner-supplied media.

The subsequent supplied-media update passed the same 62 tests, syntax, integrity, and whitespace checks. On a fresh preview origin at port 4185, all ten supplied images loaded and switched correctly at their original dimensions. Samcon's muted 960×540 demo played, advanced through the recording, and was released when selecting a screenshot. At a measured 320×620 CSS viewport, the grid and gallery remained in bounds without horizontal overflow and the selected video continued through resize; a 291×564 viewport used natural flow. No console warnings or errors appeared. No new capture was performed. The entry script, stylesheet, and project-module import are versioned to refresh cached media configuration.

The reload and monochrome intro refinement passed 68 tests. Browser checks confirmed playback on a fresh home visit, two consecutive home reloads, and a Work reload that retained its hash and exact scroll position during and after playback. Computed intro strokes were white and the curtain black. Completion removed the artwork; Escape dismissed it immediately without moving the page. No console warnings/errors or new captures occurred.

The December 5 first-paint and viewport fixes passed all 87 tests, every JavaScript syntax check, site integrity, and whitespace checks. Browser checks on port 4174 confirmed the pending black cover, its handoff to the white-line intro on a Work reload, preserved scroll, Escape dismissal, and recovery when the main module was deliberately omitted in an ignored local fixture. At 320×620, the page had no horizontal overflow; 320×560 restored natural flow. A local toolbar fixture held the small/large viewport measurements steady while the visible height changed from 620 to 844px: Work and Contact remained visible, the stage filled the viewport, and Samcon's gallery followed its grid without replacing the video. Escape restored its opener and released the video. Desktop checks confirmed all three covers and galleries, Ad Aangan's first image, Hacko's first image, Close/Escape, and a clean console. Gallery bounds also observe delayed grid changes after a window resize event. These checks simulate mobile toolbar geometry; no physical iOS/Android browser was available. Reduced-motion and hidden-page behavior are protected by automated tests and source review rather than separate browser emulation. This follow-up uses actual commit timestamps.

See `AGENTS.md` before making changes. Use focused branches and meaningful commits, and record validation in the corresponding pull request.

## History provenance

The redesign and its refinements were implemented on December 4, 2026. At the repository owner's explicit request, the first redesign uses retrospective Git author and committer dates on August 24, 25, 26, 28, and 30, 2026. Refinements continue that authorized workflow on September 1–2, 2026, previously verified empty dates. These timestamps do not record when the work was performed. The original August 18–19 commits are preserved. GitHub PR creation and merge times retain their actual dates.

The project-gallery implementation also began on December 4, 2026. New project content and gallery additions use actual author and committer dates; the earlier retrospective redesign authorization does not extend to this work.
