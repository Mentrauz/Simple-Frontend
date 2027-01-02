"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useEffect, useId, useRef, useState } from "react"
import InspectLayer from "./InspectLayer"
import { watchScene } from "./lit"
import { usePrefs } from "./prefs"
import { archivo } from "@/components/exploded/fonts"
import { themeCss } from "@/components/exploded/theme"
import { LINKS } from "@/lib/site"
import styles from "./site.module.css"

function Switch({ label, on, onChange, note }: { label: string; on: boolean; onChange: (v: boolean) => void; note?: string }) {
  const locked = !!note
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-disabled={locked || undefined}
      title={note}
      className={styles.switch}
      onClick={() => !locked && onChange(!on)}
      data-measure
    >
      <span>{label}</span>
      <span className={styles.track} aria-hidden="true">
        <span />
      </span>
    </button>
  )
}

/** Site navigation with the Inspect and Motion switches. Self-contained: works on any route. */
export default function Nav() {
  const { inspect, motion, setInspect, setMotion } = usePrefs()
  const [open, setOpen] = useState(false)
  const [system, setSystem] = useState(false)
  const [clear, setClear] = useState(true)
  const [current, setCurrent] = useState("")
  const path = usePathname()
  const menu = useRef<HTMLDivElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)")
    const read = () => setSystem(m.matches)
    read()
    m.addEventListener("change", read)
    return () => m.removeEventListener("change", read)
  }, [])

  // Subscribed again on each route, which reads the new page at once. React skips unchanged values.
  useEffect(
    () =>
      watchScene((s) => {
        setClear(s.clear)
        setCurrent(s.current)
      }),
    [path],
  )

  // Going Back to an address with a #section lands on the section, not where you were reading.
  // So the #section is dropped from this history entry on the way to another page.
  useEffect(() => {
    const leave = (e: MouseEvent) => {
      const a = (e.target as Element).closest("a")
      if (a && location.hash && a.origin === location.origin && a.pathname !== location.pathname)
        history.replaceState(null, "", location.pathname + location.search)
    }
    addEventListener("click", leave, true)
    return () => removeEventListener("click", leave, true)
  }, [])

  // The open menu takes focus, and closes on Escape, on an outside press or when focus leaves.
  useEffect(() => {
    if (!open) return
    menu.current?.querySelector<HTMLElement>("ul a")?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      setOpen(false)
      toggle.current?.focus()
    }
    const outside = (e: Event) => {
      if (!menu.current?.contains(e.target as Node)) setOpen(false)
    }
    const wide = window.matchMedia("(min-width: 901px)")
    const widened = () => setOpen(false)
    document.addEventListener("keydown", key)
    document.addEventListener("pointerdown", outside)
    document.addEventListener("focusin", outside)
    wide.addEventListener("change", widened)
    return () => {
      document.removeEventListener("keydown", key)
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("focusin", outside)
      wide.removeEventListener("change", widened)
    }
  }, [open])

  return (
    <div className={archivo.className}>
      <style>{themeCss}</style>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          // Moved by hand: a #main history entry would spoil where Back returns to.
          e.preventDefault()
          const main = document.getElementById("main")
          main?.focus({ preventScroll: true })
          main?.scrollIntoView()
        }}
      >
        Skip to content
      </a>
      <header className={styles.bar} data-nav data-clear={(clear && !open) || undefined}>
        <Link className={styles.name} href="/" data-measure>
          Soumya Singh
        </Link>
        <div ref={menu} className={styles.menu}>
          <button ref={toggle} type="button" className={styles.menuButton} aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)} data-measure>
            {open ? "Close" : "Menu"}
          </button>
          <div id={id} className={styles.links} data-open={open}>
            <nav aria-label="Main">
              <ul>
                {LINKS.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href} onClick={() => setOpen(false)} aria-current={path === "/" && href === `/#${current}` ? "location" : undefined} data-measure>
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <div className={styles.switches}>
              <Switch label="Inspect" on={inspect} onChange={setInspect} />
              <Switch label="Motion" on={motion} onChange={setMotion} note={system ? "Your system asks for reduced motion" : undefined} />
            </div>
          </div>
        </div>
      </header>
      <InspectLayer />
    </div>
  )
}
