import { ADDRESS, LINKEDIN, LINKS } from "@/lib/site"
import { BLOCKS, CARDS, COPY, CURVE, PAGE, PARTS, SCREWS, toX, toY, type Rect } from "./layout"
import type { Corners } from "./controls"
import type { Store } from "./store"
import { NARROW, WIDE, drawer, focus, layerReveal, locator, mix, planeMatrix, planeValues, separation, slideDistance, smooth, viewAt } from "./view"
import styles from "./exploded.module.css"

const curvePath = `M${CURVE[0]} C${CURVE[1]} ${CURVE[2]} ${CURVE[3]}`
const box = (r: { x: number; y: number; w: number; h: number; r: number }) => ({ x: r.x, y: r.y, width: r.w, height: r.h, rx: r.r })
const plate = { x: 0, y: 0, width: PAGE.w, height: PAGE.h, rx: 36 }
const GAP = 0.86
const SHADES = ["var(--x-accent)", "var(--x-slate)", "var(--x-sand)"]

/** Paper, parts and lettering of the finished page, in page pixels. */
function Paper() {
  return (
    <g fill="var(--x-paperText)" stroke="none">
      {CARDS.map((c, i) => (
        <rect key={c.name} {...box(c.thumb)} fill={SHADES[i]} />
      ))}
      <text x={PAGE.margin} y={67} fontSize={24} fontWeight={650}>
        {COPY.name}
      </text>
      <text x={430} y={65} fontSize={18} fontWeight={500} xmlSpace="preserve">
        {LINKS.map(([label]) => label).join("     ")}
      </text>
      {COPY.headline.map((l, i) => (
        <text key={l} x={BLOCKS.headline.x} y={BLOCKS.headline.y + 74 + i * 93} fontSize={86} fontWeight={600} textLength={i ? 760 : 700}>
          {l}
        </text>
      ))}
      {COPY.paragraph.map((l, i) => (
        <text key={l} x={BLOCKS.paragraph.x} y={BLOCKS.paragraph.y + 20 + i * 32} fontSize={22} fill="var(--x-paperMuted)">
          {l}
        </text>
      ))}
    </g>
  )
}

/**
 * The loose parts. Each has an outer group that drawSlab places and an inner one for hover and
 * press. Lettering and knobs on buttons and switches show only once the plate is presented.
 */
function Parts() {
  const button = (i: number, r: Rect, fill: string, text: string) => (
    <g data-part={i}>
      <g className={styles.fx}>
        <rect {...box(r)} fill={fill} />
        <text className={styles.shown} x={r.x + r.w / 2} y={r.y + r.h / 2 + 8} fontSize={23} fontWeight={600} textAnchor="middle">
          {text}
        </text>
      </g>
    </g>
  )
  const toggle = (i: number, r: Rect, fill: string) => (
    <g data-part={i}>
      <g className={styles.fx}>
        <rect {...box(r)} fill={fill} />
        <circle className={`${styles.shown} ${styles.knob}`} cx={r.x + 14} cy={r.y + 14} r={11} fill="var(--x-onAccent)" />
      </g>
    </g>
  )
  return (
    <>
      {button(0, BLOCKS.primary, "var(--x-accent)", COPY.primary)}
      {button(1, BLOCKS.secondary, "var(--x-ceramic)", COPY.secondary)}
      {toggle(2, BLOCKS.switch, "var(--x-stone)")}
      {toggle(3, BLOCKS.motion, "var(--x-accent)")}
      {CARDS.map((c, i) => (
        <g key={c.name} data-part={4 + i}>
          <g className={styles.fx}>
            <rect {...box(c.box)} fill="var(--x-ceramic)" />
            <rect {...box(c.thumb)} fill={SHADES[i]} />
            <text x={c.box.x + 18} y={c.box.y + 178} fontSize={24} fontWeight={600} fill="var(--x-paperText)" stroke="none">
              {c.name}
            </text>
          </g>
        </g>
      ))}
    </>
  )
}

/** The finished page seen straight on: the front face of the flat fallback used for contact. */
// The aluminium is pale in both themes here, so its engraving stays dark in both.
const ENGRAVE = "rgba(22,30,38,0.66)"

export function PageFace() {
  return (
    <svg className={styles.face} viewBox={`-8 -8 ${PAGE.w + 16} ${PAGE.h + 16}`} aria-hidden="true">
      <rect {...plate} fill="var(--x-paper)" />
      <Paper />
      <Parts />
      <path d={curvePath} fill="none" stroke="var(--x-etch)" strokeWidth={5} />
    </svg>
  )
}

