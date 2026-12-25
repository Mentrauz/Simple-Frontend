"use client"

import { motion as m } from "framer-motion"
import { useRef, useState } from "react"
import { usePrefs } from "@/components/site/prefs"
import ui from "@/components/work/ui.module.css"
import styles from "./frames.module.css"

// [file, has a dark version, caption]
const FRAMES = [
  ["agent-hub-home", true, "Agent-HUB home"],
  ["hireme-companies", false, "HireME company list"],
  ["optimise-home", true, "Optimise-Windows home"],
  ["hireme-home", false, "HireME home"],
  ["agent-hub-canvas", true, "Agent-HUB canvas"],
  ["clipper-landing", false, "AI Clipper landing page"],
  ["optimise-performance", true, "Optimise-Windows performance tweaks"],
  ["hireme-company", false, "HireME company page"],
  ["optimise-tools", true, "Optimise-Windows optional tools"],
] as const

const tracks = (open: number | null) => [0, 1, 2].map((i) => (open === null ? "1fr" : i === open ? "3fr" : "0.7fr")).join(" ")

export default function FrameGrid() {
  const [open, setOpen] = useState<number | null>(null)
  const { motion } = usePrefs()
  const grid = useRef<HTMLDivElement>(null)
  // Framer measures the new tracks and animates the difference with transforms only.
  const move = { layout: motion, transition: { duration: 0.45, ease: [0.2, 0, 0, 1] as const } }

  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setOpen(null)
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 }[e.key]
    if (!step || open === null) return
    e.preventDefault()
    const next = open + step
    grid.current?.querySelectorAll("button")[next]?.focus()
  }

  return (
    <div className={ui.stack}>
      <div
        ref={grid}
        className={styles.grid}
        style={{
          gridTemplateColumns: tracks(open === null ? null : open % 3),
          gridTemplateRows: tracks(open === null ? null : Math.floor(open / 3)),
        }}
        onPointerLeave={(e) => e.pointerType === "mouse" && setOpen(null)}
        onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setOpen(null)}
        onKeyDown={keys}
      >
        {FRAMES.map(([file, dark, caption], i) => (
          <m.button
            key={file}
            type="button"
            className={styles.frame}
            aria-label={caption}
            aria-pressed={open === i}
            onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}
            onFocus={() => setOpen(i)}
            onClick={() => setOpen(i)}
            {...move}
          >
            <picture>
              {dark && <source srcSet={`/work/${file}-dark.webp`} media="(prefers-color-scheme: dark)" />}
              <m.img src={`/work/${file}${dark ? "-light" : ""}.webp`} alt="" width={1440} height={900} loading="lazy" decoding="async" {...move} />
            </picture>
          </m.button>
        ))}
      </div>
      <p className={ui.muted} aria-live="polite">
        {open === null ? "Nine screens from the four projects" : FRAMES[open][2]}
      </p>
    </div>
  )
}
