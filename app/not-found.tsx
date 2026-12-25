import Link from "next/link"
import ui from "@/components/work/ui.module.css"
import styles from "./not-found.module.css"

export const metadata = { title: "Page not found | Soumya Singh" }

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className={`${ui.page} ${ui.section} ${styles.lost}`}>
      <div className={ui.stack}>
        <h1 className={ui.h1} data-measure>
          Page not found
        </h1>
        <p className={ui.lead}>There is nothing at this address.</p>
        <p className={ui.row}>
          <Link className={ui.keyPrimary} href="/" data-measure>
            Go to the homepage
          </Link>
          <Link className={ui.key} href="/#work" data-measure>
            See the work
          </Link>
        </p>
      </div>
      {/* A back plate with nothing mounted on it. */}
      <div className={styles.plate} aria-hidden="true">
        <span>404</span>
      </div>
    </main>
  )
}