/** One slice through the slab's thickness, so it keeps a body when edge-on. */
export function SideWall({ z }: { z: number }) {
  return (
    <svg className={styles.wall} style={{ transform: `translateZ(${z}px)` }} viewBox={`-8 -8 ${PAGE.w + 16} ${PAGE.h + 16}`} aria-hidden="true">
      <rect {...plate} fill="var(--x-stone)" />
    </svg>
  )
}

/** The maker's plate on the back of the slab. */
export function PlateFace() {
  return (
    <svg className={styles.face} viewBox={`-8 -8 ${PAGE.w + 16} ${PAGE.h + 16}`} aria-hidden="true">
      <rect {...plate} fill="var(--x-alu)" />
      <g fill="none" stroke={ENGRAVE}>
        <rect x={56} y={56} width={PAGE.w - 112} height={PAGE.h - 112} rx={24} strokeWidth={4} />
        <path d={`M170 400H${PAGE.w - 170}`} strokeWidth={3} />
        {SCREWS.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={20} strokeWidth={3} />
        ))}
      </g>
      <g fill={ENGRAVE} textAnchor="middle">
        <text x={PAGE.w / 2} y={320} fontSize={128} fontWeight={650}>
          {COPY.name}
        </text>
        <text x={PAGE.w / 2} y={520} fontSize={66} fontWeight={600}>
          {ADDRESS}
        </text>
        <text x={PAGE.w / 2} y={626} fontSize={46} fontWeight={550}>
          {LINKEDIN.replace("https://www.", "").replace(/\/$/, "")}
        </text>
      </g>
    </svg>
  )
}

/** Line drawing of the slab: what shows before the 3D is ready, or instead of it. */
export default function Fallback({ exploded }: { exploded: boolean }) {
  const view = exploded ? WIDE.apart : WIDE.hero
  const gap = exploded ? GAP : 0
  // Each entry is one outline on a plate: which layer it belongs to and its depth within it.
  const on = (layer: number, z: number) => ({
    "data-layer": layer,
    "data-z": z,
    transform: planeMatrix(view.az, view.el, z + (layer - 2) * gap),
  })
  const sheet = (layer: number, z: number, depth: number, fill: string) =>
    [0, 0.33, 0.66].map((k) => (
      <g key={k} {...on(layer, z + depth * k)}>
        <rect {...plate} fill={fill} />
      </g>
    ))
  return (
    <svg
      className={styles.drawing}
      data-exploded={exploded}
      viewBox={exploded ? "-3 -2.1 6 4.2" : `${-view.w / 2} ${-view.h / 2} ${view.w} ${view.h}`}
      aria-hidden="true"
    >
      <g data-plate={0}>
        {sheet(0, -0.1, 0.1, "var(--x-alu)")}
        <g {...on(0, 0)} stroke={ENGRAVE}>
          {Object.values(BLOCKS).map((r, i) => (
            <rect key={i} {...box(r)} fill="none" />
          ))}
        </g>
      </g>
      <g data-plate={1}>
        {sheet(1, 0.01, 0.04, "var(--x-enamel)")}
        <g {...on(1, 0.05)}>
          {[BLOCKS.primary, ...CARDS.map((c) => c.thumb)].map((r, i) => (
            <rect key={i} {...box(r)} fill={["var(--x-accent)", ...SHADES][i]} />
          ))}
          {[14, 104].map((y, i) => (
            <rect key={y} x={BLOCKS.headline.x} y={BLOCKS.headline.y + y} width={i ? 772 : 706} height={68} rx={8} fill="var(--x-slate)" />
          ))}
          {[4, 36].map((y, i) => (
            <rect key={y} x={BLOCKS.paragraph.x} y={BLOCKS.paragraph.y + y} width={i ? 486 : 450} height={18} rx={6} fill="var(--x-stone)" />
          ))}
        </g>
      </g>
      <g data-plate={2}>
        {sheet(2, 0.055, 0.03, "var(--x-paper)")}
        <g {...on(2, 0.085)}>
          <Paper />
        </g>
      </g>
      <g data-plate={3}>
        <g {...on(3, 0.17)}>
          <Parts />
        </g>
      </g>
      <g data-plate={4}>
        <g {...on(4, 0.2)} fill="none">
          <rect {...plate} />
          <path d={curvePath} stroke="var(--x-accentText)" strokeWidth={2} />
        </g>
        {/* Nearly in the plane of the paper: at glass depth the slant would carry them over the name. */}
        <g {...on(4, 0.1)}>
          {SCREWS.map(([x, y]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={20} fill="var(--x-alu)" />
          ))}
        </g>
      </g>
    </svg>
  )
}

