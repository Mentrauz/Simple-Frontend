# Code map

Soumya Singh's portfolio (Next.js App Router): a homepage built around a take-apart 3D slab with an SVG fallback, plus four project case studies.
**Update this file when files are added, moved, removed or change purpose.**

## Where to look

| Task | Open |
| --- | --- |
| Project / case-study text, links, code excerpts, plate screenshots and cut-outs | `lib/work.ts` |
| Add or rename a project | `lib/work.ts`, `app/work/[slug]/page.tsx` (`DEMOS`); cards below |
| The three project cards on the slab (each `slug` must match one in `lib/work.ts`) | `components/exploded/layout.ts` (`CARDS`, `PARTS`), `components/exploded/model.ts` (`picture`) |
| Add or change a case-study demo | `components/work/demos/`, `DEMOS` in `app/work/[slug]/page.tsx`, `demo` in `lib/work.ts` |
| Add a playground experiment | `components/sections/Playground.tsx`, `components/sections/experiments/`, `components/sections/playground.module.css` |
| Theme colours (light and dark) | `components/exploded/theme.ts`; theme colour in `public/site.webmanifest` is separate |
| Fonts | `components/exploded/fonts.ts`, `app/layout.tsx` |
| Hero and layer copy | `components/exploded/layout.ts` (`COPY`, `LAYERS`); the page introduction and slab lettering have separate copy |
| Email / LinkedIn | `lib/site.ts` |
| Link previews / site address | `SITE_URL` in `lib/site.ts`, `metadata` in `app/layout.tsx`, `generateMetadata` in `app/work/[slug]/page.tsx`, `public/og/` |
| 3D model | `components/exploded/model.ts`, `components/exploded/geometry.ts`, `components/exploded/textures.ts` |
| Lights, camera setup, contact-scene camera | `components/exploded/Scene.tsx` |
| Camera angles, framing and choreography per scroll stage | `components/exploded/view.ts` |
| SVG drawing shown instead of / before the 3D | `components/exploded/Fallback.tsx` |
| Scroll position to animation | `components/exploded/ExplodedPage.tsx`, `components/exploded/ContactScene.tsx` |
| Window-light background and its veil | `components/site/Backdrop.tsx`; colours `wall` and `lit` in `components/exploded/theme.ts` |
| Header clear or solid, current nav link | `components/site/lit.ts` (`data-lit` marks the lit scenes) |
| Layer rail and "Skip to work" | `components/exploded/ExplodedPage.tsx`, `.rail` in `exploded.module.css` |
| Smooth scrolling, snapping to stops, `#section` links, far-jump crossfade | `components/site/scroll.ts` |
| Pinning and section heights | `components/exploded/exploded.module.css` |
| Nav links and switches | `components/site/Nav.tsx`; the links (also drawn on the slab) are `LINKS` in `lib/site.ts` |
| Motion / Inspect preferences | `components/site/prefs.ts`, `components/site/InspectLayer.tsx`, `components/site/sweep.ts` |
| When the 3D is given up (slow or software GPU) | `components/exploded/gpu.ts`, frame timing in `components/exploded/Scene.tsx` |

## Root

- `.gitignore` — ignores dependencies, build output, env files, `next-env.d.ts`.
- `.oxlintrc.json` — oxlint rules (react, nextjs, jsx-a11y, typescript, import); run with `npm run lint`.
- `AGENTS.md` — agent instructions: read the Next.js docs in node_modules before writing code.
- `README.md` — what the site is, how to run it, how it is built and deployed.
- `package.json` — scripts (dev, build, start, lint) and dependencies (three, react-three, framer-motion, lenis).
- `package-lock.json` — npm lockfile.
- `next.config.mjs` — turns image optimisation off.
- `postcss.config.mjs` — Tailwind PostCSS plugin.
- `tsconfig.json` — strict TypeScript; `@/*` maps to the repo root.

## app/

- `app/layout.tsx` — root layout: metadata and link-preview defaults, favicons, fonts, `SmoothScroll`, `Nav` and `Backdrop` on every route.
- `app/page.tsx` — homepage section order: ExplodedPage, Work, Playground, HowBuilt, About, ContactScene; home canonical URL.
- `app/globals.css` — Tailwind reset only, skip link, focus scroll margins, far-jump crossfade.
- `app/not-found.tsx` — 404 page.
- `app/not-found.module.css` — styles for `app/not-found.tsx` (blank back plate).
- `app/work/[slug]/page.tsx` — case-study template, static params and metadata; `DEMOS` maps slug to demo.
- `app/work/[slug]/case.module.css` — styles for `app/work/[slug]/page.tsx`.
- `app/sitemap.ts` — `/sitemap.xml`: the homepage and every case study.
- `app/robots.ts` — `/robots.txt`: allows all, links the sitemap.

