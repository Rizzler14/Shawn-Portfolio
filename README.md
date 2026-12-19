# Steven Shawn Flores D. — Portfolio

> IT Programmer & Web Developer · PAGSS — Philippine Airport Ground Support Solutions

A dark, futuristic single-page portfolio built with vanilla HTML, Tailwind CSS (Play CDN), and vanilla JavaScript. Deployed to GitHub Pages.

**Live:** https://rizzler14.github.io/Shawn-Portfolio/

## Highlights

- **Hero** — typewriter role, floating portrait, ambient video backdrop, SVG parallax "focus pull" layers (`pfs`), and a cursor-driven 3D name tilt (`name3d`).
- **About** — bio, quick stat pills, résumé download, and an interactive hanging **ID badge** with a Verlet-physics lanyard (`ab-id`).
- **Skills** — pinned scroll story where a paper plane follows a ribbon through six waypoint cards (`pss`).
- **Projects** — card-fan carousel with client filters, arrows, dots, swipe gestures, and keyboard navigation (`pfc`).
- **Experience** — vertical timeline with five roles.
- **Education** — BSCS (Cavite State University) and ICT Strand (Saint Jude College).
- **Contact** — Formspree-powered form plus GitHub, LinkedIn, and email links.
- **404** — responsive "lost in the terminal" page with a link back to the project site.

## About the Interactive ID Badge

Location: `#about` in `index.html` → `.ab-id-col`, styles under the `ab-id` prefix, logic in `assets/about-id-badge.js`.

### Content

| Side | Content |
|---|---|
| Front | Full-bleed portrait photo, **Steven Shawn Flores D.**, **IT Programmer · Web Developer** |
| Back | **2 — Years Experience**, **5+ — Projects** |

- Portrait file: `924158820_29412664598386562_7669379014987470223_n.jpg` (project root).
- Fallback: `shawn cv pic.jpg` is used automatically if the portrait is missing.
- The earlier terminal/emoji card was removed from the About section.

### Physics & interaction

- **Verlet lanyard:** 7 points / 7 × 12px segments, fixed 60Hz accumulator, gravity, damping, gentle wind, position-based distance constraints, and light bending stiffness so the strap stays smooth.
- **Swivel badge:** rotation follows the lanyard's lean through a damped angular spring with a small breeze wobble (lanyard and badge are decoupled, so the tall badge cannot whip around with every chain kink).
- **Fixed pivot lane:** the stage reserves horizontal travel for dragging/throwing and computes a tilt cap up front so the whole rotated badge always stays inside its stage — no angle-dependent clamp feedback and no horizontal page overflow.
- **Drag & throw:** pointer events with `setPointerCapture`, grab-offset dragging, release velocity throw, and clamped impulses. Touch drags require horizontal intent; vertical swipes remain native page scrolls (`touch-action: pan-y`).
- **Flip:** tap/click or `Enter` / `Space` flips the card in 3D (`rotateY(180deg)`), updating `aria-pressed` and hiding the inactive face from assistive tech.
- **Lifecycle:** pauses via `IntersectionObserver` when off-screen and `visibilitychange` when the tab is hidden; re-measures through `ResizeObserver` / resize / orientation change.
- **Reduced motion:** no sway, no drag/throw movement, static vertical lanyard, instant flip only (tap/click/keyboard). Changing the OS setting switches modes live.

### Removing the badge

1. Delete the CSS block starting with `/* ===== ABOUT HANGING ID BADGE (prefix: ab-id)` in `index.html` (ends right before `</style>`).
2. Delete the HTML block starting with `<!-- ===== ABOUT HANGING ID BADGE (prefix: ab-id)` inside `#about`, through its matching closing `</div>` before the bio column.
3. Delete the script comment and `<script src="assets/about-id-badge.js"></script>` near the end of `index.html`.
4. Delete `assets/about-id-badge.js` and, if desired, the portrait file.

## Device & Browser Compatibility

