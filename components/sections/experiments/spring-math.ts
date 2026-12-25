export type SpringSettings = { stiffness: number; damping: number; mass: number }

/**
 * A damped spring solved exactly. It starts `x0` away from rest moving at `v0`;
 * returns the distance from rest after `t` seconds.
 */
export function spring({ stiffness, damping, mass }: SpringSettings, x0: number, v0: number) {
  const w = Math.sqrt(stiffness / mass)
  const zeta = damping / (2 * Math.sqrt(stiffness * mass))
  if (zeta < 0.9999) {
    const wd = w * Math.sqrt(1 - zeta * zeta)
    const b = (v0 + zeta * w * x0) / wd
    return (t: number) => Math.exp(-zeta * w * t) * (x0 * Math.cos(wd * t) + b * Math.sin(wd * t))
  }
  if (zeta < 1.0001) return (t: number) => Math.exp(-w * t) * (x0 + (v0 + w * x0) * t)
  const root = w * Math.sqrt(zeta * zeta - 1)
  const r1 = -zeta * w + root
  const r2 = -zeta * w - root
  const a = (v0 - r2 * x0) / (r1 - r2)
  return (t: number) => a * Math.exp(r1 * t) + (x0 - a) * Math.exp(r2 * t)
}

/** Seconds until the spring stays within half a percent of rest, capped. */
export function settleTime(s: SpringSettings, cap = 6) {
  const x = spring(s, 1, 0)
  let last = 0
  for (let t = 0; t <= cap; t += 0.02) if (Math.abs(x(t)) > 0.005) last = t
  return Math.min(cap, last + 0.05)
}
