"use client"

// Whether this device can run the 3D smoothly. Software renderers, and machines whose first
// frames come out too slowly, keep the SVG drawing for the rest of the visit.
import { useSyncExternalStore } from "react"

let usable: boolean | null = null
const listeners = new Set<() => void>()

function probe() {
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true })
    if (!gl) return false
    const info = gl.getExtension("WEBGL_debug_renderer_info")
    const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER))
    gl.getExtension("WEBGL_lose_context")?.loseContext()
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
  } catch {
    return false
  }
}

export function give3dUp() {
  if (usable === false) return
  usable = false
  listeners.forEach((l) => l())
}

let lost = false
/** A lost context gets one fresh canvas per visit. Says whether to try; the second loss is final. */
export function retry3d() {
  if (!lost) return (lost = true)
  give3dUp()
  return false
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function use3d() {
  return useSyncExternalStore(
    subscribe,
    () => (usable ??= probe()),
    () => null,
  )
}
