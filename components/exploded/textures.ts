import * as THREE from "three"
import { ADDRESS, LINKEDIN, LINKS } from "@/lib/site"
import { BLOCKS, CARDS, COL, COPY, PAGE, SCREWS, colX, type Rect } from "./layout"
import type { Tokens } from "./theme"

const SCALE = 2

function canvas(w: number, h: number, scale = SCALE) {
  const c = document.createElement("canvas")
  c.width = Math.round(w * scale)
  c.height = Math.round(h * scale)
  const g = c.getContext("2d")!
  g.scale(scale, scale)
  return [c, g] as const
}

function texture(c: HTMLCanvasElement, color = true) {
  const t = new THREE.CanvasTexture(c)
  if (color) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 16
  return t
}

function setType(g: CanvasRenderingContext2D, weight: number, size: number, family: string, stretch = "normal") {
  g.font = `${weight} ${size}px ${family}`
  ;(g as unknown as { fontStretch: string }).fontStretch = stretch
}

export const round = (g: CanvasRenderingContext2D, r: Rect) => {
  g.beginPath()
  g.roundRect(r.x, r.y, r.w, r.h, r.r)
}

/** Heavy matte paper with the page's real text. */
export function paperTexture(t: Tokens, family: string) {
  const [c, g] = canvas(PAGE.w, PAGE.h)
  g.fillStyle = t.paper
  g.fillRect(0, 0, PAGE.w, PAGE.h)
  g.textBaseline = "alphabetic"

  g.fillStyle = t.paperText
  setType(g, 650, 24, family, "semi-expanded")
  g.fillText(COPY.name, PAGE.margin, 67)
  setType(g, 500, 18, family)
  let x = 430
  for (const [link] of LINKS) {
    g.fillText(link, x, 65)
    x += g.measureText(link).width + 38
  }
  g.textAlign = "right"
  g.fillText(COPY.switch, BLOCKS.switch.x - 12, 65)
  g.fillText(COPY.motion, BLOCKS.motion.x - 12, 65)
  g.textAlign = "left"
  g.strokeStyle = t.line
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(PAGE.margin, 100)
  g.lineTo(PAGE.w - PAGE.margin, 100)
  g.stroke()

  // Headline: fill the width of its columns.
  let size = 100
  setType(g, 600, size, family, "semi-expanded")
  const widest = Math.max(...COPY.headline.map((l) => g.measureText(l).width))
  size = Math.min(86, (size * BLOCKS.headline.w) / widest)
  setType(g, 600, size, family, "semi-expanded")
  COPY.headline.forEach((l, i) => g.fillText(l, BLOCKS.headline.x - 3, BLOCKS.headline.y + size * 0.86 + i * size * 1.08))

  g.fillStyle = t.paperMuted
  setType(g, 420, 22, family)
  COPY.paragraph.forEach((l, i) => g.fillText(l, BLOCKS.paragraph.x, BLOCKS.paragraph.y + 20 + i * 32))
  return texture(c)
}

/**
 * A sheet of brushed aluminium to engrave: colour, roughness, depth, and a glow map that
 * keeps the engraving legible when the studio is dark.
 */
function brushed(t: Tokens, dark: boolean) {
  const [c, g] = canvas(PAGE.w, PAGE.h)
  const [rc, rg] = canvas(PAGE.w, PAGE.h, 1)
  const [bc, bg] = canvas(PAGE.w, PAGE.h)
  const [ec, eg] = canvas(PAGE.w, PAGE.h)
  g.fillStyle = t.alu
  g.fillRect(0, 0, PAGE.w, PAGE.h)
  rg.fillStyle = "rgb(96,96,96)"
  rg.fillRect(0, 0, PAGE.w, PAGE.h)
  bg.fillStyle = "#808080"
  bg.fillRect(0, 0, PAGE.w, PAGE.h)
  eg.fillStyle = "#000"
  eg.fillRect(0, 0, PAGE.w, PAGE.h)

  // Brushing: many short horizontal hairlines. Seeded so it never changes between visits.
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const k = dark ? 0.55 : 1
  for (let i = 0; i < 9000; i++) {
    const y = rand() * PAGE.h
    const x = rand() * PAGE.w * 1.3 - PAGE.w * 0.15
    const len = 60 + rand() * 420
    const light = rand() > 0.5
    g.fillStyle = light ? `rgba(255,255,255,${0.13 * k})` : `rgba(20,28,36,${0.09 * k})`
    g.fillRect(x, y, len, 0.6)
    rg.fillStyle = light ? `rgba(40,40,40,${0.22 * k})` : `rgba(190,190,190,${0.18 * k})`
    rg.fillRect(x, y, len, 1)
  }

  // An engraved stroke: dark groove (bright when the studio is dark), lower lip, depth.
  const engrave = (path: (c: CanvasRenderingContext2D) => void, width: number, dash: number[] = []) => {
    const stroke = (c: CanvasRenderingContext2D, style: string, w: number, dy = 0) => {
      c.save()
      c.translate(0, dy)
      c.setLineDash(dash)
      c.strokeStyle = style
      c.lineWidth = w
      path(c)
      c.stroke()
      c.restore()
    }
    const w = dark ? width * 1.35 : width
    stroke(g, dark ? "rgba(10,14,18,0.55)" : "rgba(255,255,255,0.4)", w, 1.3)
    stroke(g, t.engrave, w)
    stroke(bg, "#1a1a1a", w + 0.8)
    stroke(eg, "#fff", w)
  }
  const lettering = (text: string, x: number, y: number, weight: number, size: number, family: string, stretch = "normal") => {
    for (const [c, style, dy] of [
      [g, dark ? "rgba(10,14,18,0.55)" : "rgba(255,255,255,0.5)", 2],
      [g, t.engrave, 0],
      [bg, "#181818", 0],
      [eg, "#fff", 0],
    ] as const) {
      setType(c, weight, size, family, stretch)
      c.textAlign = "center"
      c.fillStyle = style
      c.fillText(text, x, y + dy)
    }
  }
  const maps = () => ({ map: texture(c), rough: texture(rc, false), bump: texture(bc, false), glow: texture(ec, false) })
  return { engrave, lettering, maps }
}

