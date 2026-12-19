# Changelog

All notable changes to this portfolio are documented here.

## 2026-12-20 — Device compatibility, interactive About ID badge, clean docs

### Added
- **About hanging ID badge** (`assets/about-id-badge.js`, prefixed `ab-id`):
  - Front: full-bleed portrait photo, name, role.
  - Back: two stat tiles — `2 Years Experience` and `5+ Projects`.
  - Verlet lanyard (7 × 12px segments, fixed 60Hz accumulator, gravity, damping, wind, PBD constraints, bending stiffness).
  - Damped swivel rotation for the badge, fixed pivot lane, and stage-safe tilt cap.
  - Pointer-capture drag and throw, tap/click and `Enter`/`Space` 3D flip, ARIA state updates.
  - Off-screen/tab-hidden pause, resize handling, reduced-motion stillness.
  - Photo moved into project root with automatic fallback to `shawn cv pic.jpg`.
- **Ambient portfolio assets:** hero parallax SVG layers, background video, hero name tilt script, skills story script, projects fan script.
- **Responsive 404 page:** safe-area padding, scrollable layout, compact landscape styles, return link to `/Shawn-Portfolio/`.
- **Documentation:** rewritten `README.md` and this `CHANGELOG.md`.

### Changed
- **About section:** removed the terminal/emoji card; layout is now ID badge column + bio column on desktop, stacked badge → bio on mobile/tablet.
- **Device compatibility pass:**
  - Safe-area insets (`viewport-fit=cover`), container padding, and safe-area aware stages/hero/menu.
  - Mobile menu: scroll lock, landscape scrollable menu, résumé link, ARIA states, closes on navigation / `Escape` / desktop resize.
  - Form inputs use 16px text to prevent iOS zoom; touch-action and pinch-zoom preserved.
  - Reveal animations switch to vertical below 1260px to avoid horizontal overflow and mobile shrink-to-fit.
  - Short viewports / landscape phones / narrow short tablets use static grids for Skills and Projects.
  - Projects cards size to available height; Skills has a compact header for short desktop windows.
  - Contact links wrap cleanly; timeline/education/footer adapt on narrow phones; back-to-top respects safe areas.
- **Deployment fixes:** the GitHub Pages workflow no longer excludes `.git` from the publish payload (which broke `peaceiris/actions-gh-pages`), Pages is enabled on `gh-pages`, and canonical site URLs were updated to `https://rizzler14.github.io/Shawn-Portfolio/` after the GitHub account rename.
- **ID badge stage:** dedicated wider desktop column, taller rig, longer lanyard (84px), larger drag/throw travel, and fixed-lane bounds.

### Fixed
- Mobile layout viewport expanding from horizontal reveal transforms.
- Skills cards overlapping the heading/meter on short phones and landscape screens.
- Projects cards clipping or overlapping the counter dots on short laptops and landscape phones.
- Mobile menu Close button clipped on short landscape screens and page scrolling behind the open menu.
- Contact/sidebar overflow and cramped education/timeline cards on narrow devices.
- Footer "Top" button missing button/pill styling.
- **ID badge lanyard instability:** removed endpoint angle-dependent clamping and forced last-segment tilt corrections that caused 160px endpoint jumps, kinks, and energy injection while dragging/throwing; replaced with fixed pivot bounds, tidy PBD chain, and swivel spring.
- Badge dragging near the anchor no longer crumples the chain; lanyard stays smooth and taut/slightly slack.
- Throw velocities clamped to prevent violent single-frame overshoot.

### Verification
- Layout/compatibility audit: 26 viewports from 280px to 3440px wide (phones, foldable, landscape, tablets, short laptops, 720p–QHD, ultrawide) — 0 issues.
- Reduced-motion audit: 8 viewports — 0 issues.
- About layout check across 8 viewports (280px–1440px): badge/bio order, photo loading, no overflow — passed.
- Badge interaction suite: sway, off-screen pause/resume, mouse drag/throw, keyboard flip, click flip, vertical touch scroll, horizontal touch drag, tap flip, reduced-motion stillness/drag lock/keyboard flip, dynamic reduced-motion toggle — passed.
- Existing menu, navigation, project filters, and 404 checks passed.

### Notes
- Contact form still needs the real Formspree form ID in place of `YOUR_FORM_ID`.
- `assets/` and the portrait JPG are new tracked project files as of this release.
