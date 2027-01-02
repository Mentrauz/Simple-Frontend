// Smooth scrolling, and one gesture for one stop. The page says where the stops are:
//   data-stage  one stop, at its top (the take-apart scene)
//   data-ends   a stop at its first frame and one at its last (contact)
//   data-free   scrolls freely from its first frame to its last, and holds at either end
// A gesture at a stop, or at the end of a free section, leaps to the next one.
import Lenis, { type VirtualScrollData } from "lenis"

const LEAP = 1.1
/** Further than this many screens, a link crossfades instead of flying through everything between. */
const FAR = 2.5
/** A wheel silent for this long (ms) has finished its gesture, momentum and all. */
const QUIET = 120
const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2

/** A stop has one frame; a free section runs from `a` to `b`. `scene` marks stops touch may settle on. */
type Range = { a: number; b: number; scene?: string }

let lenis: Lenis | null = null
let leap: { from: number; to: number } | null = null
/** Set by a leap or by reaching an end: what is left of that gesture is swallowed. */
let held = false
let heldAt = 0
let wheelAt = 0
let wheelDir = 0
let sizes = [0, 0, 0]

const clamp = (y: number) => Math.min(Math.max(0, y), document.documentElement.scrollHeight - innerHeight)
// Rounded up, so a stop is never a hair short of its place.
const firstFrame = (el: Element) => clamp(Math.ceil(el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0) - 0.05))

/** Measured on every gesture: heights change with motion, width and late content. */
function ranges() {
  const list: Range[] = []
  for (const el of document.querySelectorAll("main :is([data-stage], [data-ends], [data-free])")) {
    const a = firstFrame(el)
    const b = Math.max(a, clamp(Math.round(el.getBoundingClientRect().bottom + scrollY - innerHeight)))
    if (el.hasAttribute("data-free")) list.push({ a, b })
    else if (el.hasAttribute("data-ends")) list.push({ a, b: a, scene: "ends" }, { a: b, b, scene: "ends" })
    else list.push({ a, b: a, scene: "stage" })
  }
  return list
}

const flying = () => !!leap && lenis?.isScrolling === "smooth"

/** Sends the page to `to`. `from` is where the opposite gesture would take it back to. */
function fly(to: number, from: number, duration = LEAP) {
  // Lenis learns a new page height late, and would stop short.
  if (lenis!.isScrolling !== "smooth") lenis!.resize()
  leap = { from, to }
  held = true
  heldAt = performance.now()
  lenis!.scrollTo(to, { duration, easing: ease })
}

/** Stops whatever is in motion where it is. */
export function halt() {
  leap = null
  held = false
  lenis?.reset()
}

/** Scrolls to a #section of this page. False when there is no smooth scrolling to do it with. */
export function travel(hash: string) {
  const el = lenis && document.getElementById(decodeURIComponent(hash.slice(1)))
  if (!el) return false
  history[hash === location.hash ? "replaceState" : "pushState"](null, "", hash)
  halt()
  go(firstFrame(el))
  return true
}

/** Flies to `to`, or crossfades there when it is many screens away. */
function go(to: number) {
  if (Math.abs(to - scrollY) <= FAR * innerHeight || !("startViewTransition" in document)) return fly(to, scrollY)
  halt()
  cut(to)
}

/** Crossfades from here to `to`. data-jump picks the animation in globals.css. */
function cut(to: number) {
  const root = document.documentElement
  root.setAttribute("data-jump", "")
  const done = () => root.removeAttribute("data-jump")
  const view = document.startViewTransition(() => {
    // Lenis is told where the page went, so its next move starts from there.
    lenis?.resize()
    lenis?.scrollTo(to, { immediate: true, force: true })
  })
  // The browser may skip the animation (a newer jump, a tab not drawing). The page still moves.
  view.ready.catch(() => {})
  view.finished.then(done, done)
}

/** A scroller of its own under the pointer or the focus that can still move this way. */
function nested(event: Event, dir: number) {
  return event.composedPath().some((node) => {
    if (!(node instanceof HTMLElement) || node === document.body || node === document.documentElement) return false
    if (node.hasAttribute("data-lenis-prevent")) return true
    if (node.scrollHeight <= node.clientHeight + 1 || !/auto|scroll/.test(getComputedStyle(node).overflowY)) return false
    return dir > 0 ? node.scrollTop < node.scrollHeight - node.clientHeight - 1 : node.scrollTop > 0
  })
}

/** True if this wheel event starts a new gesture rather than carrying on the last one. */
function freshWheel(time: number, dir: number, size: number) {
  const gap = time - wheelAt
  const fresh =
    gap > QUIET ||
    (size >= 4 &&
      (dir !== wheelDir ||
        // A new flick over a fading one. Not at once: a flick takes a moment to reach full speed.
        (time - heldAt > 250 && size > Math.max(...sizes) * 2 + 10) ||
        // Wheel notches: big, far apart and not fading, as momentum would be.
        (size >= 50 && size >= sizes[2] && gap > 40)))
  wheelAt = time
  if (size >= 4) wheelDir = dir
  sizes = [sizes[1], sizes[2], size]
  return fresh
}