- `viewport-fit=cover` with `env(safe-area-inset-*)` padding for notched phones.
- `overflow-x: clip` (with `hidden` fallback) and vertical reveal animations below 1260px to prevent mobile shrink-to-fit / horizontal overflow.
- Safe-area aware container padding, mobile menu, pinned stages, hero, and 404 page.
- `.form-input` uses `1rem` (16px) so iOS Safari does not zoom on focus.
- Mobile menu: scroll lock, short-landscape scrollable layout, résumé link, ARIA state updates, closes on navigation / `Escape` / desktop resize.
- Touch: pinch-zoom preserved (`pan-y pinch-zoom`), 44px arrow controls, enlarged chip/dot hit areas.
- Short viewports and landscape phones: pinned Skills/Projects sections drop to a static readable grid; narrow short tablets get the same fallback.
- Short desktop windows: compact Skills header and height-aware Projects cards so content never clips or overlaps dots/nav.
- `prefers-reduced-motion`: disables smooth scrolling, reveals, particles, float/bounce, text typing, pinned animations, and all non-essential transitions.
- `404.html` is responsive, scrollable, safe-area aware, and links to `/Shawn-Portfolio/`.

## Project Structure

```
index.html                              Single-page portfolio (styles + markup + core scripts)
404.html                                Responsive GitHub Pages 404 page
manifest.json                           PWA manifest
robots.txt / sitemap.xml                SEO files
Flores CV.pdf                           Downloadable résumé
shawn cv pic.jpg                        Hero portrait + badge photo fallback
924158820_..._n.jpg                     ID badge portrait
assets/
  about-id-badge.js                     Interactive ID badge (ab-id)
  hero-name3d.js                        Hero name tilt (name3d)
  projects-fan.js                       Projects card-fan carousel (pfc)
  skills-story/pss-story.js             Skills pinned scroll story (pss)
  hero-layers/pfs-layer-01..04.svg      Hero parallax layers (pfs)
  media/motionsites-bg.mp4              Ambient video background
.github/workflows/deploy.yml            GitHub Pages deployment workflow
CHANGELOG.md                            Release notes and change history
```

## Local Preview

```bash
python -m http.server 8000
# open http://localhost:8000/
```

## Deploy

The workflow in `.github/workflows/deploy.yml` runs on pushes to `main` and publishes the repository root to the `gh-pages` branch via `peaceiris/actions-gh-pages`. GitHub Pages serves that branch.

1. Commit and push to `main`.
2. Confirm the **Deploy Static Portfolio to GitHub Pages** action passes.
3. Live site: https://rizzler14.github.io/Shawn-Portfolio/

> The repository was renamed from `heavydirtysoul123` to `Rizzler14`; the old `heavydirtysoul123.github.io` Pages URL no longer resolves, so canonical site URLs use `rizzler14.github.io`.

## Before Going Live

- Replace `YOUR_FORM_ID` in the contact form fetch URL (`https://formspree.io/f/YOUR_FORM_ID`) in `index.html` with your real Formspree form ID.

## Feature Prefixes / Removable Blocks

| Prefix | Feature | Where |
|---|---|---|
| `pfs` | Hero parallax focus layers | `index.html` CSS + inline script; `assets/hero-layers/` |
| `pss` | Skills pinned scroll story | `index.html` CSS/HTML; `assets/skills-story/pss-story.js` |
| `pfc` | Projects card-fan carousel | `index.html` CSS/HTML; `assets/projects-fan.js` |
| `name3d` | Hero name 3D cursor tilt | `index.html` CSS; `assets/hero-name3d.js` |
| `abr` | About gentle reveal | `index.html` CSS; inline script |
| `ab-id` | About hanging ID badge | `index.html` CSS/HTML; `assets/about-id-badge.js` |
| `site-bg` | Ambient background video | `index.html` CSS/HTML; `assets/media/motionsites-bg.mp4` |

The `pfs`, `pss`, `pfc`, `name3d`, `abr`, and `ab-id` blocks carry `— remove this block to undo` markers in `index.html`.
