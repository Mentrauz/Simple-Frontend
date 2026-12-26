"use client"

import { useEffect, useRef, useState } from "react"

/** True while the element is on screen */
export function useInView<T extends Element>({ rootMargin = "0px" } = {}) {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin },
    )
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [rootMargin])
  return [ref, inView] as const
}
