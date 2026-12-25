import Link from "next/link"
import { PROJECTS } from "@/lib/work"
import Plate from "@/components/work/Plate"
import ui from "@/components/work/ui.module.css"
import styles from "./work.module.css"

export default function Work() {
  return (
    <section id="work" data-free className={`${ui.page} ${ui.section}`} aria-labelledby="work-title">
      <h2 id="work-title" className={`${ui.h2} ${styles.title}`} data-measure>
        Selected work
      </h2>
      <ul className={styles.list}>
        {PROJECTS.map((p, i) => (
          <li key={p.slug} id={`work-${p.slug}`} className={`${styles.project} ${styles[p.slug]}`} data-plate-host data-measure>
            <Plate project={p} auto eager={i === 0} />
            <div className={styles.text}>
              <h3 className={ui.h3}>
                <Link className={styles.link} href={`/work/${p.slug}`}>
                  {p.name}
                </Link>
              </h3>
              <p className={ui.lead}>{p.summary}</p>
              <p className={ui.muted}>{p.status}</p>
              <span className={ui.key} aria-hidden="true">
                Open case study
              </span>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