## lib/

- `lib/work.ts` — all project data: `PROJECTS`, `Project`, `Rect`, `getProject`, `nextProject`.
- `lib/site.ts` — `SITE_URL` (from Vercel, server only), `ADDRESS`, `EMAIL`, `LINKEDIN` and the nav `LINKS`.

## components/exploded/ (the slab: hero, take-apart and contact)

- `components/exploded/ExplodedPage.tsx` — hero and take-apart DOM; scroll to stage number; hover/click controls over the parts.
- `components/exploded/ContactScene.tsx` — `#contact` section: slab turns over on scroll; email and copy-address buttons.
- `components/exploded/Stage.tsx` — cross-fades the drawing and the lazy-loaded 3D; error boundary and lost-context retry.
- `components/exploded/Scene.tsx` — R3F canvas: render loop, springs, camera, lights, HTML labels, GPU speed test.
- `components/exploded/model.ts` — `buildModel`: plates, parts, glass curve and bead, screws, dimensions, per-frame `update`.
- `components/exploded/geometry.ts` — three.js helpers: `shapeOf`, `plateShape`, `slab`, `outline`, `lines`.
- `components/exploded/textures.ts` — canvas-drawn textures: paper, brushed metal, maker's plate, lettering.
- `components/exploded/Fallback.tsx` — SVG version: `drawSlab` choreography; `PageFace`, `PlateFace`, `SideWall` for contact.
- `components/exploded/controls.ts` — `placeControls` lays real buttons over the Components parts; `settled`.
- `components/exploded/layout.ts` — slab geometry in page pixels and its copy: `BLOCKS`, `CARDS`, `PARTS`, `COPY`, `LAYERS`.
- `components/exploded/view.ts` — stage maths: `WIDE`/`NARROW` camera views, `viewAt`, `focus`, `drawer`, SVG projection.
- `components/exploded/theme.ts` — light/dark colour tokens (`THEMES`) and `themeCss` (the `--x-*` variables).
- `components/exploded/store.ts` — mutable state shared by page and render loop, so scrolling never re-renders.
- `components/exploded/useStage.ts` — hook deciding whether to mount the 3D, feeding prefs and pointer; also `useMedia`.
- `components/exploded/slot.ts` — `useSlot`: only the most visible claimant holds a WebGL canvas.
- `components/exploded/gpu.ts` — `use3d` WebGL2/software-renderer probe, `give3dUp`, `retry3d`.
- `components/exploded/fonts.ts` — `archivo` and `mono` Google fonts.
- `components/exploded/exploded.module.css` — used by ExplodedPage, ContactScene, Stage, Fallback, Scene: layout, pinning, labels, drawing.

## components/site/ (site-wide behaviour)

- `components/site/Nav.tsx` — header, menu, Inspect/Motion switches, skip link; injects `themeCss`; mounts InspectLayer.
- `components/site/InspectLayer.tsx` — Inspect overlay: size boxes over `[data-measure]` elements; drives the sweep.
- `components/site/prefs.ts` — `usePrefs`: inspect/motion state, `data-*` on `<html>`, localStorage, reading position kept.
- `components/site/scroll.ts` — Lenis setup and stop snapping via `data-stage`, `data-ends`, `data-free`; `travel`, `halt`.
- `components/site/Backdrop.tsx` — fixed window-light wall behind every page (`Wall`, also inside the stages on phones) and its veil.
- `components/site/backdrop.module.css` — for Backdrop: sun panes, leaf sway, veil.
- `components/site/lit.ts` — `watchScene`: how much `[data-lit]` sections fill the window, header clear, current section.
- `components/site/SmoothScroll.tsx` — starts `components/site/scroll.ts` while motion is on; halts it on route change.
- `components/site/sweep.ts` — the shared Inspect `sweep` motion value (0 to 1).
- `components/site/site.module.css` — used by Nav and InspectLayer.

## components/sections/ (homepage below the slab)