/** Where part `i` of the drawing falls on screen. */
export function drawnCorners(svg: SVGSVGElement, i: number, lifted: boolean): Corners {
  const m = svg.querySelector<SVGGElement>(`[data-part="${i}"]`)!.getScreenCTM()!
  const r = PARTS[i].rect
  // As far as `.fx[data-lift]` raises it, so the outline goes with the part.
  const up = lifted ? 6 : 0
  return [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x, r.y + r.h],
  ].map(([x, y]) => [m.a * x + m.c * (y - up) + m.e, m.b * x + m.d * (y - up) + m.f]) as Corners
}

/** Shows what the visitor has done to the parts, and composes them as the plate comes forward. */
function drawParts(svg: SVGSVGElement, t: number, narrow: boolean, store: Store) {
  const come = drawer(focus(t, 3)).come
  const spread = smooth((come - 0.3) / 0.7)
  const shrink = narrow ? mix(1, 0.8, spread) : 1
  svg.toggleAttribute("data-out", come > 0)
  PARTS.forEach(({ rect, show, scale }, i) => {
    const el = svg.querySelector<SVGGElement>(`[data-part="${i}"]`)!
    const home = [toX(rect.x + rect.w / 2), toY(rect.y + rect.h / 2)]
    // Plate units back to page pixels.
    const x = (mix(home[0], show[0], spread) * shrink - toX(0)) * 400
    const y = (toY(0) - mix(home[1], show[1], spread) * shrink) * 400
    const k = mix(1, scale, spread) * shrink
    if (spread > 0) el.setAttribute("transform", `translate(${x} ${y}) scale(${k}) translate(${-(rect.x + rect.w / 2)} ${-(rect.y + rect.h / 2)})`)
    else el.removeAttribute("transform")
    el.firstElementChild!.toggleAttribute("data-lift", store.lifts[i])
  })
  svg.toggleAttribute("data-swap", store.swap)
  for (const [i, real] of [store.inspect, store.motion].entries()) svg.querySelector(`[data-part="${2 + i}"]`)!.setAttribute("data-on", String(store.flips[i] ?? real))
  store.kicks.forEach((kick, i) => {
    if (kick) svg.querySelector(`[data-part="${i}"] > g`)?.animate?.([{ scale: 1 }, { scale: 0.94 }, { scale: 1 }], { duration: 220 })
    store.kicks[i] = false
  })
}

/** Takes the drawing apart for stage `t`, with the same choreography as the 3D. */
export function drawSlab(svg: SVGSVGElement, t: number, narrow: boolean, store: Store) {
  const { width, height } = svg.getBoundingClientRect()
  if (!width || !height) return
  const v = viewAt(t, narrow ? NARROW : WIDE)
  const h = Math.max(v.h, (v.w * height) / width)
  const w = (h * width) / height
  svg.setAttribute("data-live", "")
  svg.setAttribute("viewBox", `${-v.cx * w} ${-v.cy * h} ${w} ${h}`)
  const s = separation(t)
  const F = locator(t)
  const scale = mix(1, narrow ? 0.4 : 0.35, F)
  const ox = (narrow ? 0 : 0.13) * w * F
  const oy = -(narrow ? 0.43 : 0.375) * h * F
  const gap = GAP * mix(1, 1.3, F) * s
  for (const el of svg.querySelectorAll<SVGGElement>("[data-layer]")) {
    const layer = Number(el.dataset.layer)
    const z = Number(el.dataset.z)
    const { slide, come } = drawer(focus(t, layer))
    const reveal = layerReveal(t, layer)
    const revealScale = mix(0.965, 1, reveal)
    const stacked = planeValues(v.az, v.el, z + (layer - 2) * gap).map((n) => n * scale * revealScale)
    stacked[4] += ox
    stacked[5] += oy + slide * slideDistance(layer, gap, v.az, v.el) * Math.cos((v.el * Math.PI) / 180) * scale + (1 - reveal) * 0.055
    const shown = planeValues(v.az - 18, v.el - 6, z - [-0.05, 0.03, 0.07, 0.17, 0.2][layer])
    el.setAttribute("transform", `matrix(${stacked.map((n, i) => mix(n, shown[i], come)).join(" ")})`)
  }
  // Paint order is depth here: a plate coming forward is drawn last, one still drawering keeps its place.
  const groups = [...svg.querySelectorAll<SVGGElement>(":scope > [data-plate]")]
  const rank = (g: SVGGElement) => Number(g.dataset.plate) + (drawer(focus(t, Number(g.dataset.plate))).come > 0 ? 5 : 0)
  const ordered = [...groups].sort((a, b) => rank(a) - rank(b))
  if (ordered.some((g, i) => g !== groups[i])) svg.append(...ordered)
  drawParts(svg, t, narrow, store)
}
