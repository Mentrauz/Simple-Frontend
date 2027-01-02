"use client"

// How much of the window the lit scenes ([data-lit]) fill, and what that means for the backdrop
// and the header. Read in one place, once a frame at most.

export type Scene = {
  /** Share of the window's height that lit sections fill, 0 to 1. */
  share: number
  /** Nothing is scrolling under the header: at the top of a page, or over a pinned scene. */
  clear: boolean
  /** Id of the homepage section being read, or "". */
  current: string
  /** How far down the page, 0 to 1. */
  progress: number
}

const SECTIONS = ["work", "playground", "about", "contact"]
const listeners = new Set<(s: Scene) => void>()
let frame = 0
let stop = () => {}

function read(): Scene {
  const h = innerHeight
  // With motion off nothing is pinned, so a scene scrolls under the header like any other section.
  const pinned = document.documentElement.getAttribute("data-motion") !== "off"
  let shown = 0
  let clear = scrollY <= 4
  for (const el of document.querySelectorAll("[data-lit]")) {
    const r = el.getBoundingClientRect()
    shown += Math.max(0, Math.min(r.bottom, h) - Math.max(r.top, 0))
    if (pinned && r.top <= 1 && r.bottom >= h - 1) clear = true
  }
  // The section across a line a little above the middle.
  const current = SECTIONS.find((id) => {
    const r = document.getElementById(id)?.getBoundingClientRect()
    return r && r.top <= h * 0.4 && r.bottom > h * 0.4
  })
  const room = document.documentElement.scrollHeight - h
  return { share: Math.min(1, shown / h), clear, current: current ?? "", progress: room > 0 ? Math.min(1, scrollY / room) : 0 }
}

function queue() {
  frame ||= requestAnimationFrame(() => {
    frame = 0
    const scene = read()
    listeners.forEach((l) => l(scene))
  })
}

/** Calls `on` now and after every scroll or change of size. Returns the way to stop. */
export function watchScene(on: (s: Scene) => void) {
  if (!listeners.size) {
    const resized = new ResizeObserver(queue)
    resized.observe(document.body)
    addEventListener("scroll", queue, { passive: true })
    addEventListener("resize", queue)
    stop = () => {
      resized.disconnect()
      removeEventListener("scroll", queue)
      removeEventListener("resize", queue)
      cancelAnimationFrame(frame)
      frame = 0
    }
  }
  listeners.add(on)
  on(read())
  return () => {
    listeners.delete(on)
    if (!listeners.size) stop()
  }
}
