"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { usePrefs } from "@/components/site/prefs"
import Choice from "@/components/work/Choice"
import CodeBlock from "@/components/work/CodeBlock"
import Range from "@/components/work/Range"
import ui from "@/components/work/ui.module.css"
import { settleTime, spring, type SpringSettings } from "./spring-math"
import styles from "./spring.module.css"

const W = 600
const H = 220
/** Curve height: rest sits here, with headroom for overshoot. */
const REST = 80
const FORMATS = [
  ["motion", "Framer Motion"],
  ["css", "CSS"],
] as const

export default function Spring() {
  const [s, setSettings] = useState<SpringSettings>({ stiffness: 170, damping: 14, mass: 1 })
  const [format, setFormat] = useState<"motion" | "css">("motion")
  const { motion } = usePrefs()
  const block = useRef<HTMLButtonElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const state = useRef({ at: 0, target: 0, raf: 0 })
  const duration = useMemo(() => settleTime(s), [s])

  // The block's position runs from 0 (left) to 1 (right).
  const put = (at: number) => {
    state.current.at = at
    const el = block.current
    // A resize can still arrive while the page is being left.
    if (el && track.current) el.style.transform = `translateX(${at * (track.current.clientWidth - el.offsetWidth)}px)`
  }
  const release = (target: number) => {
    const now = state.current
    cancelAnimationFrame(now.raf)
    now.target = target
    if (!motion) return put(target)
    const x = spring(s, now.at - target, 0)
    const start = performance.now()
    const tick = (time: number) => {
      const t = Math.max(0, (time - start) / 1000)
      if (t >= duration) return put(target)
      put(target + x(t))
      now.raf = requestAnimationFrame(tick)
    }
    now.raf = requestAnimationFrame(tick)
  }
  // The track has a margin past both ends, so overshoot stays visible.
  const home = () => release(state.current.target > 0.5 ? 0.15 : 0.85)

  useEffect(() => {
    const now = state.current
    put((now.target ||= 0.15))
    const resized = new ResizeObserver(() => put(now.target))
    resized.observe(track.current!)
    return () => {
      resized.disconnect()
      cancelAnimationFrame(now.raf)
    }
  }, [])

  const x = spring(s, 1, 0)
  const points = Array.from({ length: 121 }, (_, i) => {
    const t = (i / 120) * duration
    return `${((i / 120) * W).toFixed(1)},${(REST + x(t) * (H - REST - 10)).toFixed(1)}`
  })
  const easing = Array.from({ length: 33 }, (_, i) => +(1 - x((i / 32) * duration)).toFixed(3))
  const code =
    format === "motion"
      ? `transition={{
  type: "spring",
  stiffness: ${s.stiffness},
  damping: ${s.damping},
  mass: ${s.mass},
}}`
      : `transition: transform ${duration.toFixed(2)}s
  linear(${easing.join(", ")});`

  const drag = (e: React.PointerEvent) => {
    const el = block.current!
    const room = track.current!.clientWidth - el.offsetWidth
    const offset = e.clientX - state.current.at * room
    el.setPointerCapture(e.pointerId)
    cancelAnimationFrame(state.current.raf)
    let moved = false
    const move = (m: PointerEvent) => {
      moved = true
      put(Math.min(1, Math.max(0, (m.clientX - offset) / room)))
    }
    const up = () => {
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
      el.removeEventListener("pointercancel", up)
      if (moved) release(state.current.target)
      else home()
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
    el.addEventListener("pointercancel", up)
  }

  return (
    <div className={ui.stack}>
      <svg className={styles.curve} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={`Spring curve, settling in ${duration.toFixed(2)} seconds`}>
        <line x1="0" x2={W} y1={REST} y2={REST} />
        <polyline points={points.join(" ")} />
      </svg>
      <p className={`${ui.measure} ${ui.muted}`}>Settles in {duration.toFixed(2)} s</p>
      <div ref={track} className={styles.track}>
        <button
          ref={block}
          type="button"
          className={styles.block}
          aria-label="Release the block to the other side"
          onPointerDown={drag}
          // Pointer presses are handled above; this is Enter and Space.
          onClick={(e) => e.detail === 0 && home()}
        />
      </div>
      <Range label="Stiffness" min={20} max={600} step={5} value={s.stiffness} onChange={(stiffness) => setSettings({ ...s, stiffness })} />
      <Range label="Damping" min={2} max={60} value={s.damping} onChange={(damping) => setSettings({ ...s, damping })} />
      <Range label="Mass" min={0.2} max={5} step={0.1} value={s.mass} onChange={(mass) => setSettings({ ...s, mass })} />
      <Choice legend="Code for" options={FORMATS} value={format} onChange={setFormat} />
      <div className={styles.code}>
        <CodeBlock code={code} label="Spring code" />
      </div>
    </div>
  )
}
