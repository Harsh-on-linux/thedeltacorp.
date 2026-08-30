# TheDeltaCorp

A lightweight landing page for a three-person software studio. The design uses fine grid lines, generous whitespace, and scroll-driven transitions to introduce the studio, its project space, and the people behind it.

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
- `js/grid.js` handles the scroll-responsive grid.
- `AGENTS.md` describes design, accessibility, verification, and Git workflow expectations.
- `assets/` holds the favicon and three original vector placeholder illustrations.
- `tests/grid-math.test.mjs` protects interpolation and scroll-range edge cases.
- `scripts/check-site.mjs` verifies page anchors, local assets, and module references.

## Adding real projects

Project entries are placeholders until the studio supplies the final work. Replace each slot's title, description, category, and visual with verified project information. Add a project link only when its destination exists. Remove the placeholder label when the entry is ready to publish, and preserve the surrounding semantic structure and responsive grid behavior.

Do not treat an illustrative project slot as a shipped product or use invented results to fill the layout.

## Verification

Run these checks locally; the GitHub Actions workflow runs them on branches and pull requests:

```sh
node --check js/main.js
node --check js/grid.js
node --check js/grid-math.js
node scripts/check-site.mjs
node --test tests/grid-math.test.mjs
```

In a browser, check desktop and mobile layouts, scrolling, keyboard focus, reduced motion, navigation, and contact links. Content should remain readable without JavaScript.

The scroll stage is enabled only above 900px wide and at least 680px high, with no reduced-motion preference. It does not intercept scrolling. Other viewports use normal document flow. The grid renderer stops requesting frames once its positions settle and pauses in background tabs.

The December 4 redesign was checked in the localhost browser at widths of 320, 390, 768, 1280, and 1440px, plus a 1024×600 short viewport. No horizontal page overflow, missing images, or console warnings/errors were observed. The desktop grid transition, section navigation, skip-link focus, and copy-email feedback were exercised. All seven geometry tests passed. Reduced-motion and JavaScript-free fallback were reviewed in source; they were not separately emulated in the browser.

See `AGENTS.md` before making changes. Use focused branches and meaningful commits, and record validation in the corresponding pull request.

## History provenance

This redesign was implemented on December 4, 2026. At the repository owner's explicit request, its new Git author and committer dates use selected previously empty days in August 2026: August 24, 25, 26, 28, and 30. These are retrospective timestamps, not a record of when the work was performed. The original August 18–19 commits are preserved. GitHub PR creation and merge times retain their actual dates.
