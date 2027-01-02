"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useRef, useState, type MouseEvent } from "react"
import ui from "@/components/work/ui.module.css"
import { Wall } from "@/components/site/Backdrop"
import { usePrefs } from "@/components/site/prefs"
import { travel } from "@/components/site/scroll"
import Fallback, { drawSlab, drawnCorners } from "./Fallback"
import Stage from "./Stage"
import { CARDS, COPY, LAYERS } from "./layout"
import { createStore } from "./store"
import { useStage } from "./useStage"
import { condense, focus, smooth } from "./view"
import { placeControls, settled } from "./controls"
import styles from "./exploded.module.css"

const SWITCHES = ["Left demo switch, changes no setting", "Right demo switch, changes no setting"]
/** The list item in the work section that each card stands for. */
const workId = (slug: string) => `work-${slug}`
/** The stop for one layer, for the rail's links. */
const layerId = (name: string) => `layer-${name.toLowerCase()}`

/** Moves focus to where a link has taken the visitor, without disturbing the scroll on its way there. */
function arrive(id: string) {
  requestAnimationFrame(() => {
    const el = document.getElementById(id)
    ;(el?.querySelector<HTMLElement>("h3 a") ?? el)?.focus({ preventScroll: true })
  })
}
/** Back must return to this spot, not to a #section the address still carries (as Nav does). */
function keepSpot() {
  if (location.hash) history.replaceState(null, "", location.pathname + location.search)
}
const follow = (e: MouseEvent, id: string) => {
  // With a modifier the link opens elsewhere, so this page stays as it is.
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  keepSpot()
  arrive(id)
}