- `components/sections/Work.tsx` — editorial "Selected work" index; project plates and links to case studies.
- `components/sections/work.module.css` — 12-column, asymmetric project index and its responsive layouts.
- `components/sections/Playground.tsx` — `EXPERIMENTS` list (in page order) and the panel around each.
- `components/sections/playground.module.css` — for Playground; per-experiment grid placement, and the one-line label/slider/value rows inside its panels.
- `components/sections/HowBuilt.tsx` — live page figures (fps, bytes, elements) and accessibility choices.
- `components/sections/how.module.css` — for HowBuilt.
- `components/sections/About.tsx` — bio, contact links, `EXPERIENCE`, education, `QUOTES` (one under the bio, one after the record).
- `components/sections/about.module.css` — for About.

## components/sections/experiments/

- `components/sections/experiments/Spring.tsx` — spring tuner: draggable block, curve, Framer Motion / CSS code.
- `components/sections/experiments/spring-math.ts` — exact damped `spring` solution and `settleTime`.
- `components/sections/experiments/spring.module.css` — for Spring.
- `components/sections/experiments/Material.tsx` — material editor controls, rotation input, no-WebGL flat fallback.
- `components/sections/experiments/MaterialScene.tsx` — the editor's lazy-loaded R3F part and lights.
- `components/sections/experiments/material.module.css` — for Material.
- `components/sections/experiments/Board.tsx` — 12x6 drag/resize grid that prints its CSS.
- `components/sections/experiments/board.module.css` — for Board.
- `components/sections/experiments/TypeLab.tsx` — variable-font width/weight by pointer or sliders.
- `components/sections/experiments/type.module.css` — for TypeLab.
- `components/sections/experiments/FrameGrid.tsx` — expanding 3x3 grid of project screenshots (`FRAMES`).
- `components/sections/experiments/frames.module.css` — for FrameGrid.

## components/work/ (shared UI and case-study pieces)

- `components/work/Plate.tsx` — layered project screenshot that comes apart (homepage and case studies); view transition.
- `components/work/plate.module.css` — for Plate; hover/focus on `[data-plate-host]` separates the layers.
- `components/work/transitions.css` — view-transition animation for the plate between routes (imported by Plate); keeps the page itself in the crossfade so header and wall stay.
- `components/work/ui.module.css` — shared buttons for the hero, layers and contact, plus type, grid, panels and radios for sections, experiments, demos, case and 404 pages; scroll-driven section entrances; homepage contact section overrides.
- `components/work/Choice.tsx` — radio group styled as latching keys.
- `components/work/Range.tsx` — labelled slider.
- `components/work/CodeBlock.tsx` — code with a copy button.
- `components/work/useInView.ts` — IntersectionObserver hook.

## components/work/demos/

- `components/work/demos/NodeCanvas.tsx` — Agent-HUB demo: draggable graph run that pauses for approval.
- `components/work/demos/canvas.module.css` — for NodeCanvas.
- `components/work/demos/Facets.tsx` — HireME demo: faceted filter counts over invented roles.
- `components/work/demos/facets.module.css` — for Facets.
- `components/work/demos/TweakSearch.tsx` — Optimise-Windows demo: search with match reasons; holds the sample tweaks.
- `components/work/demos/fuzzy.ts` — `search` and `isHit`: typo and synonym matching.
- `components/work/demos/search.module.css` — for TweakSearch.
- `components/work/demos/Loudness.tsx` — AI Clipper demo: loudness threshold picks moments.
- `components/work/demos/Framing.tsx` — 16:9 to 9:16 layout preview inside Loudness; exports `LAYOUTS`.
- `components/work/demos/loudness.module.css` — for Loudness and Framing.
- `components/work/demos/useSize.ts` — ResizeObserver size hook (used by NodeCanvas).

## public/

- `public/og/home.jpg` — 1200x630 link-preview image for the homepage (and the default): a capture of the hero, made by hand from the running site.
- `public/og/<slug>.jpg` — link-preview images for the case studies (`agent-hub`, `hireme`, `optimise-windows`, `ai-clipper`): name, summary and light screenshot; made by hand, so remake when those change.
- `public/work/*.webp` — screenshots, `<project>-<screen>[-light|-dark].webp`; used by `lib/work.ts` (plates) and FrameGrid (all of them).
- `public/favicon.ico`, `public/favicon-16x16.png`, `public/favicon-32x32.png`, `public/apple-touch-icon.png` — icons set in `app/layout.tsx`.
- `public/android-chrome-192x192.png`, `public/android-chrome-512x512.png` — icons listed in the web manifest.
- `public/site.webmanifest` — web app manifest, linked from `app/layout.tsx`.
