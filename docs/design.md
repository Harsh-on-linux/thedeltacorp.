# Stationary scenes

The latest clarification keeps a full-page grid close in character to the supplied reference, with modestly different proportions. The visitor stays in one place while the content disappears and the grid reshapes. The stepped-frame interpretation is superseded.

## Composition

Use four scenes: home, work, studio, and contact. Four full-height vertical rules and four full-width horizontal rules move into each scene's layout. Keep axes ordered so rules never cross. Empty project slots mask internal rules and share the grid's thin borders.

The home scene uses a geometric SVG trace of the supplied logo, a compact Instrument Serif Italic wordmark, and concise studio copy. Store the supplied PNG unchanged as the source. The vector keeps the silhouette, seams, and central rotated rectangular aperture while removing the raster texture. Work contains clearly numbered empty project slots. Studio contains the three founders and their supplied roles. Contact contains the email action. Keep functional navigation available throughout. Omit definitions, kickers, invented project stories, decorative illustrations, and team symbols.

Use paper `#f2f2ee`, ink `#20201e`, muted text `#646460`, rules `#d2d2cc`, and cobalt `#294ecc` for accents and interaction states. Keep the off-white field and generous whitespace; the black background belongs to the opening.

## Opening

On the first eligible home visit per tab session, draw four white lines inward from the screen edges along the actual logo seams. All four lines reach their aperture corners before the central rectangle draws with a blue tint on black. Keep the outer triangle absent from the intro. Four shutters move outward along the aperture's edge normals, carrying their matching lines with them. An expanding rectangle limits the reveal to the logo's aperture before it reaches the rest of the screen.

Use 1.25 seconds for drawing and holding the inner lines, then 2 seconds for the opening. All shutters and the expanding aperture share `cubic-bezier(.45, 0, .55, 1)` for gradual acceleration and deceleration. Calculate viewport geometry before playback and animate with CSS. Keep the full sequence to about 3.25 seconds, without capturing native scrolling or keyboard navigation.

Do not display a Skip intro button. Native input, including Escape, Tab, scrolling, or a pointer action, still dismisses the opening. Focus entering site content, navigation, resizing, motion-preference changes, and page hiding also dismiss it. A 3.9-second deadline removes it if animation completion fails. Deep links, restored scroll, reduced motion, and natural-flow layouts bypass it. If JavaScript fails, the opening stays hidden. Version playback memory so visitors who saw a replaced opening can see its correction once.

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

The logo is persistent navigation chrome and is exempt from the scene-content blank interval. During the first 35–65% grid movement, it moves from the home wordmark into the top-left grid position. It follows subsequent geometry, returns along the same path on reverse scroll, and keeps a 44px Home target. Scene text stays stationary and follows the visibility phases above.

## Navigation and fallbacks

Header anchors map to scene indices. Support direct hash links, history navigation, and focus movement without exposing hidden controls.

Enhance only at widths of at least 320px and heights of at least 620px, with no reduced-motion preference. Natural-flow HTML remains the default for JavaScript failure, reduced motion, and smaller viewports. Resize and preference changes must restore the appropriate mode without losing content.

## Verification

Test scene separation, blank intervals, interpolation, boundary progress, logo placement, and opening eligibility and cleanup. Opening geometry tests must protect the logo seam partitions, outward normal travel, and complete viewport coverage. Run syntax checks, site integrity checks, and the GitHub workflow. Browser-check early, middle, and final opening states, the stationary viewport, reversed transitions, anchors, deep links, keyboard focus, responsive layouts, and fallbacks. Record only results actually observed.

This refinement was implemented on December 4, 2026. Retrospective Git dates documented in the README do not represent the implementation date.
