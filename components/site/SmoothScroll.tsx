"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"
import "lenis/dist/lenis.css"
import { usePrefs } from "./prefs"
import { halt, start } from "./scroll"

/** Smooth scrolling for the whole site, while motion is on. */
export default function SmoothScroll() {
  const { motion } = usePrefs()
  const path = usePathname()

  useEffect(() => (motion ? start() : undefined), [motion])
  // A new page starts at rest, wherever Next or the browser has put it.
  useEffect(() => halt(), [path])

  return null
}
