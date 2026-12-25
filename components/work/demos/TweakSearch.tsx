"use client"

import { useState } from "react"
import ui from "../ui.module.css"
import { isHit, search, type Reason } from "./fuzzy"
import styles from "./search.module.css"

const TWEAKS = [
  { title: "Turn off startup apps", text: "Fewer programs open at sign-in, so the PC is ready sooner." },
  { title: "Set power mode for battery life", text: "Lets a laptop draw less power when unplugged." },
  { title: "Restart instead of shutting down", text: "Clears what a shutdown keeps in hibernation." },
  { title: "Send games to the dedicated graphics card", text: "Stops a game running on the weaker chip and losing frames." },
  { title: "Run the display at its full refresh rate", text: "Motion looks smoother, especially in games." },
  { title: "Free up storage space", text: "Removes temporary files and old update leftovers." },
  { title: "Check Windows Security is on", text: "The built-in antivirus, called Defender, needs no extra software." },
  { title: "Reduce visual effects", text: "Less animation can help the performance of an older PC." },
  { title: "Silence tips and suggestions", text: "Fewer notifications from Windows itself." },
]
const EXAMPLES = ["batery", "slow boot", "fps", "antivirus", "storge"]

function Marked({ text, reasons, where }: { text: string; reasons: Reason[]; where: Reason["where"] }) {
  return <>{text.split(/([\s,.-]+)/).map((part, i) => (isHit(part, reasons, where) ? <mark key={i}>{part}</mark> : part))}</>
}

export default function TweakSearch() {
  const [query, setQuery] = useState("batery")
  const results = search(query, TWEAKS)

  return (
    <div className={ui.stack}>
      <label className={styles.field}>
        Search the sample tweaks
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" />
      </label>
      <div className={ui.row} role="group" aria-label="Example searches">
        {EXAMPLES.map((e) => (
          <button key={e} type="button" className={ui.key} aria-pressed={query === e} onClick={() => setQuery(e)}>
            {e}
          </button>
        ))}
      </div>
      <p role="status" className={ui.muted}>
        {results.length ? `${results.length} ${results.length === 1 ? "result" : "results"}` : query.trim() ? "Nothing matches. Try one of the examples" : "Type a symptom"}
      </p>
      <ol className={styles.results}>
        {results.map(({ entry, reasons }) => (
          <li key={entry.title}>
            <h3>
              <Marked text={entry.title} reasons={reasons} where="title" />
            </h3>
            <p>
              <Marked text={entry.text} reasons={reasons} where="text" />
            </p>
            <ul aria-label="Why it matched">
              {reasons.map((r) => (
                <li key={r.typed}>
                  “{r.typed}” found “{r.found}” in the {r.where === "title" ? "title" : "description"}: {r.how}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  )
}
