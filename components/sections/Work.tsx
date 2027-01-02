import Link from "next/link"
import { PROJECTS } from "@/lib/work"
import Plate from "@/components/work/Plate"
import ui from "@/components/work/ui.module.css"
import styles from "./work.module.css"

export default function Work() {
  return (
    <section id="work" data-free className={`${ui.page} ${ui.section}`} aria-labelledby="work-title">
      <header className={styles.heading}>
        <p className={styles.eyebrow}>A selection / 2023—26</p>
        <h2 id="work-title" className={`${ui.h2} ${styles.title}`} data-measure>
          Selected<br className={styles.titleBreak} /> work<span>.</span>
        </h2>
        <p className={styles.intro}>Interfaces, tools and systems made to solve a specific problem.</p>
      </header>
      <ul className={styles.list}>
        {PROJECTS.map((p, i) => (
          <li key={p.slug} id={`work-${p.slug}`} className={styles.project} data-plate-host data-measure>
            <Plate project={p} auto eager={i === 0} />
            <div className={styles.text}>
              <span className={styles.index} aria-hidden="true">0{i + 1} <i /></span>
              <h3 className={ui.h3}>
                <Link className={styles.link} href={`/work/${p.slug}`}>
                  {p.name}
                </Link>
              </h3>
              <p className={ui.lead}>{p.summary}</p>
              <p className={ui.muted}>{p.status}</p>
              <span className={styles.open} aria-hidden="true">Explore case <span>↗</span></span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
