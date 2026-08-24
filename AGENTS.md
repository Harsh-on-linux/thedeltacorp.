# Working on TheDeltaCorp

## Purpose and scope

TheDeltaCorp is a three-person software studio building focused utilities. This repository contains its public, buildless landing page. Keep the content grounded in the studio's supplied facts: Harsh works on backend and infrastructure, Pranav on product and design, and Ashmit on growth and operations.

## Design

- Use an off-white background, dark typography, fine grid rules, and generous whitespace. The reference is a compositional guide, not a page to copy.
- Let the grid lines move smoothly with scroll and resolve into layouts that hold the content. Keep motion purposeful and preserve readability throughout transitions.
- Keep project slots explicitly labeled as placeholders until real project information is supplied. Do not invent shipped products, customers, metrics, testimonials, or working project destinations.
- Preserve the studio's compact, professional voice. Prefer precise copy to filler.
- Support narrow mobile screens and large desktop screens without horizontal overflow.

## Implementation and accessibility

- Prefer semantic HTML, CSS, and small native JavaScript modules. Do not add a framework, build pipeline, or CDN dependency without a concrete need.
- Keep page content usable if JavaScript fails. Do not hide essential content behind animation initialization.
- Use real links and buttons, visible keyboard focus, meaningful labels, and sensible heading order. Keep touch targets comfortable.
- Respect `prefers-reduced-motion`; provide a static grid and avoid forced smooth scrolling for visitors requesting reduced motion.
- Recalculate viewport-dependent geometry on resize. Avoid unnecessary work when the page is hidden and keep scroll work lightweight.
- Keep credentials, local environment files, browser artifacts, and generated screenshots out of version control.

## Local verification

From the repository root, serve the page with:

```sh
python -m http.server 4173
```

Open `http://localhost:4173` and check the first view, scroll transitions, project placeholders, team content, navigation, and contact link. Check desktop and mobile layouts, keyboard navigation, reduced motion, console errors, and missing assets when browser tooling is available. Report any verification limit honestly.

Check JavaScript syntax after edits:

```sh
node --check js/main.js
```

Run the same syntax check for other JavaScript files that changed. Add tests when they protect meaningful behavior; avoid tests that merely repeat static markup.

## Branches, commits, and pull requests

- Use focused `codex/` branches and conventional commit messages, such as `feat:`, `fix:`, `docs:`, and `refactor:`.
- Each commit must represent a meaningful, reviewable change. Never create empty commits or split trivial edits solely to inflate activity.
- Preserve existing history. Do not rewrite unrelated commits or force-push.
- Use a pull request for each coherent branch, summarize the resulting behavior and actual validation, and merge after the relevant checks pass. Prefer merge commits when preserving branch boundaries is requested.
- Do not claim a remote push, PR, check, or merge succeeded without confirming its result. If remote access fails, retain completed local work and report the exact limitation.
- Use actual author and committer dates by default. Override dates only when the user explicitly authorizes it; never infer permission from a contribution graph or this file. The current redesign request explicitly authorized retrospective August 2026 dates. Document retrospective work transparently rather than presenting selected dates as the dates the work was performed.
- PR creation and merge timestamps are controlled by the hosting service. Do not claim that changing Git commit dates changes those timestamps.
