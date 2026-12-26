"use client"

// The two switches in the nav. Mirrored on <html> as data-inspect="on" and data-motion="off"
// so plain CSS anywhere on the site can follow them.
import { useSyncExternalStore } from "react"
import { halt } from "./scroll"

type Prefs = { inspect: boolean; motion: boolean }

const KEY = "motion"
const SERVER: Prefs = { inspect: false, motion: true }
let state = SERVER
let inspect = false
let turnedOff = false
let reduce: MediaQueryList | null = null
const listeners = new Set<() => void>()
/** The last heading kept in place, and where that left the page. */
let kept: { el: Element; y: number } | null = null

function apply() {
  const motion = !turnedOff && !reduce?.matches
  const root = document.documentElement
  if (inspect) root.setAttribute("data-inspect", "on")
  else root.removeAttribute("data-inspect")
  if (motion) root.removeAttribute("data-motion")
  else root.setAttribute("data-motion", "off")
  if (state.inspect === inspect && state.motion === motion) return
  state = { inspect, motion }
  listeners.forEach((l) => l())
}

function start() {
  if (reduce) return
  reduce = window.matchMedia("(prefers-reduced-motion: reduce)")
  reduce.addEventListener("change", () => keepPlace(apply))
  try {
    turnedOff = localStorage.getItem(KEY) === "off"
  } catch {}
  apply()
}

/**
 * Turning motion on or off changes how tall the page is. Remember the heading being read
 * and put it back where it was. A pinned section has no fixed place for its heading, so
 * with motion on we go to the start of that section instead.
 */
function keepPlace(change: () => void) {
  // A leap still in the air would carry the page off again.
  halt()
  const mid = window.innerHeight / 2
  let best: Element | null = null
  let top = 0
  if (window.scrollY > 4) {
    let nearest = Infinity
    // Switched straight back: the same heading, not whichever is nearest in the other layout.
    const again = kept && kept.el.isConnected && Math.abs(window.scrollY - kept.y) < 2 ? kept.el : null
    // [data-place] stands in where a stop has no heading of its own.
    for (const el of again ? [again] : document.querySelectorAll("main :is(h1, h2, h3, [data-place])")) {
      const r = el.getBoundingClientRect()
      const d = Math.abs(r.top + r.height / 2 - mid)
      if (r.height && d < nearest) [best, nearest, top] = [el, d, r.top]
    }
  }
  change()
  if (!best) return
  const section = document.documentElement.getAttribute("data-motion") === "off" ? null : best.closest("[data-stage]")
  const delta = section ? section.getBoundingClientRect().top : best.getBoundingClientRect().top - top
  window.scrollBy({ top: delta, behavior: "instant" })
  kept = { el: best, y: window.scrollY }
}

export function setInspect(v: boolean) {
  start()
  inspect = v
  apply()
}

export function setMotion(v: boolean) {
  start()
  turnedOff = !v
  try {
    localStorage.setItem(KEY, v ? "on" : "off")
  } catch {}
  keepPlace(apply)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  start()
  return () => {
    listeners.delete(listener)
  }
}

export function usePrefs(): Prefs & { setInspect(v: boolean): void; setMotion(v: boolean): void } {
  const prefs = useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER,
  )
  return { ...prefs, setInspect, setMotion }
}
