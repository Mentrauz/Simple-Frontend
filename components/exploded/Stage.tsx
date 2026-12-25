"use client"

import dynamic from "next/dynamic"
import { Component, useState, type ReactNode, type RefObject } from "react"
import { motion as m } from "framer-motion"
import { give3dUp, retry3d } from "./gpu"
import type { Store } from "./store"
import type { useStage } from "./useStage"
import styles from "./exploded.module.css"

const Scene = dynamic(() => import("./Scene"), { ssr: false })

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    give3dUp()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

type Props = {
  mode: "explode" | "contact"
  stage: ReturnType<typeof useStage>
  store: Store
  still: boolean
  labels: RefObject<HTMLDivElement | null>
  controls?: RefObject<HTMLDivElement | null>
  drawing: ReactNode
}

/** The drawing and the 3D. They are never visible together: one fades out before the other comes in. */
export default function Stage({ mode, stage, store, still, labels, controls, drawing }: Props) {
  const { load, ready, setReady, theme, narrow } = stage
  // A new key mounts a new layer and canvas; the drawing covers until it is ready.
  const [attempt, setAttempt] = useState(0)
  const lost = () => {
    if (!retry3d()) return
    setReady(false)
    setAttempt((n) => n + 1)
  }
  return (
    <>
      <m.div className={styles.layer} initial={false} animate={{ opacity: ready ? 0 : 1 }} transition={{ duration: ready && !still ? 0.2 : 0 }}>
        {drawing}
      </m.div>
      {load && (
        <m.div
          key={attempt}
          className={styles.layer}
          initial={{ opacity: 0 }}
          animate={{ opacity: ready ? 1 : 0 }}
          transition={{ duration: still ? 0 : 0.3, delay: ready && !still ? 0.2 : 0 }}
        >
          <Boundary>
            <Scene mode={mode} store={store} theme={theme} narrow={narrow} still={still} labels={labels} controls={controls} onReady={() => setReady(true)} onFail={lost} />
          </Boundary>
        </m.div>
      )}
      <div ref={labels} className={styles.layer} />
    </>
  )
}
