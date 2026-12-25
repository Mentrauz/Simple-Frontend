import type React from "react"
import ui from "@/components/work/ui.module.css"
import Board from "./experiments/Board"
import FrameGrid from "./experiments/FrameGrid"
import Material from "./experiments/Material"
import Spring from "./experiments/Spring"
import TypeLab from "./experiments/TypeLab"
import styles from "./playground.module.css"

const EXPERIMENTS: [string, string, string, React.ComponentType][] = [
  ["spring", "Spring tuner", "Set the three numbers, or drag the block and let go. The curve and the block use the same maths.", Spring],
  ["material", "Material editor", "Drag the part to turn it, or use the arrow keys.", Material],
  ["board", "Layout board", "Drag a block to move it, or its corner to resize. With a block focused, arrows move it and Shift with arrows resizes it.", Board],
  ["type", "Type", "One font file. Move over the words, or use the sliders.", TypeLab],
  ["frames", "Expanding grid", "Point at, focus or tap a frame and its row and column make room.", FrameGrid],
]

export default function Playground() {
  return (
    <section id="playground" data-free className={`${ui.page} ${ui.section}`} aria-labelledby="playground-title">
      <h2 id="playground-title" className={`${ui.h2} ${styles.title}`} data-measure>
        Playground
      </h2>
      <div className={ui.grid}>
        {EXPERIMENTS.map(([key, name, how, Experiment]) => (
          <article key={key} className={`${ui.panel} ${ui.stack} ${styles[key]}`} aria-labelledby={`${key}-title`} data-measure>
            <header className={styles.head}>
              <h3 id={`${key}-title`} className={ui.h3}>
                {name}
              </h3>
              <p className={ui.lead}>{how}</p>
            </header>
            <Experiment />
          </article>
        ))}
      </div>
    </section>
  )
}
