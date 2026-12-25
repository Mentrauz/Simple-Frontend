// A small version of the Optimise-Windows search that also reports why something matched.

export type Entry = { title: string; text: string }
export type Reason = { typed: string; found: string; where: "title" | "text"; how: string }

const SYNONYMS: Record<string, string[]> = {
  speed: ["performance", "fast"],
  slow: ["performance", "speed"],
  lag: ["performance", "gaming"],
  fps: ["gaming", "game"],
  battery: ["power"],
  boot: ["startup"],
  antivirus: ["security", "defender"],
}
const STOPWORDS = new Set(["how", "to", "the", "a", "an", "my", "i", "of", "for", "in", "on", "and", "is", "do", "pc", "it"])

const words = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean).map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w))

function editDistance(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 2) return 3
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}

/** Best way one query word matches any word of a field, from 0 to 1. */
function match(q: string, ws: string[]) {
  let best = { quality: 0, found: "", how: "" }
  for (const w of ws) {
    const typos = q.length >= 4 ? editDistance(q, w) : 3
    const [quality, how] =
      w === q ? [1, "exact word"]
      : w.startsWith(q) ? [0.8, "starts with it"]
      : q.length >= 3 && w.includes(q) ? [0.5, "contains it"]
      : typos <= (q.length >= 8 ? 2 : 1) ? [0.4, typos === 1 ? "one letter out" : "two letters out"]
      : [0, ""]
    if (quality > best.quality) best = { quality, found: w, how }
  }
  return best
}

export function search<T extends Entry>(query: string, entries: T[]) {
  const all = words(query)
  const meaningful = all.filter((w) => !STOPWORDS.has(w))
  const typed = meaningful.length ? meaningful : all
  const scored = entries.map((entry) => {
    let score = 0
    const reasons: Reason[] = []
    for (const q of typed) {
      let best = { score: 0, reason: null as Reason | null }
      for (const [where, weight] of [["title", 6], ["text", 2]] as const) {
        const ws = words(entry[where])
        for (const [term, factor] of [[q, 1], ...(SYNONYMS[q] ?? []).map((s) => [s, 0.7] as const)] as const) {
          const m = match(term, ws)
          const value = m.quality * weight * factor
          if (value > best.score) best = { score: value, reason: { typed: q, found: m.found, where, how: term === q ? m.how : `synonym “${term}”` } }
        }
      }
      score += best.score
      if (best.reason) reasons.push(best.reason)
    }
    return { entry, score, reasons }
  })
  // Drop stray hits when something matches far better.
  const top = Math.max(0, ...scored.map((r) => r.score))
  return scored.filter((r) => r.score > 0 && r.score >= top * 0.3).sort((a, b) => b.reasons.length - a.reasons.length || b.score - a.score)
}

/** Whether a word as written on screen is one the search matched. */
export const isHit = (word: string, reasons: Reason[], where: Reason["where"]) => reasons.some((r) => r.where === where && words(word).includes(r.found))
