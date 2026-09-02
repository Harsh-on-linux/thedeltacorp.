# Stationary scenes

The latest clarification keeps a full-page grid close in character to the supplied reference, with modestly different proportions. The visitor stays in one place while the content disappears and the grid reshapes. The stepped-frame interpretation is superseded.

## Composition

Use four scenes: home, work, studio, and contact. Four full-height vertical rules and four full-width horizontal rules move into each scene's layout. Keep axes ordered so rules never cross. Empty project slots mask internal rules and share the grid's thin borders.

The home scene uses the supplied logo, a compact Instrument Serif Italic wordmark, and concise studio copy. Store the supplied PNG unchanged; frame its existing whitespace through CSS. Work contains clearly numbered empty project slots. Studio contains the three founders and their supplied roles. Contact contains the email action. Keep functional navigation available throughout. Omit definitions, kickers, invented project stories, decorative illustrations, and team symbols.

## Transitions

Native page scroll provides progress through a `400svh` main element. Its sticky viewport holds all four scenes in place. Do not intercept wheel or touch events, and do not translate scene content vertically.

For each transition between adjacent scenes:

| Progress | Content | Frame |
| --- | --- | --- |
| 0–15% | Current scene holds | Current geometry |
| 15–35% | Current scene fades out | Current geometry |
| 35–65% | Both scenes are absent | Grid reshapes completely |
| 65–85% | Next scene fades in | Next geometry |
| 85–100% | Next scene holds | Next geometry |

Use smooth easing for the geometry. No two scenes should be visibly present at once. Inactive scenes are `inert` and `aria-hidden`; interaction transfers only when a scene's opacity exceeds `.5`. Preserve meaningful keyboard focus when a scene leaves.

## Navigation and fallbacks

Header anchors map to scene indices. Support direct hash links, history navigation, and focus movement without exposing hidden controls.

Enhance only at widths of at least 320px and heights of at least 620px, with no reduced-motion preference. Natural-flow HTML remains the default for JavaScript failure, reduced motion, and smaller viewports. Resize and preference changes must restore the appropriate mode without losing content.

## Verification

Test scene separation, blank intervals, interpolation, and boundary progress in the pure math modules. Run syntax checks, site integrity checks, and the GitHub workflow. Browser-check the stationary viewport, reversed transitions, anchors, deep links, keyboard focus, responsive layouts, and fallbacks. Record only results actually observed.
