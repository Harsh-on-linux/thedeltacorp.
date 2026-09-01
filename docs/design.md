# Stationary scenes

The clarified brief calls for the page to change shape while the visitor stays in one place. The earlier reference-like grid, scrolling sections, explanatory delta branding, and decorative assets do not serve that brief.

## Composition

Use four scenes: home, work, studio, and contact. Three finite SVG paths form a stepped outer frame and internal dividers. Their endpoints reshape to fit each scene's actual content; they are not a full-page background grid.

The home scene contains an Instrument Serif Italic wordmark and concise studio copy. Work contains clearly numbered empty project slots. Studio contains the three founders and their supplied roles. Contact contains the email action. Keep functional navigation available throughout. Omit logos, definitions, kickers, invented project stories, decorative illustrations, and team symbols.

## Transitions

Native page scroll provides progress through a `400svh` main element. Its sticky viewport holds all four scenes in place. Do not intercept wheel or touch events, and do not translate scene content vertically.

For each transition between adjacent scenes:

| Progress | Content | Frame |
| --- | --- | --- |
| 0–15% | Current scene holds | Current geometry |
| 15–38% | Current scene fades out | Reshaping starts at 22% |
| 38–62% | Both scenes are absent | Geometry continues reshaping |
| 62–85% | Next scene fades in | Reshaping finishes at 78% |
| 85–100% | Next scene holds | Next geometry |

Use smooth easing for the geometry. No two scenes should be visibly present at once. Inactive scenes are `inert` and `aria-hidden`; interaction transfers only when a scene's opacity exceeds `.5`. Preserve meaningful keyboard focus when a scene leaves.

## Navigation and fallbacks

Header anchors map to scene indices. Support direct hash links, history navigation, and focus movement without exposing hidden controls.

Enhance only at widths of at least 320px and heights of at least 620px, with no reduced-motion preference. Natural-flow HTML remains the default for JavaScript failure, reduced motion, and smaller viewports. Resize and preference changes must restore the appropriate mode without losing content.

## Verification

Test scene separation, blank intervals, interpolation, and boundary progress in the pure math modules. Run syntax checks, site integrity checks, and the GitHub workflow. Browser-check the stationary viewport, reversed transitions, anchors, deep links, keyboard focus, responsive layouts, and fallbacks. Record only results actually observed.
