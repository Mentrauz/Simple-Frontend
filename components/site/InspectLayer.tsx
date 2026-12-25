"use client"

import { useEffect, useRef } from "react"
import { animate } from "framer-motion"
import { sweep } from "./sweep"
import { usePrefs } from "./prefs"
import { mono } from "@/components/exploded/fonts"
import styles from "./site.module.css"

/**
 * Inspect mode for the HTML: an outline and a live pixel size over every `data-measure`
 * element. Drawn in a fixed overlay, so measured elements are never restyled, and only
 * the elements on screen are measured. A `data-measure-cover` element hides whatever
 * scrolls underneath it.
 */
export default function InspectLayer() {
  const { inspect, motion } = usePrefs()
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = document.documentElement
    const write = (v: number) => {
      root.style.setProperty("--sweep", String(v))
      root.toggleAttribute("data-sweeping", v > 0.001 && v < 0.999)
      root.toggleAttribute("data-swept", v > 0.001)
    }
    write(sweep.get())
    return sweep.on("change", write)
  }, [])

  useEffect(() => {
    const run = animate(sweep, inspect ? 1 : 0, { duration: motion ? 0.75 : 0, ease: [0.65, 0, 0.25, 1] })
    return () => run.stop()
  }, [inspect, motion])

  useEffect(() => {
    const layer = host.current
    if (!inspect || !layer) return
    const boxes = new Map<Element, HTMLDivElement>()
    const seen = new Set<Element>()
    const watched = new Set<Element>()
    let frame = 0

    const draw = () => {
      frame = 0
      const cover = document.querySelector("[data-measure-cover]")
      const coverBox = cover?.getBoundingClientRect()
      for (const [el, box] of boxes) {
        const r = el.getBoundingClientRect()
        const covered =
          coverBox && !cover!.contains(el) && getComputedStyle(cover!).backgroundColor !== "rgba(0, 0, 0, 0)" && r.top < coverBox.bottom
        const hidden = !r.width || !r.height || covered || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })
        box.style.display = hidden ? "none" : "block"
        if (hidden) continue
        box.style.transform = `translate(${r.left}px, ${r.top}px)`
        box.style.width = `${r.width}px`
        box.style.height = `${r.height}px`
        const size = `${Math.round(r.width)} × ${Math.round(r.height)}`
        const tag = box.firstElementChild as HTMLElement
        if (tag.textContent !== size) tag.textContent = size
        // Keep the label on screen when the element touches the top edge.
        box.toggleAttribute("data-below", r.top < 16)
      }
    }
    const queue = () => {
      frame ||= requestAnimationFrame(draw)
    }

    const resized = new ResizeObserver(queue)
    const onScreen = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting && !boxes.has(target)) {
          const box = document.createElement("div")
          box.className = styles.box
          box.appendChild(document.createElement("span"))
          layer.appendChild(box)
          boxes.set(target, box)
          seen.add(target)
          resized.observe(target)
        } else if (!isIntersecting && boxes.has(target)) {
          boxes.get(target)!.remove()
          boxes.delete(target)
          resized.unobserve(target)
        }
      }
      queue()
    })
    const collect = () => {
      for (const el of document.querySelectorAll("[data-measure]"))
        if (!watched.has(el)) {
          watched.add(el)
          onScreen.observe(el)
        }
      for (const el of watched)
        if (!el.isConnected) {
          watched.delete(el)
          onScreen.unobserve(el)
          boxes.get(el)?.remove()
          boxes.delete(el)
        }
      queue()
    }
    let pending = 0
    const added = new MutationObserver((records) => {
      if (records.every((r) => layer.contains(r.target))) return
      pending ||= requestAnimationFrame(() => {
        pending = 0
        collect()
      })
    })
    added.observe(document.body, { childList: true, subtree: true })
    collect()
    addEventListener("scroll", queue, { passive: true, capture: true })
    addEventListener("resize", queue)
    addEventListener("transitionend", queue)
    return () => {
      cancelAnimationFrame(frame)
      cancelAnimationFrame(pending)
      added.disconnect()
      onScreen.disconnect()
      resized.disconnect()
      removeEventListener("scroll", queue, { capture: true })
      removeEventListener("resize", queue)
      removeEventListener("transitionend", queue)
      // Leave the outlines up while the sweep wipes them away.
      const stale = [...boxes.values()]
      setTimeout(() => stale.forEach((b) => b.remove()), 800)
    }
  }, [inspect])

  return (
    <>
      <div ref={host} className={`${styles.layer} ${mono.className}`} aria-hidden="true" />
      <div className={styles.sweepLine} aria-hidden="true" />
    </>
  )
}
