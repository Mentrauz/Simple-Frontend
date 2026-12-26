// The web page drawn on the slab, in page pixels (1280 x 800) on a 12-column grid.
// Every plate, the Inspect labels and the SVG fallback read from here.

import type { Project } from "@/lib/work"

export const PAGE = { w: 1280, h: 800, margin: 64, gutter: 16, cols: 12 }
export const COL = (PAGE.w - PAGE.margin * 2 - PAGE.gutter * (PAGE.cols - 1)) / PAGE.cols

export type Rect = { x: number; y: number; w: number; h: number; r: number }

/** Left edge of column `i` (0-based). */
export const colX = (i: number) => PAGE.margin + i * (COL + PAGE.gutter)
const span = (col: number, n: number, y: number, h: number, r = 8): Rect => ({
  x: colX(col),
  y,
  w: n * COL + (n - 1) * PAGE.gutter,
  h,
  r,
})

export const BLOCKS = {
  nav: span(0, 12, 40, 36, 4),
  headline: span(0, 9, 140, 188, 6),
  paragraph: span(0, 6, 350, 58, 4),
  primary: span(0, 2, 434, 54, 12),
  secondary: span(2, 2, 434, 54, 12),
  curve: span(9, 3, 140, 348, 10),
  switch: { x: 1016, y: 45, w: 50, h: 28, r: 14 } as Rect,
  motion: { x: 1166, y: 45, w: 50, h: 28, r: 14 } as Rect,
}

const PROJECT_CARDS: { name: string; slug: Project["slug"] }[] = [
  { name: "Agent-HUB", slug: "agent-hub" },
  { name: "HireME", slug: "hireme" },
  { name: "Optimise-Windows", slug: "optimise-windows" },
]

export const CARDS = PROJECT_CARDS.map(({ name, slug }, i) => {
  const box = span(i * 4, 4, 528, 208, 14)
  return {
    name,
    slug,
    box,
    thumb: { x: box.x + 12, y: box.y + 12, w: box.w - 24, h: 128, r: 6 } as Rect,
  }
})

/**
 * The loose parts of the Components plate, in the order the store, the drawing and the page's
 * controls share. `show` (plate units) and `scale` are how each is composed when presented.
 */
export const PARTS: { rect: Rect; show: [number, number, number]; scale: number }[] = [
  { rect: BLOCKS.primary, show: [-1.18, 0.5, 0.5], scale: 2.85 },
  { rect: BLOCKS.secondary, show: [-0.66, -0.02, 0.1], scale: 2.45 },
  { rect: BLOCKS.switch, show: [0.55, 0.42, 0.7], scale: 6.2 },
  { rect: BLOCKS.motion, show: [1.45, 0.1, 0.25], scale: 5.1 },
  { rect: CARDS[0].box, show: [-1.45, -0.71, 0.05], scale: 1.3 },
  { rect: CARDS[1].box, show: [0.02, -0.66, 0.55], scale: 1.3 },
  { rect: CARDS[2].box, show: [1.5, -0.71, 0.2], scale: 1.3 },
]

/** Registration screws that hold the stack together. */
export const SCREWS = [
  [30, 30],
  [PAGE.w - 30, 30],
  [30, PAGE.h - 30],
  [PAGE.w - 30, PAGE.h - 30],
] as const

const HEADLINE = "I build interfaces you can take apart"
/** The headline broken into lines after the given words, counted from 1. */
const breakAfter = (...after: number[]) => {
  const words = HEADLINE.split(" ")
  return [0, ...after].map((from, i) => words.slice(from, after[i]).join(" "))
}

export const COPY = {
  name: "Soumya Singh",
  // The page's column is narrow and takes three lines; the slab's headline is wide and takes two.
  pageHeadline: breakAfter(2, 4),
  headline: breakAfter(3),
  paragraph: ["Soumya Singh, web developer in Bengaluru.", "Scroll to separate this page into its layers."],
  primary: "Take it apart",
  secondary: "Email me",
  switch: "Inspect",
  motion: "Motion",
  link: "LinkedIn",
}

export const LAYERS = [
  { name: "Structure", text: "Every block sits on one 12-column grid, so things line up on any screen." },
  { name: "Colour", text: "One accent and a short set of neutrals. Light and dark share the same tokens." },
  { name: "Type", text: "One variable font. The headline changes width without loading a second file." },
  { name: "Components", text: "Buttons, switches and cards that work by keyboard as well as by mouse." },
  { name: "Motion", text: "Each scroll moves one step. Scroll back to reverse it, or turn motion off." },
]

/** The etched easing curve, as cubic bezier points in page pixels. */
export const CURVE = (() => {
  const c = BLOCKS.curve
  const p0 = [c.x + 28, c.y + c.h - 40]
  const p3 = [c.x + c.w - 28, c.y + 40]
  return [p0, [p0[0] + (p3[0] - p0[0]) * 0.65, p0[1]], [p3[0] - (p3[0] - p0[0]) * 0.65, p3[1]], p3] as [number, number][]
})()

/** Progress of the curve above after a given share of the time (both 0 to 1). */
export function ease(time: number) {
  let lo = 0
  let hi = 1
  for (let i = 0; i < 24; i++) {
    const u = (lo + hi) / 2
    const x = 3 * (1 - u) * (1 - u) * u * 0.65 + 3 * (1 - u) * u * u * 0.35 + u * u * u
    if (x < time) lo = u
    else hi = u
  }
  return lo * lo * (3 - 2 * lo)
}

/** Page pixels to plate units (the plate is 3.2 x 2). */
export const UNIT = 400
export const toX = (px: number) => px / UNIT - PAGE.w / UNIT / 2
export const toY = (py: number) => PAGE.h / UNIT / 2 - py / UNIT
