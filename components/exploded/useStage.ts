"use client"

import { useEffect, useState, type RefObject } from "react"
import { sweep } from "@/components/site/sweep"
import type { Store } from "./store"
import { use3d } from "./gpu"
import { useSlot } from "./slot"
import type { ThemeName } from "./theme"

export function useMedia(query: string) {
  const [match, setMatch] = useState<boolean | null>(null)
  useEffect(() => {
    const m = window.matchMedia(query)
    const read = () => setMatch(m.matches)
    read()
    m.addEventListener("change", read)
    return () => m.removeEventListener("change", read)
  }, [query])
  return match
}

/** Everything a stage needs to decide whether to mount the 3D, and to feed it. */
export function useStage(stage: RefObject<HTMLElement | null>, store: Store, inspect: boolean, motion: boolean) {
  const dark = useMedia("(prefers-color-scheme: dark)")
  const narrow = useMedia("(max-width: 820px)")
  const three = use3d()
  const mine = useSlot(stage)
  const [ready, setReady] = useState(false)
  const load = !!three && mine && dark !== null && narrow !== null

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- the 3D was just unmounted; its ready flag must not outlive it
    if (!load) setReady(false)
  }, [load])

  useEffect(() => {
    // oxlint-disable-next-line react/immutability -- the store is mutable on purpose: scroll and pointer feed the 3D without re-rendering
    store.inspect = inspect
    store.motion = motion
    store.invalidate()
  }, [store, inspect, motion])

  useEffect(() => {
    const follow = (v: number) => {
      // oxlint-disable-next-line react/immutability -- the store is mutable on purpose: scroll and pointer feed the 3D without re-rendering
      store.sweep = v
      store.invalidate()
    }
    follow(sweep.get())
    return sweep.on("change", follow)
  }, [store])

  // The object leans toward the mouse.
  useEffect(() => {
    if (!motion) return
    const pointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      store.px = (e.clientX / innerWidth) * 2 - 1
      store.py = (e.clientY / innerHeight) * 2 - 1
      store.invalidate()
    }
    addEventListener("pointermove", pointer, { passive: true })
    return () => removeEventListener("pointermove", pointer)
  }, [motion, store])

  const theme: ThemeName = dark ? "dark" : "light"
  return { load, ready: load && ready, setReady, theme, narrow: !!narrow }
}
