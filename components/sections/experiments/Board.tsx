"use client"

import { useState } from "react"
import CodeBlock from "@/components/work/CodeBlock"
import ui from "@/components/work/ui.module.css"
import styles from "./board.module.css"

const COLS = 12
const ROWS = 6

type Block = { name: string; x: number; y: number; w: number; h: number }

const START: Block[] = [
  { name: "header", x: 0, y: 0, w: 12, h: 1 },
  { name: "sidebar", x: 0, y: 1, w: 3, h: 4 },
  { name: "main", x: 3, y: 1, w: 9, h: 3 },
  { name: "stats", x: 3, y: 4, w: 5, h: 1 },
  { name: "footer", x: 0, y: 5, w: 12, h: 1 },
]

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
/** Move or resize by whole cells, staying on the grid. */
const change = (b: Block, dx: number, dy: number, resize: boolean): Block =>
  resize
    ? { ...b, w: clamp(b.w + dx, 1, COLS - b.x), h: clamp(b.h + dy, 1, ROWS - b.y) }
    : { ...b, x: clamp(b.x + dx, 0, COLS - b.w), y: clamp(b.y + dy, 0, ROWS - b.h) }

const area = (b: Block) => ({ gridColumn: `${b.x + 1} / span ${b.w}`, gridRow: `${b.y + 1} / span ${b.h}` })

export default function Board() {
  const [blocks, setBlocks] = useState(START)
  const [said, setSaid] = useState("")

  const update = (next: Block) => {
    setBlocks((all) => all.map((b) => (b.name === next.name ? next : b)))
    setSaid(`${next.name}: column ${next.x + 1}, row ${next.y + 1}, ${next.w} wide, ${next.h} tall`)
  }

  const drag = (e: React.PointerEvent<HTMLElement>, block: Block, resize: boolean) => {
    e.stopPropagation()
    const el = e.currentTarget
    const board = el.closest<HTMLElement>(`.${styles.board}`)!.getBoundingClientRect()
    el.setPointerCapture(e.pointerId)
    const [x, y] = [e.clientX, e.clientY]
    el.onpointermove = (m) => update(change(block, Math.round(((m.clientX - x) / board.width) * COLS), Math.round(((m.clientY - y) / board.height) * ROWS), resize))
    el.onpointerup = el.onpointercancel = () => (el.onpointermove = null)
  }

  const keys = (e: React.KeyboardEvent, block: Block) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!step) return
    e.preventDefault()
    update(change(block, step[0], step[1], e.shiftKey))
  }

  const code = [
    `.page {\n  display: grid;\n  grid-template-columns: repeat(${COLS}, 1fr);\n  grid-template-rows: repeat(${ROWS}, 2.75rem);\n  gap: 4px;\n}`,
    ...blocks.map((b) => `.${b.name} { grid-column: ${b.x + 1} / span ${b.w}; grid-row: ${b.y + 1} / span ${b.h}; }`),
  ].join("\n")

  return (
    <div className={styles.layout}>
      <div className={styles.board}>
        <div className={styles.cells} aria-hidden="true">
          {Array.from({ length: COLS * ROWS }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        {blocks.map((b) => (
          <div key={b.name} className={styles.block} style={area(b)}>
            <button
              type="button"
              className={styles.move}
              aria-label={`${b.name} block. Arrows move, Shift and arrows resize`}
              onPointerDown={(e) => drag(e, b, false)}
              onKeyDown={(e) => keys(e, b)}
            >
              {b.name}
            </button>
            <span className={styles.handle} aria-hidden="true" onPointerDown={(e) => drag(e, b, true)} />
          </div>
        ))}
      </div>
      <CodeBlock code={code} label="CSS grid code">
        <button
          type="button"
          className={ui.key}
          onClick={() => {
            setBlocks(START)
            setSaid("Layout reset")
          }}
        >
          Reset layout
        </button>
        <span role="status" className={`${ui.measure} ${ui.muted}`}>
          {said}
        </span>
      </CodeBlock>
    </div>
  )
}
