"use client"

import { useEffect, useRef, useState } from "react"
import { usePrefs } from "@/components/site/prefs"
import { ADDRESS, EMAIL, LINKEDIN } from "@/lib/site"
import { PageFace, PlateFace, SideWall } from "./Fallback"
import Stage from "./Stage"
import { COPY } from "./layout"
import { createStore } from "./store"
import { useStage } from "./useStage"
import { archivo } from "./fonts"
import { clamp, smooth } from "./view"
import styles from "./exploded.module.css"

/** The end of the homepage: the slab turns over to its maker's plate. */
export default function ContactScene() {
  const [store] = useState(createStore)
  const section = useRef<HTMLElement>(null)
  const stageEl = useRef<HTMLDivElement>(null)
  const flip = useRef<HTMLDivElement>(null)
  const labels = useRef<HTMLDivElement>(null)
  const { inspect, motion } = usePrefs()
  const stage = useStage(stageEl, store, inspect, motion)
  const [status, setStatus] = useState("")

  useEffect(() => {
    const el = section.current!
    const scroll = () => {
      const r = el.getBoundingClientRect()
      // Front while it arrives, then over; with motion off it simply shows the back.
      const turn = motion ? smooth((clamp(-r.top / Math.max(1, r.height - innerHeight)) - 0.08) / 0.74) : 1
      // oxlint-disable-next-line react/immutability -- the store is mutable on purpose: scroll and pointer feed the 3D without re-rendering
      store.t = turn
      if (flip.current) flip.current.style.transform = `rotateY(${turn * 180}deg)`
      store.invalidate()
    }
    scroll()
    addEventListener("scroll", scroll, { passive: true })
    const resized = new ResizeObserver(scroll)
    resized.observe(el)
    return () => {
      removeEventListener("scroll", scroll)
      resized.disconnect()
    }
  }, [motion, store])

  useEffect(() => {
    if (!status) return
    const clear = setTimeout(() => setStatus(""), 6000)
    return () => clearTimeout(clear)
  }, [status])

  const copy = async () => {
    setStatus("")
    try {
      await navigator.clipboard.writeText(ADDRESS)
      setStatus("Address copied")
    } catch {
      setStatus(`Could not copy. The address is ${ADDRESS}`)
    }
  }

  return (
    <section ref={section} id="contact" tabIndex={-1} data-ends className={`${styles.root} ${styles.contact} ${archivo.className}`} aria-labelledby="contact-heading">
      <div ref={stageEl} className={styles.stage} aria-hidden="true" data-measure-cover>
        <Stage
          mode="contact"
          stage={stage}
          store={store}
          still={!motion}
          labels={labels}
          drawing={
            <div className={styles.flipper}>
              <div ref={flip} className={styles.card}>
                <PageFace />
                <PlateFace />
                {Array.from({ length: 17 }, (_, i) => i - 8).map((z) => (
                  <SideWall key={z} z={z} />
                ))}
              </div>
            </div>
          }
        />
      </div>
      <div className={styles.content}>
        <div className={styles.pin}>
          <div className={styles.grid}>
            <div className={styles.caption}>
              <h2 id="contact-heading" data-measure>
                Tell me what you want built
              </h2>
              <div className={styles.actions}>
                <a className={styles.primary} href={EMAIL} data-measure>
                  Email me
                </a>
                <button type="button" className={styles.secondary} onClick={copy} data-measure>
                  Copy address
                </button>
              </div>
              <a className={styles.link} href={LINKEDIN} data-measure>
                {COPY.link}
              </a>
              <p role="status" className={styles.status}>
                {status}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
