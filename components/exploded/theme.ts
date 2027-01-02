// One set of token names. Light and dark only change the values.
// The CSS variables and the 3D materials both come from this file.

const light = {
  bg: "#f1f1ec",
  // The wall behind the page: unlit, and where the window light falls.
  wall: "#dcdfdc",
  lit: "#f8f5ec",
  surface: "#ffffff",
  ink: "#14181b",
  muted: "#454e55",
  accent: "#1e3fae",
  onAccent: "#f4f5f6",
  accentText: "#1e3fae",
  line: "#d5dadd",
  paper: "#f3f1eb",
  paperText: "#14181b",
  paperMuted: "#4a5258",
  enamel: "#e6e8e4",
  stone: "#8f969a",
  sand: "#c4bcaa",
  slate: "#252c32",
  ceramic: "#e6e3dc",
  alu: "#c9ced2",
  etch: "#6d777f",
  engrave: "rgba(22,30,38,0.66)",
}

export type Tokens = Record<keyof typeof light, string>
export type ThemeName = "light" | "dark"

const dark: Tokens = {
  bg: "#111417",
  wall: "#101418",
  lit: "#232c34",
  surface: "#1b1f23",
  ink: "#e9ecee",
  muted: "#a7b0b6",
  accent: "#3459d4",
  onAccent: "#f4f5f6",
  accentText: "#8fa8ff",
  line: "#2b3035",
  paper: "#39424a",
  paperText: "#e9ecee",
  paperMuted: "#a7b0b6",
  enamel: "#232a31",
  stone: "#6d777f",
  sand: "#8a8270",
  slate: "#c9ced2",
  ceramic: "#56616a",
  alu: "#b4bbc2",
  etch: "#b6c0c7",
  engrave: "rgba(232,240,248,0.72)",
}

export const THEMES: Record<ThemeName, Tokens> = { light, dark }

const vars = (t: Tokens) =>
  Object.entries(t)
    .map(([k, v]) => `--x-${k}:${v}`)
    .join(";")

export const themeCss = `:root{${vars(light)}}@media (prefers-color-scheme:dark){:root{${vars(dark)}}}
html{background:var(--x-bg);color-scheme:light dark}body{color:var(--x-ink)}`
