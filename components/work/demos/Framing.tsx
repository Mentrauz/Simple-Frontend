import ui from "../ui.module.css"
import styles from "./loudness.module.css"

export const LAYOUTS = [
  ["crop", "Centre crop"],
  ["blur", "Full frame, blurred fill"],
  ["gameplay", "Gameplay with facecam"],
] as const
export type Layout = (typeof LAYOUTS)[number][0]

/** A drawn stand-in for a game stream, 320 x 180. The marker moves with the moment. */
function Scene({ at }: { at: number }) {
  return (
    <>
      <rect width="320" height="180" fill="#39424a" />
      <path d="M0 128 60 92 108 118 170 70 236 116 280 96 320 112V180H0Z" fill="#6d777f" />
      <rect y="142" width="320" height="38" fill="#252c32" />
      <circle cx={110 + (at % 100)} cy="112" r="13" fill="#c4bcaa" />
      <path d="M160 82v16M160 108v16M139 103h16M165 103h16" stroke="#f4f5f6" strokeWidth="3" />
      <rect x="6" y="6" width="84" height="58" rx="4" fill="#1e3fae" />
      <circle cx="48" cy="28" r="11" fill="#e6e3dc" />
      <path d="M26 64c2-20 42-20 44 0Z" fill="#e6e3dc" />
      <rect x="232" y="152" width="76" height="8" rx="4" fill="#f4f5f6" />
    </>
  )
}

// The centre 9:16 slice of the 320 x 180 frame.
const SLICE = "109.4 0 101.2 180"

export default function Framing({ layout, at }: { layout: Layout; at: number }) {
  return (
    <div className={styles.framing}>
      <figure>
        <svg viewBox="0 0 320 180" role="img" aria-label="Sample wide frame: a game scene with a facecam in the corner">
          <Scene at={at} />
          {layout !== "blur" && <path className={styles.window} d="M109.4 1h101.2v178H109.4Z" />}
        </svg>
        <figcaption className={ui.muted}>Source, 16:9</figcaption>
      </figure>
      <figure className={styles.tall}>
        <svg viewBox="0 0 101.25 180" role="img" aria-label={`Vertical clip using ${LAYOUTS.find(([v]) => v === layout)![1].toLowerCase()}`}>
          <svg width="101.25" height="180" viewBox={SLICE} className={layout === "blur" ? styles.blurred : undefined}>
            <Scene at={at} />
          </svg>
          {layout === "blur" && (
            <svg y="61.5" width="101.25" height="57" viewBox="0 0 320 180">
              <Scene at={at} />
            </svg>
          )}
          {layout === "gameplay" && (
            <svg x="4" y="4" width="36" height="24.9" viewBox="6 6 84 58">
              <Scene at={at} />
            </svg>
          )}
        </svg>
        <figcaption className={ui.muted}>Clip, 9:16</figcaption>
      </figure>
    </div>
  )
}
