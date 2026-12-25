"use client"

import { useState } from "react"
import Choice from "../Choice"
import Range from "../Range"
import ui from "../ui.module.css"
import Framing, { LAYOUTS, type Layout } from "./Framing"
import styles from "./loudness.module.css"

const SECONDS = 180
const CLIP = 20
const TOP = 9
// Invented levels in decibels: a steady murmur with a few outbursts.
const BURSTS = [[22, 11], [57, 7], [83, 14], [121, 9], [149, 5], [168, 12]]
const DB = Array.from({ length: SECONDS }, (_, i) => {
  const murmur = -32 + 2.2 * Math.sin(i * 1.7) + 1.6 * Math.sin(i * 0.53) + 1.2 * Math.sin(i * 4.1)
  return murmur + BURSTS.reduce((sum, [at, size]) => sum + size * Math.exp(-(((i - at) / 2.5) ** 2)), 0)
})

const median = (v: number[]) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)]
/** How far above its usual level each second is, measured as the app does it. */
const LOUD = (() => {
  const mid = median(DB)
  const spread = Math.max(1, 1.4826 * median(DB.map((d) => Math.abs(d - mid))))
  return DB.map((d) => (d - mid) / spread)
})()

/** Loudest seconds first; each takes a stretch that mostly leads up to it, without overlapping. */
function pick(threshold: number) {
  const picks: { start: number; peak: number }[] = []
  for (const peak of LOUD.map((_, i) => i).sort((a, b) => LOUD[b] - LOUD[a])) {
    if (LOUD[peak] < threshold) break
    const start = Math.round(Math.min(SECONDS - CLIP, Math.max(0, peak - CLIP * 0.6)))
    if (picks.every((p) => start + CLIP <= p.start || start >= p.start + CLIP)) picks.push({ start, peak })
  }
  return picks.sort((a, b) => a.start - b.start)
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

export default function Loudness() {
  const [threshold, setThreshold] = useState(3)
  const [chosen, setChosen] = useState(0)
  const [layout, setLayout] = useState<Layout>("crop")
  const picks = pick(threshold)
  const clip = picks[Math.min(chosen, picks.length - 1)]

  const toThreshold = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setThreshold(Math.min(8, Math.max(1, Math.round((1 - (e.clientY - r.top) / r.height) * TOP * 4) / 4)))
  }

  return (
    <div className={ui.stack}>
      <svg
        className={styles.timeline}
        viewBox={`0 0 ${SECONDS} ${TOP}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Loudness over three minutes with ${picks.length} clips above the threshold`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          toThreshold(e)
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && toThreshold(e)}
      >
        {picks.map((p) => (
          <rect key={p.start} className={styles.clip} x={p.start} y="0" width={CLIP} height={TOP} data-chosen={p === clip} />
        ))}
        {LOUD.map((z, i) => (
          <rect key={i} className={z >= threshold ? styles.over : styles.under} x={i + 0.15} width="0.7" y={TOP - Math.max(0.15, z)} height={Math.max(0.15, z)} />
        ))}
        <line x1="0" x2={SECONDS} y1={TOP - threshold} y2={TOP - threshold} />
      </svg>
      <Range label="Threshold, in steps above the usual level" min={1} max={8} step={0.25} value={threshold} format={(v) => v.toFixed(2)} onChange={setThreshold} />
      <p role="status">
        {picks.length} {picks.length === 1 ? "moment" : "moments"} picked
      </p>
      <div className={ui.row} role="group" aria-label="Picked moments">
        {picks.map((p) => (
          <button key={p.start} type="button" className={ui.key} aria-pressed={p === clip} onClick={() => setChosen(picks.indexOf(p))}>
            {clock(p.start)} to {clock(p.start + CLIP)}
          </button>
        ))}
      </div>
      {clip && (
        <>
          <Choice legend="Framing" options={LAYOUTS} value={layout} onChange={setLayout} />
          <Framing layout={layout} at={clip.peak} />
        </>
      )}
    </div>
  )
}
