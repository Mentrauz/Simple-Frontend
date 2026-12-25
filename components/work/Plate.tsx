"use client"

import { ViewTransition } from "react"
import { usePrefs } from "@/components/site/prefs"
import type { Project, Rect } from "@/lib/work"
import { useInView } from "./useInView"
import styles from "./plate.module.css"
import "./transitions.css"

const pct = (v: number, of: number) => `${(v / of) * 100}%`
const place = ([x, y, w, h]: Rect) => ({ left: pct(x, 1440), top: pct(y, 900), width: pct(w, 1440), height: pct(h, 900) })
const SCREWS = [[36, 36], [1404, 36], [36, 864], [1404, 864]]

function Shot({ plate, alt, eager }: { plate: Project["plate"]; alt: string; eager?: boolean }) {
  return (
    <picture>
      {plate.dark && <source srcSet={plate.dark} media="(prefers-color-scheme: dark)" />}
      <img src={plate.light} alt={alt} width={1440} height={900} loading={eager ? "eager" : "lazy"} decoding="async" />
    </picture>
  )
}

/**
 * A project as a physical plate in three layers: its layout, its screenshot and pieces of its
 * interface. It comes apart when hovered or focused (set on the parent with data-plate-host)
 * and, with `auto`, while it crosses the middle of the screen.
 */
export default function Plate({ project, auto, eager }: { project: Project; auto?: boolean; eager?: boolean }) {
  const { motion } = usePrefs()
  const [ref, middle] = useInView<HTMLDivElement>({ rootMargin: "-32% 0px -32% 0px" })
  const { plate, slug } = project

  return (
    <ViewTransition name={`plate-${slug}`} share="plate-morph" default="none">
      <div ref={ref} className={styles.plate} data-apart={(auto && motion && middle) || undefined}>
        <div className={styles.stack}>
          <svg className={styles.structure} viewBox="0 0 1440 900" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => (
              <rect key={i} className={styles.column} x={64 + i * 110} y={0} width={94} height={900} />
            ))}
            {plate.blocks.map(([x, y, w, h], i) => (
              <rect key={i} x={x} y={y} width={w} height={h} rx={10} />
            ))}
            {SCREWS.map(([x, y]) => (
              <g key={`${x} ${y}`} className={styles.screw} transform={`translate(${x} ${y})`}>
                <circle r={18} />
                <path d="M-9 -6 9 6" />
              </g>
            ))}
          </svg>
          <div className={styles.shot}>
            <Shot plate={plate} alt={plate.alt} eager={eager} />
            {/* The sockets the parts lift out of. */}
            {plate.parts.map((part, i) => (
              <i key={i} style={place(part)} aria-hidden="true" />
            ))}
          </div>
          <div className={styles.parts} aria-hidden="true">
            {plate.parts.map((part, i) => {
              const [x, y, w, h] = part
              return (
                <span key={i} style={place(part)}>
                  <span style={{ width: pct(1440, w), height: pct(900, h), left: pct(-x, w), top: pct(-y, h) }}>
                    <Shot plate={plate} alt="" />
                  </span>
                </span>
              )
            })}
          </div>
        </div>
      </div>
    </ViewTransition>
  )
}
