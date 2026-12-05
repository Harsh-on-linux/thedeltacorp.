# Stationary scenes

The latest clarification keeps a full-page grid close in character to the supplied reference, with modestly different proportions. The visitor stays in one place while the content disappears and the grid reshapes. The stepped-frame interpretation is superseded.

## Composition

Use four scenes: home, work, studio, and contact. Four full-height vertical rules and four full-width horizontal rules move into each scene's layout. Keep axes ordered so rules never cross. Project cards mask internal rules and share the grid's thin borders.

The home scene uses a geometric SVG trace of the supplied logo, a compact Instrument Serif Italic wordmark, and concise studio copy. Store the supplied PNG unchanged as the source. The vector keeps the silhouette, seams, and central rotated rectangular aperture while removing the raster texture. Work presents the supplied Hacko, Ad Aangan, and Samcon sites through curated covers and galleries. Studio contains the three founders and their supplied roles. Contact contains the email action. Keep functional navigation available throughout. Omit definitions, kickers, invented project stories, decorative illustrations, and team symbols.

Use paper `#f2f2ee`, ink `#20201e`, muted text `#646460`, rules `#d2d2cc`, and cobalt `#294ecc` for accents and interaction states. Keep the off-white field and generous whitespace; the black background belongs to the opening.

## Project galleries

Clicking a project expands its grid cell into a native dialog aligned with the Work grid. Show gallery controls after the expansion settles. Keep the gallery within viewport bounds, with native scrolling for its media and thumbnails on small screens. Reduced motion opens and closes immediately. Without JavaScript or dialog support, the project cards retain their live-site links.

The gallery contains owner-supplied screenshots and a real demo recording when available. Ad Aangan's homepage occupies the larger desktop cell. Hacko uses its opening screen as the cover, and Samcon uses its footer. Each image fills its entire card on desktop and mobile. Overlay only a small project name in white above a subtle bottom gradient; omit separate caption and domain bars. Ad Aangan's cover has a slight crop anchored at the bottom to keep the captured fullscreen hint outside the card. Display complete screenshots in the gallery, with Ad Aangan's homepage first, then its welcome screen and footer. Samcon's saved video shows the product hover showcase; the other two projects have image galleries. Store publication assets under `assets/work/`, and keep temporary recording files and QA screenshots in ignored directories. Add a video path only after the recording exists. Captured site content does not establish the studio's role, client relationship, or project results.

Keep a visible Close button, Escape handling, and native modal focus containment. Return focus to the opening card after closing. Pause video when the document is hidden and release it when switching media or closing. Available video may start muted after opening, with controls; suppress autoplay for reduced motion or hidden documents. Close the gallery when Work becomes inactive, and recalculate its frame on resize without reloading the selected media. The card expansion is a Work interaction; scene changes still use the blank transition interval below.

## Opening

Replay the opening on every full reload, including non-home hashes and restored scroll positions, while preserving the current destination and scroll. Fresh home visits at the top also play; fresh deep links and restored non-reload visits bypass it. Wait for initial page and scroll restoration to settle before playback, and do not use session history to suppress it. Draw four thin paper-white lines inward from the screen edges along the actual logo seams. All four lines reach their aperture corners before the central rectangle draws in the same paper-white stroke on solid black. Keep the styling flat, with sharp miter corners and no blue tint. Keep the outer triangle absent from the intro. Four shutters move outward along the aperture's edge normals, carrying their matching lines with them. An expanding rectangle limits the reveal to the logo's aperture before it reaches the rest of the screen.

Use 1.25 seconds for drawing and holding the inner lines, then 2 seconds for the opening. All shutters and the expanding aperture share `cubic-bezier(.45, 0, .55, 1)` for gradual acceleration and deceleration. Calculate viewport geometry before playback and animate with CSS. Keep the full sequence to about 3.25 seconds, without capturing native scrolling or keyboard navigation.

Do not display a Skip intro button. Native input, including Escape, Tab, scrolling, or a pointer action, still dismisses the opening. Focus entering site content, navigation, resizing, motion-preference changes, and page hiding also dismiss it. A 3.9-second deadline removes it if animation completion fails. Reduced motion, hidden documents, and natural-flow layouts bypass it. If JavaScript fails, the opening stays hidden. Ignore legacy playback flags rather than updating or versioning them.

## Transitions

Native page scroll provides progress through a `400svh` main element. Its sticky viewport holds all four scene containers in place. Do not intercept wheel or touch events. Headings stagger by letter and supporting text by word over local offsets, limited to `.4em` for the wordmark and `.55em` for other copy. Downward scrolling lifts outgoing text and raises the next text into place; upward scrolling retraces the same positions. All units finish within the existing scene fades and stay absent throughout the grid movement. Keep original text accessible and mark the visual copy `aria-hidden`. Natural-flow and reduced-motion layouts show the original text.

For each transition between adjacent scenes:

| Progress | Content | Frame |
| --- | --- | --- |
| 0–15% | Current scene holds | Current geometry |
| 15–35% | Current scene fades out | Current geometry |
| 35–65% | Both scenes are absent | Grid reshapes completely |
| 65–85% | Next scene fades in | Next geometry |
| 85–100% | Next scene holds | Next geometry |

Use smooth easing for the geometry. No two scenes should be visibly present at once. Inactive scenes are `inert` and `aria-hidden`; interaction transfers only when a scene's opacity exceeds `.5`. Preserve meaningful keyboard focus when a scene leaves.

Center home, studio, and contact text groups inside their grid cells using flex or grid alignment. Mobile project cards use full-area images and small name overlays, followed by separate centered cells for the studio heading, copy, team, and contact actions. Maintain the measurable logo origin for its travel animation.

The logo is persistent navigation chrome and is exempt from the scene-content blank interval. During the first 35–65% grid movement, it moves from the home wordmark into the top-left grid position. It follows subsequent geometry, returns along the same path on reverse scroll, and keeps a 44px Home target. Scene text stays stationary and follows the visibility phases above.

## Navigation and fallbacks

Header anchors map to scene indices. Support direct hash links, history navigation, and focus movement without exposing hidden controls.

Enhance only at widths of at least 320px and heights of at least 620px, with no reduced-motion preference. Natural-flow HTML remains the default for JavaScript failure, reduced motion, and smaller viewports. Resize and preference changes must restore the appropriate mode without losing content.

## Verification

Test scene separation, blank intervals, interpolation, boundary progress, logo placement, and opening eligibility and cleanup. Intro tests must cover repeated reload playback, preserved hashes and scroll, initial restoration, ignored legacy playback flags, and native cancellation. Opening geometry tests must protect the logo seam partitions, outward normal travel, and complete viewport coverage. Gallery tests must protect viewport bounds, interrupted expansion, media selection and cleanup, focus return, reduced motion, resize, and navigation away from Work. Run syntax checks, site integrity checks, and the GitHub workflow. Browser-check every project cover and gallery, available video playback, Close/Escape, keyboard focus, narrow screens, early/middle/final opening states, the stationary viewport, reversed transitions, anchors, deep links, and fallbacks. Record only results actually observed and identify any recording still pending.

The opening and gallery refinement began on December 4, 2026. Directional text motion and mobile alignment were implemented on December 5, 2026. The owner will supply replacement project media; do not capture further screenshots or recordings. Retrospective Git dates documented in the README do not represent these implementation dates.
