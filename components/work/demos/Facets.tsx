"use client"

import { useState } from "react"
import ui from "../ui.module.css"
import styles from "./facets.module.css"

const GROUPS = { mode: ["Remote", "Hybrid", "Onsite"], level: ["Junior", "Mid-level", "Senior", "Lead"], family: ["Engineering", "Design", "Product"] } as const
const TITLES = { mode: "Work mode", level: "Level", family: "Role family" }
type Group = keyof typeof GROUPS
type Role = Record<Group, string>

// Invented roles, spread unevenly so the counts differ.
const ROLES: Role[] = Array.from({ length: 48 }, (_, i) => ({
  mode: GROUPS.mode[[2, 1, 2, 0, 2, 1, 2][i % 7]],
  level: GROUPS.level[[1, 2, 1, 0, 2, 3, 1, 2, 0][i % 9]],
  family: GROUPS.family[[0, 0, 1, 0, 2][i % 5]],
}))

type Selection = Record<Group, string[]>
const NONE: Selection = { mode: [], level: [], family: [] }
const groups = Object.keys(GROUPS) as Group[]

/** Within a group the choices are alternatives; between groups all must hold. */
const matching = (sel: Selection, skip?: Group) => ROLES.filter((r) => groups.every((g) => g === skip || !sel[g].length || sel[g].includes(r[g])))

export default function Facets() {
  const [sel, setSel] = useState(NONE)
  const [skipOwn, setSkipOwn] = useState(true)
  const total = matching(sel).length

  return (
    <div className={ui.stack}>
      <div className={ui.row}>
        <button type="button" role="switch" aria-checked={skipOwn} className={ui.key} onClick={() => setSkipOwn(!skipOwn)}>
          Each group ignores its own choice: {skipOwn ? "on" : "off"}
        </button>
        <button type="button" className={ui.key} onClick={() => setSel(NONE)}>
          Clear filters
        </button>
      </div>
      <p role="status" className={styles.total}>
        {total} of {ROLES.length} roles match
      </p>
      <div className={styles.groups}>
        {groups.map((g) => {
          const pool = matching(sel, skipOwn ? g : undefined)
          const against = groups.filter((o) => (o !== g || !skipOwn) && sel[o].length).map((o) => `${TITLES[o].toLowerCase()} (${sel[o].join(", ")})`)
          return (
            <fieldset key={g} className={styles.group}>
              <legend>{TITLES[g]}</legend>
              <p className={ui.muted}>Counted against {against.length ? against.join(" and ") : "no filters"}</p>
              {GROUPS[g].map((option) => {
                const count = pool.filter((r) => r[g] === option).length
                const checked = sel[g].includes(option)
                return (
                  <label key={option}>
                    <input type="checkbox" checked={checked} onChange={() => setSel({ ...sel, [g]: checked ? sel[g].filter((v) => v !== option) : [...sel[g], option] })} />
                    <span>{option}</span>
                    <span className={ui.measure}>{!checked && sel[g].length ? `+${count}` : count}</span>
                  </label>
                )
              })}
            </fieldset>
          )
        })}
      </div>
    </div>
  )
}
