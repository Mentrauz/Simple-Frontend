"use client"

import { useEffect, useState } from "react"
import ui from "@/components/work/ui.module.css"
import { useInView } from "@/components/work/useInView"
import styles from "./how.module.css"

const CHOICES = [
  "Every experiment and demo works from the keyboard, including dragging and resizing with arrow keys.",
  "The Motion switch and your system’s reduced-motion setting stop movement.",
  "Keyboard focus always has a visible ring.",
  "Light and dark follow your system.",
  "Run results and copy confirmations are announced to screen readers.",
  "The 3D part has a flat fallback when WebGL is not available.",
]

type Figures = { fps: number | null; bytes: number; files: number; hidden: number; elements: number }

function readPage(): Omit<Figures, "fps"> {
  const entries = performance.getEntriesByType("navigation").concat(performance.getEntriesByType("resource")) as PerformanceResourceTiming[]
  return {
    bytes: entries.reduce((sum, e) => sum + e.transferSize, 0),
    files: entries.length,
    // A file from another origin reports nothing at all unless its server allows it.
    hidden: entries.filter((e) => !e.transferSize && !e.decodedBodySize).length,
    elements: document.getElementsByTagName("*").length,
  }
}

const size = (bytes: number) => (bytes < 1e6 ? `${Math.round(bytes / 1000)} kB` : `${(bytes / 1e6).toFixed(2)} MB`)

export default function HowBuilt() {
  const [ref, visible] = useInView<HTMLElement>()
  const [f, setFigures] = useState<Figures | null>(null)

  // Count frames only while the figures are on screen.
  useEffect(() => {
    if (!visible) return
    let frames = 0
    let since = performance.now()
    let raf = requestAnimationFrame(function tick(now) {
      frames++
      if (now - since >= 1000) {
        const fps = Math.round((frames * 1000) / (now - since))
        frames = 0
        since = now
        setFigures({ fps, ...readPage() })
      }
      raf = requestAnimationFrame(tick)
    })
    // oxlint-disable-next-line react/set-state-in-effect -- reads something outside React, which is not known during render
    setFigures({ fps: null, ...readPage() })
    return () => cancelAnimationFrame(raf)
  }, [visible])

  const figures = [
    ["Frame rate", f?.fps ? `${f.fps} fps` : "…", "Counted only while this is on screen"],
    ["Data transferred", f ? size(f.bytes) : "…", !f ? "" : f.hidden ? `Your browser hides the size of ${f.hidden} of ${f.files} files, so they are not counted` : f.bytes ? `Across ${f.files} files. Cached files count as nothing` : "Everything came from your cache"],
    ["Elements on the page", f ? f.elements.toLocaleString("en-GB") : "…", "Counted in the document right now"],
  ]

  return (
    <section ref={ref} data-free className={`${ui.page} ${ui.section}`} aria-labelledby="how-title">
      <div className={ui.grid}>
        <div className={`${styles.head} ${ui.stack}`}>
          <h2 id="how-title" className={ui.h2} data-measure>
            How it’s built
          </h2>
          <p className={ui.lead}>Measured on this device, in this browser, as you read.</p>
        </div>
        <dl className={styles.figures} data-measure>
          {figures.map(([name, value, note]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd className={styles.value}>{value}</dd>
              <dd className={ui.muted}>{note}</dd>
            </div>
          ))}
        </dl>
        <div className={`${styles.choices} ${ui.stack}`}>
          <h3 className={ui.h3}>Accessibility choices</h3>
          <ul>
            {CHOICES.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
