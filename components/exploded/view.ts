// Scroll stage t: 0 hero, 1 exploded, 2..6 one stop per layer, 7 reassembled.
import { toX, toY } from "./layout"

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (v: number) => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}
export const mix = (a: number, b: number, k: number) => a + (b - a) * k

export const separation = (t: number) => smooth((t - 0.05) / 0.95) * (1 - smooth((t - 6.6) / 0.4))
/** How long a stop holds its plate still, either side of it. */
const HOLD = 0.1
// 0 in the stack, 1 presented. A plate is home halfway to the next stop, before that one leaves.
export const focus = (t: number, i: number) => smooth((0.5 - Math.abs(t - (i + 2))) / (0.5 - HOLD))
/**
 * The path of a presented plate, from its focus. It drawers down out of the stack within its
 * own plane, and only once clear of the plates in front does it grow, turn and come forward.
 * The two overlap a little, so it never stops on the way. The way back is the same path.
 */
export const drawer = (w: number) => ({ slide: 1 - (1 - clamp(w / 0.55)) ** 2, come: clamp((w - 0.38) / 0.62) ** 2 })
/**
 * How far down plate `i` slides, in plate units: its own height, plus how much lower the front
 * plate looks on screen from this camera angle. `gap` is the distance between plates.
 */
export const slideDistance = (i: number, gap: number, az: number, el: number) =>
  (2 + ((4 - i) * gap * Math.tan((el * Math.PI) / 180)) / Math.cos((az * Math.PI) / 180)) / 0.9 + 0.25
/** How far the stack has shrunk into the small locator drawing. */
export const locator = (t: number) => smooth((t - 1.05) / 0.4) * (1 - smooth((t - 6.55) / 0.35))
export const beadAt = (t: number) => 0.12 * clamp(t / 5.4) + 0.76 * smooth((t - 5.4) / 1.2) + 0.12 * clamp((t - 6.6) / 0.4)
export const condense = (t: number) => mix(117, 98, smooth(t))

/** A short, scroll-tied settle for each layer as the finished slab comes into view. */
export const layerReveal = (t: number, layer: number) => smooth((t - layer * 0.045) / 0.34)

/** A framing: camera angle, where the object sits on screen, and how much world must fit. */
export type View = { az: number; el: number; cx: number; cy: number; w: number; h: number }
const FOV_HERO = 22
const FOV_ISO = 13

type Views = Record<"hero" | "apart" | "stop" | "end", View>
export const WIDE: Views = {
  hero: { az: -30, el: 16, cx: 0.72, cy: 0.49, w: 5.55, h: 3.1 },
  apart: { az: 50, el: 21, cx: 0.645, cy: 0.52, w: 7.7, h: 4.7 },
  stop: { az: 34, el: 19, cx: 0.665, cy: 0.615, w: 6.1, h: 4.1 },
  end: { az: -17, el: 27, cx: 0.69, cy: 0.52, w: 5.6, h: 3.4 },
}
export const NARROW: Views = {
  hero: { az: -24, el: 16, cx: 0.5, cy: 0.56, w: 3.45, h: 2.7 },
  apart: { az: 50, el: 21, cx: 0.5, cy: 0.54, w: 5.2, h: 4.3 },
  stop: { az: 30, el: 19, cx: 0.5, cy: 0.67, w: 3.55, h: 3.5 },
  end: { az: -17, el: 27, cx: 0.5, cy: 0.56, w: 3.5, h: 2.8 },
}

export function viewAt(t: number, v: Views) {
  const a = smooth(t)
  const stop = smooth((t - 1.05) / 0.4) * (1 - smooth((t - 6.55) / 0.35))
  const e = smooth((t - 6.55) / 0.45)
  const get = (k: keyof View) => mix(mix(mix(v.hero[k], v.apart[k], a), v.stop[k], stop), v.end[k], e)
  return {
    az: get("az"),
    el: get("el"),
    cx: get("cx"),
    cy: get("cy"),
    w: get("w"),
    h: get("h"),
    fov: mix(mix(FOV_HERO, FOV_ISO, a), FOV_HERO, e),
    stop,
  }
}

/** Orthographic axes for the SVG drawing, matching the camera angle. */
export function axes(azDeg: number, elDeg: number) {
  const az = (azDeg * Math.PI) / 180
  const el = (elDeg * Math.PI) / 180
  return {
    right: [Math.cos(az), 0, -Math.sin(az)],
    up: [-Math.sin(az) * Math.sin(el), Math.cos(el), -Math.cos(az) * Math.sin(el)],
  }
}

/** SVG matrix that lays page pixels onto a plate at depth z. */
export const planeMatrix = (az: number, el: number, z: number) => `matrix(${planeValues(az, el, z).join(" ")})`

export function planeValues(az: number, el: number, z: number) {
  const { right: r, up: u } = axes(az, el)
  const ox = toX(0)
  const oy = toY(0)
  const k = toX(1) - toX(0)
  const e = r[0] * ox + r[1] * oy + r[2] * z
  const f = -(u[0] * ox + u[1] * oy + u[2] * z)
  return [r[0] * k, -u[0] * k, r[1] * k, u[1] * k, e, f]
}
