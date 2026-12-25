"use client"

import { useState } from "react"
import { usePrefs } from "@/components/site/prefs"
import Range from "@/components/work/Range"
import ui from "@/components/work/ui.module.css"
import styles from "./type.module.css"

const lerp = (from: number, to: number, k: number) => Math.round(from + (to - from) * Math.min(1, Math.max(0, k)))

export default function TypeLab() {
  const [{ width, weight }, set] = useState({ width: 100, weight: 600 })
  const { motion } = usePrefs()

  // Across is width, down is weight. The sliders do the same without a pointer.
  const follow = (e: React.PointerEvent) => {
    if (!motion) return
    const r = e.currentTarget.getBoundingClientRect()
    set({ width: lerp(62, 125, (e.clientX - r.left) / r.width), weight: lerp(100, 900, (e.clientY - r.top) / r.height) })
  }

  return (
    <div className={ui.stack}>
      <div className={styles.stage} onPointerMove={follow} onPointerDown={follow}>
        <p style={{ fontStretch: `${width}%`, fontWeight: weight }}>
          Take it
          <br />
          apart
        </p>
      </div>
      <Range label="Width" min={62} max={125} value={width} format={(v) => `${v}%`} onChange={(v) => set({ width: v, weight })} />
      <Range label="Weight" min={100} max={900} step={10} value={weight} onChange={(v) => set({ width, weight: v })} />
      <code className={`${ui.measure} ${ui.muted}`}>
        font-stretch: {width}%; font-weight: {weight};
      </code>
    </div>
  )
}