/** The hero and the take-apart section. */
export default function ExplodedPage() {
  const [store] = useState(createStore)
  const wrap = useRef<HTMLDivElement>(null)
  const stageEl = useRef<HTMLDivElement>(null)
  const headline = useRef<HTMLHeadingElement>(null)
  const labels = useRef<HTMLDivElement>(null)
  const { inspect, motion } = usePrefs()
  const stage = useStage(stageEl, store, inspect, motion)
  const { ready, narrow } = stage
  const router = useRouter()
  const controls = useRef<HTMLDivElement>(null)
  const rail = useRef<HTMLElement>(null)
  const draw = useRef(() => {})
  /** What is holding a part up: "<part>:part" for its control, "<part>:link" for its small link. */
  const held = useRef(new Set<string>())
  const trip = useRef(() => {})
  const [swapped, setSwapped] = useState(false)
  const [flips, setFlips] = useState<(boolean | null)[]>([null, null])

  const raise = () => {
    // oxlint-disable-next-line react/immutability -- the store is mutable on purpose: scroll and pointer feed the 3D without re-rendering
    store.lifts = store.lifts.map((_, i) => held.current.has(`${i}:part`) || held.current.has(`${i}:link`))
    draw.current()
  }
  const hold = (i: number, by: "part" | "link", on: boolean) => {
    if (on) held.current.add(`${i}:${by}`)
    else held.current.delete(`${i}:${by}`)
    raise()
  }

  // Once the plate is back in the stack, its buttons take their own colours again and the model
  // switches mirror the real ones.
  useEffect(() => {
    // oxlint-disable-next-line react/immutability -- as above
    store.home = () => {
      let changed = false
      for (let i = 0; i < 7; i++) changed = held.current.delete(`${i}:part`) || changed
      if (store.swap) {
        store.swap = false
        setSwapped(false)
        changed = true
      }
      if (store.flips.some((f) => f !== null)) {
        store.flips = [null, null]
        setFlips(store.flips)
        changed = true
      }
      if (!changed) return
      store.lifts = store.lifts.map((_, i) => held.current.has(`${i}:link`))
      store.invalidate()
    }
  }, [store])

  // Scroll position becomes the stage number, written straight to the store, the headline and the drawing.
  useEffect(() => {
    const el = wrap.current!
    const stages = [...el.querySelectorAll<HTMLElement>("[data-stage]")]
    let tops: number[] = []
    const scroll = () => {
      const y = -el.getBoundingClientRect().top
      let i = 0
      while (i < tops.length - 2 && y >= tops[i + 1]) i++
      let t = motion ? i + Math.min(1, Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i]))) : 0
      // Scroll positions are whole device pixels: at a stop, the number is exactly the stop's.
      if (motion && Math.abs(y - tops[Math.round(t)]) < 1) t = Math.round(t)
      // Words fade as they leave their stop, so none streak past. With motion off they are left alone.
      stages.forEach((s, k) => {
        if (motion) s.style.setProperty("--fade", smooth(1 - (Math.abs(t - k) - 0.05) / 0.4).toFixed(3))
        else s.style.removeProperty("--fade")
      })
      store.t = t
      // The rail shows from the layers list to the last layer. Written here, so scrolling never re-renders.
      const marks = rail.current
      // Gone first when leaving the page, while this is still listening.
      const shown = t > 0.6 && t < 6.5
      marks?.toggleAttribute("data-on", shown)
      if (marks) marks.inert = !shown
      marks?.querySelectorAll("a[data-layer]").forEach((a, k) => (Math.round(t) === k + 2 ? a.setAttribute("aria-current", "step") : a.removeAttribute("aria-current")))
      if (headline.current) headline.current.style.fontStretch = motion ? `${condense(t).toFixed(1)}%` : ""
      const svg = stageEl.current?.querySelector("svg")
      // Before drawing, so the drawing shows what was put back. The 3D calls this itself, on its
      // own sprung number; with motion off there is no plate out and nothing left to work it with.
      if (!motion || (!ready && !focus(t, 3))) store.home()
      // With motion off the drawing is the static exploded view and stays as rendered.
      if (!ready && motion && svg) {
        drawSlab(svg, t, narrow, store)
        if (controls.current) placeControls(controls.current, settled(t), (i) => drawnCorners(svg, i, store.lifts[i]))
      }
      store.invalidate()
    }
    draw.current = scroll
    const measure = () => {
      const base = el.getBoundingClientRect().top
      tops = stages.map((s) => s.getBoundingClientRect().top - base)
      scroll()
    }
    const resized = new ResizeObserver(measure)
    resized.observe(el)
    measure()
    addEventListener("scroll", scroll, { passive: true })
    return () => {
      resized.disconnect()
      removeEventListener("scroll", scroll)
    }
  }, [motion, ready, narrow, store])

  // The real switches change what the model ones show, in the drawing too.
  useEffect(() => draw.current(), [inspect, motion])

  const swap = (i: number) => {
    // oxlint-disable-next-line react/immutability -- as above
    store.swap = !store.swap
    // oxlint-disable-next-line react/immutability -- as above
    store.kicks[i] = true
    setSwapped(store.swap)
    draw.current()
  }
  const flip = (i: number) => {
    // oxlint-disable-next-line react/immutability -- as above
    store.flips = store.flips.map((f, j) => (j === i ? !(f ?? [store.inspect, store.motion][i]) : f))
    setFlips(store.flips)
    draw.current()
  }
  // Swap, leave a moment to see it, then go. Anything the visitor does meanwhile calls it off.
  const email = () => {
    swap(1)
    trip.current()
    const from = scrollY
    const events = ["wheel", "touchstart", "pointerdown", "keydown", "popstate"]
    const cancel = () => {
      clearTimeout(timer)
      events.forEach((n) => removeEventListener(n, cancel, true))
    }
    const timer = setTimeout(() => {
      cancel()
      if (!settled(store.t) || Math.abs(scrollY - from) > 80) return
      keepSpot()
      if (!travel("#contact")) router.push("#contact")
      arrive("contact")
    }, 300)
    events.forEach((n) => addEventListener(n, cancel, true))
    trip.current = cancel
  }
  useEffect(() => () => trip.current(), [])

  const part = (i: number) => ({
    onPointerEnter: (e: { pointerType: string }) => e.pointerType === "mouse" && hold(i, "part", true),
    onPointerLeave: () => hold(i, "part", false),
    onFocus: (e: { target: Element }) => e.target.matches(":focus-visible") && hold(i, "part", true),
    onBlur: () => hold(i, "part", false),
  })

  return (
    <div className={styles.root}>
      <div className={styles.guides} aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} />
        ))}
      </div>

      <div ref={wrap} id="top" className={styles.wrap} data-lit>
        <div ref={stageEl} className={styles.stage} aria-hidden="true" data-measure-cover>
          {narrow && <Wall />}
          {/* A new drawing per mode, so nothing the scroll wrote on the old one survives. */}
          <Stage mode="explode" stage={stage} store={store} still={!motion} labels={labels} controls={controls} drawing={<Fallback key={String(motion)} exploded={!motion} />} />
        </div>

        <nav ref={rail} className={styles.rail} aria-label="Layers" inert>
          {LAYERS.map((l, i) => (
            <a key={l.name} href={`#${layerId(l.name)}`} aria-label={l.name} title={l.name} data-layer>
              <span className={styles.balloon}>{i + 1}</span>
            </a>
          ))}
          <Link href="#work" className={styles.skipRail} onClick={(e) => follow(e, "work")}>
            Skip to work
          </Link>
        </nav>

        <div className={styles.content}>
          <section className={styles.hero} data-stage>
            <div className={styles.heroInner}>
              <div className={styles.grid}>
                <div className={styles.copy}>
                  <h1 ref={headline} data-measure>
                    {["Soumya", "Singh"].map((line) => (
                      <span key={line}>{line} </span>
                    ))}
                  </h1>
                  <p className={styles.role} data-measure>Full-stack developer <span>·</span> Bengaluru, India</p>
                  <p className={styles.statement} data-measure>Interfaces you can take apart.</p>
                  <div className={styles.actions}>
                    <Link className={ui.keyPrimary} href="#work" data-measure>
                      Selected work
                      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                        <path d="M12 4v16M5 13l7 7 7-7" />
                      </svg>
                    </Link>
                  </div>
                  <Link className={styles.scrollCue} href="#take-apart" data-measure>
                    <span className={styles.scrollMark} aria-hidden="true">↓</span>
                    Scroll to take it apart
                  </Link>
                </div>
              </div>
            </div>
          </section>

          <section id="take-apart" className={styles.step} data-stage aria-label="Layers">
            <div className={styles.grid}>
              <ul className={styles.parts} data-measure data-place>
                {LAYERS.map((l, i) => (
                  <li key={l.name}>
                    <span className={styles.balloon}>{i + 1}</span>
                    {l.name}
                  </li>
                ))}
              </ul>
              <Link href="#work" className={styles.skipList} onClick={(e) => follow(e, "work")}>
                Skip to work
              </Link>
            </div>
          </section>

          <ol className={styles.stops}>
            {LAYERS.map((l, i) => (
              <li key={l.name} id={layerId(l.name)} className={styles.step} data-stage>
                <div className={styles.grid}>
                  <div className={styles.caption}>
                    <h2 data-measure>
                      <span className={styles.balloon} aria-hidden="true">
                        {i + 1}
                      </span>
                      {l.name}
                    </h2>
                    <p data-measure>{l.text}</p>
                    {l.name === "Components" && (
                      <div className={styles.keys} role="group" aria-label="Projects on the cards">
                        {CARDS.map((c, k) => (
                          <Link
                            key={c.name}
                            className={ui.key}
                            href={`#${workId(c.slug)}`}
                            data-measure
                            onClick={(e) => follow(e, workId(c.slug))}
                            onPointerEnter={(e) => e.pointerType === "mouse" && hold(4 + k, "link", true)}
                            onPointerLeave={() => hold(4 + k, "link", false)}
                            onFocus={() => hold(4 + k, "link", true)}
                            onBlur={() => hold(4 + k, "link", false)}
                          >
                            {c.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                {/* Laid over the parts in PARTS order. With motion off there is nothing to lay them over. */}
                {motion && l.name === "Components" && (
                  <div ref={controls} className={styles.controls}>
                    <button type="button" aria-pressed={swapped} aria-label={`${COPY.primary}: swap the two button colours`} onClick={() => swap(0)} {...part(0)} />
                    <button type="button" aria-pressed={swapped} aria-label={`${COPY.secondary}: swap the button colours, then go to contact`} onClick={email} {...part(1)} />
                    {SWITCHES.map((name, k) => (
                      <button key={name} type="button" role="switch" aria-checked={flips[k] ?? [inspect, motion][k]} aria-label={name} onClick={() => flip(k)} {...part(2 + k)} />
                    ))}
                    {/* The small links above are the keyboard route to these; the cards are for mouse and touch. */}
                    {CARDS.map((c, k) => (
                      <Link key={c.name} href={`#${workId(c.slug)}`} tabIndex={-1} aria-hidden="true" onClick={(e) => follow(e, workId(c.slug))} {...part(4 + k)} />
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ol>

          <div className={styles.rejoin} />

          <section className={styles.step} data-stage>
            <div className={styles.grid}>
              <div className={styles.caption}>
                <h2 data-measure>Back in one piece</h2>
                <div className={styles.actions}>
                  <Link className={ui.keyPrimary} href="#work" data-measure>
                    View projects
                  </Link>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
