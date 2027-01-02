import ui from "@/components/work/ui.module.css"
import { EMAIL, LINKEDIN } from "@/lib/site"
import styles from "./about.module.css"

const EXPERIENCE = [
  ["AI Solutions Engineer", "BDA Technologies, remote", "September 2026 to present", "I work with clients to find bottlenecks and deliver AI integrations and custom web solutions with React, Vite, Next.js and n8n."],
  ["Full Stack Developer", "TMS Groups, Gurugram", "December 2024 to December 2025", "I was the sole developer of a payroll and HR platform, which cut payroll processing from three days to four hours."],
  ["Website redesign", "Lieferando.de, Germany, remote", "July 2024", ""],
  ["Research: generative AI for personalised content", "Team project", "March to September 2025", ""],
] as const

const QUOTES = [
  ["Soumya's Excellence in Web Development helped us build a better HR and Payroll system for our company.", "Mr. Abhishek Tondak", "CEO, TMS Groups"],
  ["He collaborated very well with the team to build our all new website and we are very happy with the results.", "Jürgen", "Senior Developer, Lieferando.de"],
] as const

function Quote({ quote: [text, who, role] }: { quote: (typeof QUOTES)[number] }) {
  return (
    <figure className={styles.quote} data-measure>
      <blockquote>
        <p>“{text}”</p>
      </blockquote>
      <figcaption>
        {who}, <span className={ui.muted}>{role}</span>
      </figcaption>
    </figure>
  )
}

export default function About() {
  return (
    <section id="about" data-free className={`${ui.page} ${ui.section} ${styles.about}`} aria-labelledby="about-title">
      <div className={ui.grid}>
        <div className={`${styles.intro} ${ui.stack}`}>
          <h2 id="about-title" className={ui.h2} data-measure>
            About
          </h2>
          <p className={ui.lead} data-measure>
            I’m based in Bengaluru. At BDA Technologies, I work with clients to find repetitive tasks and automate them.
          </p>
          <p className={ui.row}>
            <a className={ui.keyPrimary} href={EMAIL} data-measure>
              Email me
            </a>
            <a className={ui.key} href={LINKEDIN} data-measure>
              LinkedIn
            </a>
          </p>
          <Quote quote={QUOTES[0]} />
        </div>

        <div className={styles.record}>
          <h3 className={ui.h3}>Experience</h3>
          <ol className={styles.list}>
            {EXPERIENCE.map(([role, place, when, what]) => (
              <li key={role} data-measure>
                <h4>{role}</h4>
                <p className={styles.when}>{when}</p>
                <p className={ui.muted}>{place}</p>
                {what && <p className={styles.what}>{what}</p>}
              </li>
            ))}
          </ol>
          <h3 className={ui.h3}>Education</h3>
          <ol className={styles.list}>
            <li data-measure>
              <h4>B.Tech in Computer Science and Engineering</h4>
              <p className={styles.when}>2022 to February 2026</p>
              <p className={ui.muted}>Marwadi University</p>
              <p className={styles.what}>I hosted an introductory deep learning workshop for more than 80 students.</p>
            </li>
          </ol>
          <Quote quote={QUOTES[1]} />
        </div>
      </div>
    </section>
  )
}
