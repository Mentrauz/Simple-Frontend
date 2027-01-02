"use client"

import { useState, type ReactNode } from "react"
import ui from "./ui.module.css"

/** Code the visitor can take away. */
export default function CodeBlock({ code, label, children }: { code: string; label: string; children?: ReactNode }) {
  const [note, setNote] = useState("")
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setNote("Copied")
    } catch {
      setNote("Copying is blocked here. Select the code instead")
    }
    setTimeout(() => setNote(""), 2500)
  }
  return (
    <div className={ui.codeBlock}>
      <pre tabIndex={0} aria-label={label}>
        <code>{code}</code>
      </pre>
      <div className={ui.row}>
        <button type="button" className={ui.key} onClick={copy}>
          Copy code
        </button>
        {children}
        <span role="status" className={ui.muted}>
          {note}
        </span>
      </div>
    </div>
  )
}