/** The front face, with the grid and block outlines engraved. */
export function metalTextures(t: Tokens, family: string, dark: boolean) {
  const { engrave, lettering, maps } = brushed(t, dark)
  const line = (x1: number, y1: number, x2: number, y2: number, width: number, dash?: number[]) =>
    engrave(
      (c) => {
        c.beginPath()
        c.moveTo(x1, y1)
        c.lineTo(x2, y2)
      },
      width,
      dash,
    )
  const outline = (r: Rect, width = 2) => engrave((c) => round(c, r), width)

  for (let i = 0; i < PAGE.cols; i++) {
    const x = colX(i)
    line(x, 16, x, PAGE.h - 40, 0.9, [10, 6])
    line(x + COL, 16, x + COL, PAGE.h - 40, 0.9, [10, 6])
    lettering(String(i + 1), x + COL / 2, PAGE.h - 18, 600, 16, family)
  }
  for (const key of ["nav", "headline", "paragraph", "primary", "secondary", "curve", "switch", "motion"] as const) outline(BLOCKS[key])
  for (const card of CARDS) {
    outline(card.box)
    outline(card.thumb, 1.2)
    line(card.thumb.x, card.thumb.y, card.thumb.x + card.thumb.w, card.thumb.y + card.thumb.h, 0.9)
    line(card.thumb.x + card.thumb.w, card.thumb.y, card.thumb.x, card.thumb.y + card.thumb.h, 0.9)
  }
  for (const [x, y] of SCREWS)
    engrave((c) => {
      c.beginPath()
      c.arc(x, y, 20, 0, Math.PI * 2)
    }, 1.2)
  return maps()
}

/** The back face: a maker's plate. */
export function plateTextures(t: Tokens, family: string, dark: boolean) {
  const { engrave, lettering, maps } = brushed(t, dark)
  engrave((c) => round(c, { x: 56, y: 56, w: PAGE.w - 112, h: PAGE.h - 112, r: 24 }), 4)
  engrave((c) => round(c, { x: 72, y: 72, w: PAGE.w - 144, h: PAGE.h - 144, r: 14 }), 1.5)
  lettering(COPY.name, PAGE.w / 2, 320, 650, 128, family, "semi-expanded")
  engrave((c) => {
    c.beginPath()
    c.moveTo(170, 400)
    c.lineTo(PAGE.w - 170, 400)
  }, 3)
  lettering(ADDRESS, PAGE.w / 2, 520, 600, 66, family)
  lettering(LINKEDIN.replace("https://www.", "").replace(/\/$/, ""), PAGE.w / 2, 626, 550, 46, family)
  for (const [x, y] of SCREWS)
    engrave((c) => {
      c.beginPath()
      c.arc(x, y, 20, 0, Math.PI * 2)
    }, 2)
  return maps()
}

/** Small etched lettering for the glass. */
export function etchTexture(text: string, w: number, h: number, color: string, family: string) {
  const [c, g] = canvas(w, h, 3)
  setType(g, 600, h * 0.72, family)
  g.fillStyle = color
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillText(text, w / 2, h / 2 + 1)
  return texture(c)
}

/** Lettering on a ceramic piece, on the piece's own glaze so it sits flush and stays opaque. */
export function labelTexture(text: string, w: number, h: number, color: string, glaze: string, family: string, size: number, align: "center" | "left") {
  const [c, g] = canvas(w, h, 4)
  g.fillStyle = glaze
  g.fillRect(0, 0, w, h)
  g.fillStyle = color
  g.textBaseline = "middle"
  g.textAlign = align
  setType(g, 600, size, family)
  g.fillText(text, align === "center" ? w / 2 : 2, h / 2 + 1)
  return texture(c)
}

/** Fine tooth for the paper. */
export function toothTexture() {
  const [c, g] = canvas(512, 320, 1)
  const img = g.createImageData(512, 320)
  let seed = 11
  for (let i = 0; i < img.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647
    const v = 100 + (seed % 56)
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const t = texture(c, false)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(3, 3)
  return t
}
