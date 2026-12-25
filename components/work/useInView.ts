"use client"

import { useEffect, useRef, useState } from "react"

/** True while the element is on screen (or has been, with `once`). */
export function useInView<T extends Element>({ once = false, rootMargin = "0px", threshold = 0 } = {}) {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting)
        if (once && entry.isIntersecting) observer.disconnect()
      },
      { rootMargin, threshold },
    )
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [once, rootMargin, threshold])
  return [ref, inView] as const
}
