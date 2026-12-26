import Link from "next/link"
import { notFound } from "next/navigation"
import { getProject, nextProject, PROJECTS, type Project } from "@/lib/work"
import Plate from "@/components/work/Plate"
import Facets from "@/components/work/demos/Facets"
import Loudness from "@/components/work/demos/Loudness"
import NodeCanvas from "@/components/work/demos/NodeCanvas"
import TweakSearch from "@/components/work/demos/TweakSearch"
import ui from "@/components/work/ui.module.css"
import styles from "./case.module.css"

const DEMOS: Record<Project["slug"], () => React.ReactNode> = {
  "agent-hub": NodeCanvas,
  hireme: Facets,
  "optimise-windows": TweakSearch,
  "ai-clipper": Loudness,
}

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => PROJECTS.map(({ slug }) => ({ slug }))

export async function generateMetadata({ params }: Props) {
  const project = getProject((await params).slug)
  if (!project) return
  const url = `/work/${project.slug}`
  const image = { url: `/og/${project.slug}.jpg`, width: 1200, height: 630, alt: `${project.name}: ${project.summary}` }
  return {
    title: `${project.name} | Soumya Singh`,
    description: project.summary,
    alternates: { canonical: url },
    // Replaces the layout's openGraph whole, so type and siteName are repeated.
    openGraph: { type: "website", siteName: "Soumya Singh", url, images: [image] },
  }
}

export default async function CaseStudy({ params }: Props) {
  const project = getProject((await params).slug)
  if (!project) notFound()
  const next = nextProject(project.slug)
  const Demo = DEMOS[project.slug]

  return (
    <main id="main" tabIndex={-1} className={`${ui.page} ${styles.case}`}>
      <header className={`${ui.section} ${styles.top}`}>
        <Link className={styles.back} href={`/#work-${project.slug}`} data-measure>
          All work
        </Link>
        <div className={`${ui.stack} ${styles.intro}`}>
          <h1 className={`${ui.h1} ${project.slug === "ai-clipper" || project.slug === "optimise-windows" ? styles.long : ""}`} data-measure>
            {project.name}
          </h1>
          <p className={ui.lead} data-measure>
            {project.summary}
          </p>
          <p className={ui.muted}>{project.status}</p>
          <p className={ui.row}>
            {project.links.map((l, i) => (
              <a key={l.href} className={i ? ui.key : ui.keyPrimary} href={l.href} data-measure>
                {l.label}
              </a>
            ))}
          </p>
        </div>
        <div className={styles.plate} data-plate-host data-measure>
          <Plate project={project} eager />
        </div>
      </header>

      <div className={ui.section}>
        <section className={styles.row}>
          <h2 className={ui.h2}>The problem</h2>
          <p className={styles.big} data-measure>
            {project.problem}
          </p>
        </section>

        <section className={styles.row}>
          <h2 className={ui.h2}>How it works</h2>
          <ol className={styles.steps} data-measure>
            {project.how.map((step, i) => (
              <li key={step}>
                <span aria-hidden="true">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section className={styles.demo} aria-labelledby="demo-title">
          <header className={ui.stack}>
            <h2 id="demo-title" className={ui.h2}>
              {project.demo.title}
            </h2>
            <p className={ui.lead}>{project.demo.text}</p>
            <span className={ui.sample}>Sample data</span>
          </header>
          <div className={ui.panel} data-measure>
            <Demo />
          </div>
        </section>

        <section className={styles.hard} aria-labelledby="hard-title">
          <h2 id="hard-title" className={ui.h2}>
            The hard parts
          </h2>
          {project.hard.map((part) => (
            <div key={part.title} className={styles.part} data-measure>
              <div className={ui.stack}>
                <h3 className={ui.h3}>{part.title}</h3>
                <p>{part.text}</p>
              </div>
              <figure className={ui.excerpt}>
                <pre tabIndex={0}>
                  <code>{part.code}</code>
                </pre>
                <figcaption>From {part.file}</figcaption>
              </figure>
            </div>
          ))}
        </section>

        <section className={styles.row}>
          <h2 className={ui.h2}>Stack</h2>
          <ul className={styles.stack} data-measure>
            {project.stack.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </section>

        <section className={styles.row}>
          <h2 className={ui.h2}>Honest limits</h2>
          <ul className={styles.limits} data-measure>
            {project.limits.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>

        <nav className={styles.next} aria-label="Next project">
          <Link className={ui.panel} href={`/work/${next.slug}`} data-measure>
            <span className={ui.muted}>Next project</span>
            <strong className={ui.h2}>{next.name}</strong>
            <span>{next.summary}</span>
          </Link>
        </nav>
      </div>
    </main>
  )
}
