"use client"

// Only one WebGL canvas exists at a time: it belongs to whichever stage is most on screen.
import { useEffect, useState, type RefObject } from "react"

type Claim = { el: Element; set: (mine: boolean) => void }
const claims = new Set<Claim>()
let owner: Claim | null = null
let frame = 0

// Pixels on screen. Below zero: how far off screen it is, so the next one can be got ready early.
const shown = (c: Claim) => {
  const r = c.el.getBoundingClientRect()
  return Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)
}

function settle() {
  frame = 0
  let best: Claim | null = null
  let most = -innerHeight
  for (const c of claims) {
    const h = shown(c)
    if (h > most) [best, most] = [c, h]
  }
  // A little reluctance, so it does not flip back and forth at the boundary.
  if (owner && claims.has(owner) && shown(owner) > -innerHeight && most - shown(owner) < 80) return
  if (best === owner) return
  owner?.set(false)
  owner = best
  owner?.set(true)
}
const queue = () => {
  frame ||= requestAnimationFrame(settle)
}

export function useSlot(ref: RefObject<Element | null>) {
  const [mine, setMine] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const claim = { el: ref.current, set: setMine }
    claims.add(claim)
    if (claims.size === 1) {
      addEventListener("scroll", queue, { passive: true })
      addEventListener("resize", queue)
    }
    const resized = new ResizeObserver(queue)
    resized.observe(claim.el)
    queue()
    return () => {
      resized.disconnect()
      claims.delete(claim)
      if (owner === claim) owner = null
      if (!claims.size) {
        removeEventListener("scroll", queue)
        removeEventListener("resize", queue)
      }
      queue()
    }
  }, [ref])
  return mine
}
