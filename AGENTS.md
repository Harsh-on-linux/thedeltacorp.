# Working on TheDeltaCorp

## Purpose and scope

TheDeltaCorp is a three-person software studio building focused utilities. This repository contains its public, buildless landing page. Keep the content grounded in the studio's supplied facts: Harsh works on backend and infrastructure, Pranav on product and design, and Ashmit on growth and operations.

## Design

- Keep the reference's quiet full-page grid, with modest differences in spacing and proportions. The latest clarification replaces the stepped-frame interpretation. Use one stationary viewport in enhanced mode.
- Four vertical and four horizontal SVG rules reshape between home, work, studio, and contact. Keep each axis ordered and align content to the resulting cells.
- Use the supplied `assets/logo.png` beside the self-hosted Instrument Serif Italic wordmark. Preserve the source image; CSS may frame its existing whitespace. Do not restore the delta definition, kickers, invented metaphors, decorative artwork, or team symbols.
- Keep only functional navigation, factual studio copy, contact actions, and clearly numbered empty project placeholders. Add project names, claims, or links only when supplied and verified.
- Keep the off-white background, dark typography, and generous whitespace. Every visible element needs a content or interaction purpose.
- Support narrow mobile screens and large desktop screens without horizontal overflow.

## Implementation and accessibility

- Prefer semantic HTML, CSS, and small native JavaScript modules. Do not add a framework, build pipeline, or CDN dependency without a concrete need.
- Default HTML must use natural document flow. Enhance only at widths of at least 320px and heights of at least 620px, with no reduced-motion preference.
- Enhanced mode uses four absolute scenes in one sticky viewport and a `400svh` main scroll range. Native page scroll drives scene progress; do not intercept wheel or touch scrolling.
- Fade outgoing content away completely, move the grid only while content is absent, then introduce the next scene after the rules settle. Scene content must not move vertically through the viewport or overlap during transitions.
- Mark inactive scenes `inert` and `aria-hidden`. A scene becomes interactive only when its opacity exceeds `.5`; handle focus before hiding a focused scene.
- Map header anchors to scene positions, preserve hash deep links, and manage keyboard focus. Keep page content usable if JavaScript fails.
- Use real links and buttons, visible keyboard focus, meaningful labels, and sensible heading order. Keep touch targets comfortable.
- Reduced-motion, narrow, and short viewports use natural document flow. Avoid forced smooth scrolling for visitors requesting reduced motion.
- Recalculate viewport-dependent geometry on resize. Avoid unnecessary work when the page is hidden and keep scroll work lightweight.
- Keep credentials, local environment files, browser artifacts, and generated screenshots out of version control.

## Local verification

From the repository root, serve the page with:

```sh
python -m http.server 4173
```

Open `http://localhost:4173` and check stationary scene transitions, empty project slots, team content, navigation, hash deep links, and contact actions. Check desktop and mobile layouts, keyboard focus, reduced motion, natural-flow fallbacks, console errors, and missing assets when browser tooling is available. Report verification limits honestly.

Check JavaScript syntax after edits:

```sh
node --check js/main.js
```

Run the same syntax check for other JavaScript files that changed, `node scripts/check-site.mjs`, and `node --test tests/*.test.mjs`. Scene tests must protect the blank transition interval and prevent overlapping visible content. Add tests for meaningful behavior; avoid tests that merely repeat markup.

## Branches, commits, and pull requests

- Use focused `codex/` branches and conventional commit messages, such as `feat:`, `fix:`, `docs:`, and `refactor:`.
- Each commit must represent a meaningful, reviewable change. Never create empty commits or split trivial edits solely to inflate activity.
- Preserve existing history. Do not rewrite unrelated commits or force-push.
- Use a pull request for each coherent branch, summarize the resulting behavior and actual validation, and merge after the relevant checks pass. Prefer merge commits when preserving branch boundaries is requested.
- Do not claim a remote push, PR, check, or merge succeeded without confirming its result. If remote access fails, retain completed local work and report the exact limitation.
- Use actual author and committer dates by default. Override dates only when the user explicitly authorizes it; never infer permission from a contribution graph or this file. The user authorized retrospective dating for this redesign. Its follow-ups continue on September 1–2, 2026, previously verified empty contribution dates after the first redesign's August dates. This records the current workflow and does not authorize backdating unrelated future work. Preserve the actual December 4, 2026 implementation date in the documentation.
- PR creation and merge timestamps are controlled by the hosting service. Do not claim that changing Git commit dates changes those timestamps.
