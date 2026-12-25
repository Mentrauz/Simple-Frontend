// The real HTML controls laid over the Components parts, for the 3D and for the drawing alike.
import { PARTS } from "./layout"
import { focus } from "./view"

/** Screen positions of a part's top left, top right and bottom left corners. */
export type Corners = [[number, number], [number, number], [number, number]]

/** The controls only exist while the Components plate is all but fully presented. */
export const settled = (t: number) => focus(t, 3) > 0.9

/** Lays each child of `host` over its part, or takes them all out of reach. */
export function placeControls(host: HTMLElement, live: boolean, corners: (i: number) => Corners) {
  host.toggleAttribute("data-live", live)
  host.inert = !live
  if (!live) return
  PARTS.forEach(({ rect }, i) => {
    const el = host.children[i] as HTMLElement | undefined
    if (!el) return
    const [[x, y], [rx, ry], [bx, by]] = corners(i)
    const w = Math.hypot(rx - x, ry - y)
    const h = Math.hypot(bx - x, by - y)
    el.style.width = `${w.toFixed(1)}px`
    el.style.height = `${h.toFixed(1)}px`
    el.style.borderRadius = `${((rect.r * w) / rect.w).toFixed(1)}px`
    // A parallelogram: close enough to the part's face in this shallow perspective.
    el.style.transform = `matrix(${(rx - x) / w}, ${(ry - y) / w}, ${(bx - x) / h}, ${(by - y) / h}, ${x.toFixed(1)}, ${y.toFixed(1)})`
  })
}