/** Lenis asks about every wheel, key and touch event. False means it is dealt with here. */
function input({ deltaX, deltaY, event }: VirtualScrollData) {
  const key = event instanceof KeyboardEvent ? event : null
  if (!key && !(event instanceof WheelEvent)) return true
  const wheel = event as WheelEvent
  if (!key && wheel.ctrlKey) return true
  // Sideways scrolling, and anything another part of the page has taken, is left to the browser.
  if (event.defaultPrevented || (!key && wheel.shiftKey) || Math.abs(deltaX) >= Math.abs(deltaY) || nested(event, Math.sign(deltaY))) return false

  const consume = () => {
    if (event.cancelable) event.preventDefault()
    return false
  }
  if (key?.key === "Home" || key?.key === "End") {
    // A held key is one jump.
    if (!key.repeat) go(key.key === "Home" ? 0 : clamp(Infinity))
    return consume()
  }

  const dir = Math.sign(deltaY)
  const size = Math.abs(deltaY)
  // A held-down key is one gesture.
  const fresh = key ? !key.repeat : freshWheel(event.timeStamp, dir, size)
  if (flying()) {
    const { from, to } = leap!
    if (size >= 4 && dir === Math.sign(from - to)) fly(from, to)
    return consume()
  }
  leap = null
  if (held && !fresh) return consume()
  held = false

  const y = lenis!.isScrolling === "smooth" ? lenis!.targetScroll : scrollY
  const list = ranges()
  // The first range with anything left to show in this direction.
  const range = dir > 0 ? list.find((r) => r.b > y + 2) : list.findLast((r) => r.a < y - 2)
  if (!range) return true
  if (dir > 0 ? range.a > y + 2 : range.b < y - 2) {
    if (size >= 4) fly(dir > 0 ? range.a : range.b, y)
    return consume()
  }
  const edge = dir > 0 ? range.b : range.a
  if ((lenis!.targetScroll + deltaY - edge) * dir < 0) return true
  lenis!.scrollTo(edge, { programmatic: false, lerp: lenis!.options.lerp })
  held = true
  heldAt = performance.now()
  return consume()
}

/** Touch scrolls natively. If it comes to rest between two stops of a scene, finish the move. */
function touch(signal: AbortSignal) {
  let down = false
  let dragged = false
  let timer: ReturnType<typeof setTimeout>
  const settle = () => {
    if (!dragged || down) return
    dragged = false
    const y = scrollY
    const list = ranges()
    const i = list.findIndex((r) => r.a > y + 2)
    const before = list[i - 1]
    const after = list[i]
    if (!before?.scene || before.scene !== after?.scene || y <= before.b + 2) return
    fly(y - before.b < after.a - y ? before.b : after.a, y, 0.6)
  }
  const rest = () => {
    clearTimeout(timer)
    if (dragged && !down) timer = setTimeout(settle, 160)
  }
  const options = { signal, passive: true }
  addEventListener(
    "touchstart",
    () => {
      down = true
      clearTimeout(timer)
      if (lenis?.isScrolling === "smooth") halt()
    },
    options,
  )
  addEventListener("touchmove", () => (dragged = true), options)
  for (const name of ["touchend", "touchcancel"] as const)
    addEventListener(
      name,
      (e) => {
        down = e.touches.length > 0
        rest()
      },
      options,
    )
  addEventListener("scroll", rest, options)
  signal.addEventListener("abort", () => clearTimeout(timer))
}

/** #section links on this page travel through Lenis, so that Next does not jump there as well. */
function links(signal: AbortSignal) {
  let hash = ""
  // Before anyone else: claim the click. After everyone else: travel, once they have saved the spot.
  addEventListener(
    "click",
    (e) => {
      hash = ""
      const a = (e.target as Element).closest("a")
      if (!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.download || a.origin !== location.origin) return
      halt()
      // The skip link moves by itself.
      if (a.pathname !== location.pathname || a.search !== location.search || !a.hash || a.hash === "#main") return
      e.preventDefault()
      hash = a.hash
    },
    { signal, capture: true },
  )
  addEventListener("click", () => hash && travel(hash), { signal })
  addEventListener("popstate", halt, { signal })
}

/** Turns smooth scrolling on. The function returned turns it off again. */
export function start() {
  lenis = new Lenis({ autoRaf: true, smoothKeyboard: true, virtualScroll: input })
  const off = new AbortController()
  touch(off.signal)
  links(off.signal)
  return () => {
    off.abort()
    halt()
    lenis?.destroy()
    lenis = null
  }
}
