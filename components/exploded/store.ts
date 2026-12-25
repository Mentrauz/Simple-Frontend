/** Mutable values the page writes and the render loop reads, so scrolling never re-renders React. */
export type Store = {
  t: number
  px: number
  py: number
  sweep: number
  inspect: boolean
  motion: boolean
  /** One per part, in the order of PARTS. */
  lifts: boolean[]
  /** The two buttons have traded colours. */
  swap: boolean
  /** Where the visitor has put each of the two model switches; null while it mirrors the real one. */
  flips: (boolean | null)[]
  /** Set when a button is activated; taken by whatever draws the press. */
  kicks: boolean[]
  /** Called once the presented plate is back in the stack. */
  home: () => void
  visible: boolean
  invalidate: () => void
}

export const createStore = (): Store => ({
  t: 0,
  px: 0,
  py: 0,
  sweep: 0,
  inspect: false,
  motion: true,
  lifts: [false, false, false, false, false, false, false],
  swap: false,
  flips: [null, null],
  kicks: [false, false],
  home: () => {},
  visible: true,
  invalidate: () => {},
})
