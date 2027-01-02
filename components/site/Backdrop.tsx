"use client"

import { usePathname } from "next/navigation"
import { useEffect, useRef } from "react"
import { smooth } from "@/components/exploded/view"
import { watchScene } from "./lit"
import styles from "./backdrop.module.css"

// Leaves are drawn on a 1664 x 1040 sheet, then softened: the further the branch, the softer.
const SHEET = { w: 1664, h: 1040, q: 0.6 }
const LAYERS = [
  { name: "far", blur: 13, alpha: 0.7, seed: 77, branches: [[1560, 40, 2.72, 1050, 150]] },
  { name: "mid", blur: 6, alpha: 0.9, seed: 4242, branches: [[1330, 60, 2.5, 720, 118]] },
  { name: "near", blur: 2.5, alpha: 0.9, seed: 913, branches: [[1080, 40, 2.25, 470, 96], [1690, 420, 2.95, 420, 90]] },
]

/** The same numbers every time, so the same leaves. */
function seeded(a: number) {
  return () => {
    a = (a * 16807) % 2147483647
    return a / 2147483647
  }
}

function branch(c: CanvasRenderingContext2D, r: () => number, x: number, y: number, a: number, len: number, size: number) {
  const n = Math.round(len / (size * 0.62))
  const step = len / n
  for (let i = 0; i < n; i++) {
    const k = i / n
    c.lineWidth = Math.max(1, size * 0.075 * (1 - k))
    c.beginPath()
    c.moveTo(x, y)
    x += Math.cos(a) * step
    y += Math.sin(a) * step
    c.lineTo(x, y)
    c.stroke()
    a += (r() - 0.42) * 0.16
    const side = i % 2 ? 1 : -1
    const l = size * (0.75 + r() * 0.5) * (1 - k * 0.35)
    const turn = a + side * (0.65 + r() * 0.5)
    const w = l * (0.17 + r() * 0.13)
    c.save()
    c.translate(x, y)
    c.rotate(turn)
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(l * 0.25, -w * 1.5, l * 0.7, -w * 1.1, l * 1.05, 0)
    c.bezierCurveTo(l * 0.7, w * 1.1, l * 0.25, w * 1.5, 0, 0)
    c.fill()
    c.restore()
    if (i > 2 && r() < 0.1 && len > 300) branch(c, r, x, y, a + side * 0.6, len * (1 - k) * 0.55, size * 0.85)
  }
}

/** Paints a layer in the colour of the unlit wall, so it only shows where the light falls. */
function paint(canvas: HTMLCanvasElement, layer: (typeof LAYERS)[number], shade: string) {
  const { w, h, q } = SHEET
  canvas.width = w * q
  canvas.height = h * q
  const sharp = document.createElement("canvas")
  sharp.width = canvas.width
  sharp.height = canvas.height
  const c = sharp.getContext("2d")!
  c.scale(q, q)
  c.fillStyle = c.strokeStyle = shade
  c.globalAlpha = layer.alpha
  const r = seeded(layer.seed)
  for (const [x, y, a, len, size] of layer.branches) branch(c, r, x, y, a, len, size)
  // Softened as its own shadow, cast from off the canvas: Safari has no ctx.filter.
  const out = canvas.getContext("2d")!
  out.shadowColor = shade
  out.shadowBlur = 2 * layer.blur * q
  out.shadowOffsetX = canvas.width
  out.drawImage(sharp, -canvas.width, 0)
}

/** The wall, the window's light on it and the leaves outside the window. Fills its parent. */
export function Wall() {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const canvases = [...host.current!.querySelectorAll("canvas")]
    const draw = () => {
      const shade = getComputedStyle(document.documentElement).getPropertyValue("--x-wall").trim()
      canvases.forEach((c, i) => paint(c, LAYERS[i], shade))
    }
    draw()
    const theme = matchMedia("(prefers-color-scheme: dark)")
    theme.addEventListener("change", draw)
    return () => theme.removeEventListener("change", draw)
  }, [])

  return (
    <div ref={host} className={styles.wall}>
      <div className={styles.sun} />
      {LAYERS.map((l) => (
        <canvas key={l.name} className={styles[l.name]} />
      ))}
    </div>
  )
}

/** Behind every page: the lit wall, veiled wherever there is reading to do. */
export default function Backdrop() {
  const host = useRef<HTMLDivElement>(null)
  const veil = useRef<HTMLDivElement>(null)
  const path = usePathname()

  useEffect(() => {
    const narrow = matchMedia("(max-width: 820px)")
    // Subscribed again on each route, which reads the new page at once.
    return watchScene(({ share, progress }) => {
      // On phones the stage has a wall of its own, and the page around it is one flat colour.
      const shade = narrow.matches ? 0.8 + 0.2 * share : 0.8 * (1 - smooth(share))
      veil.current!.style.opacity = shade.toFixed(3)
      host.current!.toggleAttribute("data-veiled", shade > 0.6)
      host.current!.style.setProperty("--drift", progress.toFixed(3))
    })
  }, [path])

  return (
    <div ref={host} className={styles.backdrop} aria-hidden="true">
      <Wall />
      <div ref={veil} className={styles.veil} />
    </div>
  )
}
