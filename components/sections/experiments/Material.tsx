"use client"

import dynamic from "next/dynamic"
import { Component, useRef, useState, type ReactNode } from "react"
import Range from "@/components/work/Range"
import ui from "@/components/work/ui.module.css"
import { useSlot } from "@/components/exploded/slot"
import styles from "./material.module.css"

const Part = dynamic(() => import("./MaterialScene"), { ssr: false })

const COLOURS = [
  ["#1e3fae", "Blue"],
  ["#c9ced2", "Aluminium"],
  ["#c08a4a", "Brass"],
  ["#252c32", "Slate"],
  ["#c4513a", "Red"],
] as const

export type Finish = { colour: string; roughness: number; metalness: number }

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

function hasWebGL() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2")
    gl?.getExtension("WEBGL_lose_context")?.loseContext()
    return !!gl
  } catch {
    return false
  }
}

export default function Material() {
  const ref = useRef<HTMLDivElement>(null)
  // Shares the one WebGL canvas with the hero and contact scenes.
  const mine = useSlot(ref)
  const [webgl] = useState(() => (typeof document === "undefined" ? false : hasWebGL()))
  const [finish, setFinish] = useState<Finish>({ colour: COLOURS[0][0], roughness: 0.3, metalness: 0.7 })
  const [turn, setTurn] = useState({ x: 0.5, y: -0.5 })

  const fallback = (
    <div className={styles.flat}>
      <span style={{ background: finish.colour, borderWidth: `${2 + finish.metalness * 10}px`, filter: `saturate(${1 - finish.roughness * 0.5})` }} />
      <p>Your browser has no WebGL, so this is a flat drawing of the part in your colour.</p>
    </div>
  )

  const drag = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    let [x, y] = [e.clientX, e.clientY]
    el.onpointermove = (m) => {
      const [dx, dy] = [m.clientX - x, m.clientY - y]
      ;[x, y] = [m.clientX, m.clientY]
      setTurn((t) => ({ x: t.x + dy * 0.01, y: t.y + dx * 0.01 }))
    }
    el.onpointerup = el.onpointercancel = () => (el.onpointermove = null)
  }
  const keys = (e: React.KeyboardEvent) => {
    const step = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key]
    if (!step) return
    e.preventDefault()
    setTurn((t) => ({ x: t.x + step[0] * 0.2, y: t.y + step[1] * 0.2 }))
  }

  return (
    <div className={ui.stack}>
      <div ref={ref} className={styles.view} tabIndex={0} role="application" aria-label="3D part. Arrow keys turn it" onPointerDown={drag} onKeyDown={keys}>
        {mine && (webgl ? <Boundary fallback={fallback}>{<Part finish={finish} turn={turn} />}</Boundary> : fallback)}
      </div>
      <Range label="Roughness" min={0.05} max={1} step={0.05} value={finish.roughness} format={(v) => v.toFixed(2)} onChange={(roughness) => setFinish({ ...finish, roughness })} />
      <Range label="Metalness" min={0} max={1} step={0.05} value={finish.metalness} format={(v) => v.toFixed(2)} onChange={(metalness) => setFinish({ ...finish, metalness })} />
      <fieldset className={`${ui.choice} ${styles.swatches}`}>
        <legend>Colour</legend>
        {COLOURS.map(([value, name]) => (
          <label key={value}>
            <input type="radio" name="colour" checked={finish.colour === value} onChange={() => setFinish({ ...finish, colour: value })} />
            <span>
              <i style={{ background: value }} />
              {name}
            </span>
          </label>
        ))}
      </fieldset>
    </div>
  )
}
