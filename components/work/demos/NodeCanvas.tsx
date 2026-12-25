"use client"

import { useEffect, useState } from "react"
import ui from "../ui.module.css"
import { useSize } from "./useSize"
import styles from "./canvas.module.css"

type Id = "hook" | "search" | "feed" | "agent" | "approval" | "send"
type Point = { x: number; y: number }

const NODES: Record<Id, { name: string; kind: string }> = {
  hook: { name: "Webhook", kind: "Trigger" },
  search: { name: "Web search", kind: "Tool" },
  feed: { name: "Read feed", kind: "Tool" },
  agent: { name: "Researcher", kind: "Agent" },
  approval: { name: "Approval", kind: "Human review" },
  send: { name: "Send report", kind: "Write tool" },
}
const EDGES: [Id, Id][] = [["hook", "search"], ["hook", "feed"], ["search", "agent"], ["feed", "agent"], ["agent", "approval"], ["approval", "send"]]
/** Nodes in one group run at the same time. */
const ORDER: Id[][] = [["hook"], ["search", "feed"], ["agent"], ["approval"], ["send"]]

// Positions are fractions of the canvas, so they survive a resize.
const WIDE: Record<Id, Point> = { hook: { x: 0.1, y: 0.5 }, search: { x: 0.32, y: 0.2 }, feed: { x: 0.32, y: 0.8 }, agent: { x: 0.54, y: 0.5 }, approval: { x: 0.74, y: 0.22 }, send: { x: 0.9, y: 0.68 } }
const TALL: Record<Id, Point> = { hook: { x: 0.5, y: 0.08 }, search: { x: 0.25, y: 0.27 }, feed: { x: 0.75, y: 0.27 }, agent: { x: 0.5, y: 0.47 }, approval: { x: 0.5, y: 0.69 }, send: { x: 0.5, y: 0.9 } }

type Run = { step: number; state: "ready" | "running" | "waiting" | "finished" | "rejected" }
const READY: Run = { step: 0, state: "ready" }

export default function NodeCanvas() {
  const [ref, { width, height }] = useSize<HTMLDivElement>()
  const tall = width > 0 && width < 680
  const [moved, setMoved] = useState<Partial<Record<Id, Point>>>({})
  const [run, setRun] = useState(READY)
  const at = (id: Id) => moved[id] ?? (tall ? TALL : WIDE)[id]

  useEffect(() => {
    if (run.state !== "running") return
    const timer = setTimeout(() => {
      if (ORDER[run.step][0] === "approval") setRun({ ...run, state: "waiting" })
      else if (run.step === ORDER.length - 1) setRun({ step: ORDER.length, state: "finished" })
      else setRun({ ...run, step: run.step + 1 })
    }, 900)
    return () => clearTimeout(timer)
  }, [run])

  const status = (id: Id) => {
    const group = ORDER.findIndex((g) => g.includes(id))
    if (group < run.step) return "done"
    if (group > run.step || run.state === "ready") return "idle"
    return run.state === "running" ? "running" : run.state
  }

  const move = (id: Id, x: number, y: number) => {
    const mx = 68 / width
    const my = 30 / height
    setMoved((m) => ({ ...m, [id]: { x: Math.min(1 - mx, Math.max(mx, x)), y: Math.min(1 - my, Math.max(my, y)) } }))
  }
  const drag = (e: React.PointerEvent<HTMLButtonElement>, id: Id) => {
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    const from = at(id)
    const [x, y] = [e.clientX, e.clientY]
    el.onpointermove = (m) => move(id, from.x + (m.clientX - x) / width, from.y + (m.clientY - y) / height)
    el.onpointerup = el.onpointercancel = () => (el.onpointermove = null)
  }
  const keys = (e: React.KeyboardEvent, id: Id) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!step) return
    e.preventDefault()
    const by = e.shiftKey ? 48 : 16
    move(id, at(id).x + (step[0] * by) / width, at(id).y + (step[1] * by) / height)
  }

  const message = {
    ready: "Ready to run.",
    running: `Running ${ORDER[run.step]?.map((id) => NODES[id].name).join(" and ")}.`,
    waiting: "Paused. “Send report” writes something, so it waits for your approval.",
    finished: "Finished. The report was sent after your approval.",
    rejected: "Rejected. The run ends here and nothing is sent.",
  }[run.state]

  return (
    <div className={ui.stack}>
      <div ref={ref} className={styles.canvas}>
        <svg aria-hidden="true">
          {EDGES.map(([a, b]) => {
            const [p, q] = [at(a), at(b)]
            const [x1, y1, x2, y2] = [p.x * width, p.y * height, q.x * width, q.y * height]
            const path = tall ? `M${x1} ${y1}C${x1} ${(y1 + y2) / 2} ${x2} ${(y1 + y2) / 2} ${x2} ${y2}` : `M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}`
            return <path key={a + b} d={path} data-done={status(a) === "done" && status(b) !== "idle"} />
          })}
        </svg>
        {width > 0 &&
          (Object.keys(NODES) as Id[]).map((id) => (
            <button
              key={id}
              type="button"
              className={styles.node}
              style={{ transform: `translate(${at(id).x * width}px, ${at(id).y * height}px) translate(-50%, -50%)` }}
              data-status={status(id)}
              aria-label={`${NODES[id].name}, ${NODES[id].kind}, ${status(id)}. Arrow keys move it`}
              onPointerDown={(e) => drag(e, id)}
              onKeyDown={(e) => keys(e, id)}
            >
              <span>{NODES[id].name}</span>
              <small>{status(id) === "idle" ? NODES[id].kind : status(id)}</small>
            </button>
          ))}
      </div>
      <p role="status">{message}</p>
      <div className={ui.row}>
        {run.state === "waiting" ? (
          <>
            <button type="button" className={ui.keyPrimary} autoFocus onClick={() => setRun({ step: run.step + 1, state: "running" })}>
              Approve
            </button>
            <button type="button" className={ui.key} onClick={() => setRun({ ...run, state: "rejected" })}>
              Reject
            </button>
          </>
        ) : (
          <button type="button" className={ui.keyPrimary} disabled={run.state === "running"} onClick={() => setRun({ step: 0, state: "running" })}>
            {run.state === "ready" ? "Run" : "Run again"}
          </button>
        )}
        <button
          type="button"
          className={ui.key}
          onClick={() => {
            setRun(READY)
            setMoved({})
          }}
        >
          Reset
        </button>
      </div>
    </div>
  )
}
