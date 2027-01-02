import * as THREE from "three"
import { BLOCKS, CARDS, COL, COPY, CURVE, PAGE, PARTS, SCREWS, UNIT, colX, ease, toX, toY, type Rect } from "./layout"
import { lines, outline, plateShape, shapeOf, slab } from "./geometry"
import { etchTexture, labelTexture, metalTextures, paperTexture, plateTextures, toothTexture } from "./textures"
import { drawer, focus, layerReveal, locator, mix, separation, slideDistance, smooth } from "./view"
import { THEMES, type Tokens } from "./theme"

type Kind = "solid" | "clear" | "edge"
type U = { value: number }

/** Plate thickness and assembled centre depth, back to front. */
const PLATE = [
  { z: -0.068, d: 0.136 },
  { z: 0.027, d: 0.045 },
  { z: 0.071, d: 0.035 },
  { z: 0.09, d: 0 }, // components: parts only, origin at their base
  { z: 0.197, d: 0.036 },
]
const GLASS_FRONT = PLATE[4].z + PLATE[4].d / 2
const GAP = 0.86
const FULL: Rect = { x: 0, y: 0, w: PAGE.w, h: PAGE.h, r: 36 }

export type Label = { plate: number; anchor: THREE.Object3D; lines?: THREE.Object3D; text: string; hero: boolean; balloon?: boolean }

export type Frame = {
  t: number
  intro?: boolean
  camera: THREE.PerspectiveCamera
  viewH: number
  narrow: boolean
  tiltX: number
  tiltY: number
  lifts: number[]
  knob: number
  motionKnob: number
  /** 0 to 1: how far the two buttons have traded colours. */
  swap?: number
  /** 0 to 1 per button: how far it is pushed in. */
  press?: number[]
}

export function buildModel(tk: Tokens, family: string) {
  const dark = tk === THEMES.dark
  const sweep: U = { value: 0 }
  const bg = { value: new THREE.Color(tk.bg) }
  const disposables: { dispose(): void }[] = []
  const own = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x)

  // Every material fades toward the backdrop when its plate recedes, and turns into
  // background (solid) or nothing (clear) where the Inspect sweep has passed.
  function patch<M extends THREE.Material>(m: M, recede: U, kind: Kind): M {
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uRecede = recede
      shader.uniforms.uSweep = sweep
      shader.uniforms.uBg = bg
      const test = {
        solid: "if (gl_FragCoord.x < uSweep) gl_FragColor = vec4(linearToOutputTexel(vec4(uBg,1.0)).rgb, 1.0);",
        clear: "if (gl_FragCoord.x < uSweep) discard;",
        edge: "if (gl_FragCoord.x >= uSweep) discard;",
      }[kind]
      shader.fragmentShader = shader.fragmentShader
        .replace("void main() {", "uniform float uRecede; uniform float uSweep; uniform vec3 uBg;\nvoid main() {")
        .replace(
          "#include <dithering_fragment>",
          `#include <dithering_fragment>
          gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(uBg,1.0)).rgb, uRecede);
          ${test}`,
        )
      // Line shaders have no dithering chunk.
      if (!shader.fragmentShader.includes("uRecede)"))
        shader.fragmentShader = shader.fragmentShader.replace(
          /}\s*$/,
          `gl_FragColor.rgb = mix(gl_FragColor.rgb, linearToOutputTexel(vec4(uBg,1.0)).rgb, uRecede); ${test} }`,
        )
    }
    m.customProgramCacheKey = () => kind
    return own(m)
  }

  const root = new THREE.Group()
  const plates = PLATE.map(() => new THREE.Group())
  plates.forEach((p) => root.add(p))
  const recede = PLATE.map(() => ({ value: 0 }))
  const labels: Label[] = []

  const mesh = (g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], parent: THREE.Object3D, z = 0, shadow = true) => {
    const o = new THREE.Mesh(own(g), m)
    o.position.z = z
    o.castShadow = shadow
    o.receiveShadow = true
    parent.add(o)
    return o
  }
  const std = (i: number, p: THREE.MeshStandardMaterialParameters, kind: Kind = "solid") =>
    patch(new THREE.MeshStandardMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...p }), recede[i], kind)
  const phys = (i: number, p: THREE.MeshPhysicalMaterialParameters, kind: Kind = "solid") =>
    patch(new THREE.MeshPhysicalMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...p }), recede[i], kind)

  const edgeMats = PLATE.map((_, i) => patch(new THREE.LineBasicMaterial({ color: tk.ink }), recede[i], "edge"))
  const accentEdge = PLATE.map((_, i) => patch(new THREE.LineBasicMaterial({ color: tk.accentText }), recede[i], "edge"))
  const edges = (i: number, pts: number[], parent: THREE.Object3D = plates[i]) => {
    parent.add(lines(pts, edgeMats[i]))
  }

  const anchor = (plate: number, x: number, y: number, z: number, text: string, hero: boolean, drawn: THREE.Object3D, parent: THREE.Object3D) => {
    const a = new THREE.Object3D()
    a.position.set(x, y, z)
    parent.add(a)
    labels.push({ plate, anchor: a, lines: drawn, text, hero })
  }
  /** Dimension line between two points in page pixels, pushed `off` pixels sideways. */
  const dim = (plate: number, a: [number, number], b: [number, number], off: number, text: string, z: number, hero = false, parent: THREE.Object3D = plates[plate]) => {
    const horizontal = a[1] === b[1]
    const o = horizontal ? [0, off] : [off, 0]
    const p = [toX(a[0] + o[0]), toY(a[1] + o[1])]
    const q = [toX(b[0] + o[0]), toY(b[1] + o[1])]
    const tick = 0.028
    const t = horizontal ? [0, tick] : [tick, 0]
    const pts = [p[0], p[1], z, q[0], q[1], z]
    for (const e of [p, q]) pts.push(e[0] - t[0], e[1] - t[1], z, e[0] + t[0], e[1] + t[1], z)
    for (const [from, e] of [
      [a, p],
      [b, q],
    ] as const)
      pts.push(toX(from[0]), toY(from[1]), z, e[0], e[1], z)
    const drawn = lines(pts, accentEdge[plate])
    parent.add(drawn)
    anchor(plate, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, z, text, hero, drawn, parent)
  }

  const metal = (i: number, tx: ReturnType<typeof metalTextures>) =>
    phys(i, {
      map: tx.map,
      roughnessMap: tx.rough,
      roughness: 1,
      metalness: 0.92,
      bumpMap: tx.bump,
      bumpScale: 2.5,
      anisotropy: 0.75,
      emissive: new THREE.Color("#c9d8e6"),
      emissiveMap: tx.glow,
      emissiveIntensity: dark ? 0.3 : 0,
    })

  // 1. Structure: brushed, anodised aluminium.
  {
    const tx = metalTextures(tk, family, dark)
    Object.values(tx).forEach(own)
    const face = metal(0, tx)
    const side = phys(0, { color: tk.alu, roughness: 0.22, metalness: 1 })
    mesh(slab(plateShape(FULL), PLATE[0].d, 0.014), [face, side], plates[0])
    const z = PLATE[0].d / 2 + 0.001
    edges(0, outline(FULL, -z, z))
    for (const k of ["nav", "headline", "paragraph", "primary", "secondary", "curve", "switch", "motion"] as const)
      edges(0, outline(BLOCKS[k], z, z))
    for (const c of CARDS) edges(0, [...outline(c.box, z, z), ...outline(c.thumb, z, z)])
    const grid: number[] = []
    for (let i = 0; i < PAGE.cols; i++)
      for (const x of [colX(i), colX(i) + COL]) grid.push(toX(x), toY(12), z, toX(x), toY(PAGE.h - 12), z)
    edges(0, grid)
    dim(0, [colX(3), 800], [colX(3) + COL, 800], 44, `column ${Math.round(COL)}`, z)
    dim(0, [colX(7) + COL, 800], [colX(8), 800], 44, `gutter ${PAGE.gutter}`, z)
    dim(0, [0, 0], [0, 800], -52, "800", z)
  }

  // One finish per palette token, and the small mark that stands for each project.
  const enamels = (i: number) => {
    const enamel = (color: string, rough = 0.36) =>
      phys(i, { color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.16, metalness: 0 })
    return { enamel, accent: enamel(tk.accent, 0.24), stone: enamel(tk.stone), sand: enamel(tk.sand), slate: enamel(tk.slate, 0.3), white: enamel(tk.ceramic, 0.3) }
  }
  type Inlay = (r: Rect, m: THREE.Material, raise?: number) => void
  const picture = (i: number, mats: ReturnType<typeof enamels>, inlay: Inlay) => {
    const t = CARDS[i].thumb
    inlay(t, [mats.accent, mats.slate, mats.sand][i])
    const cx = t.x + t.w / 2
    const cy = t.y + t.h / 2
    const dot = (x: number, y: number, r: number, m: THREE.Material) => inlay({ x: x - r, y: y - r, w: r * 2, h: r * 2, r }, m, 0.016)
    const bar = (x: number, y: number, w: number, m: THREE.Material) => inlay({ x, y, w, h: 14, r: 7 }, m, 0.01)
    // A hub, a column of rows, a set of sliders. Dots stand proud of bars, so no faces coincide.
    if (i === 0) {
      dot(cx, cy, 24, mats.white)
      dot(cx - 96, cy - 26, 12, mats.white)
      dot(cx + 92, cy - 32, 12, mats.white)
      dot(cx + 62, cy + 34, 12, mats.white)
    } else if (i === 1) {
      for (const [n, w] of [220, 168, 196].entries()) bar(cx - 110, t.y + 30 + n * 30, w, n === 0 ? mats.sand : mats.stone)
    } else {
      for (const [n, k] of [0.68, 0.32, 0.52].entries()) {
        bar(cx - 120, t.y + 30 + n * 30, 240, mats.white)
        dot(cx - 120 + 240 * k, t.y + 37 + n * 30, 13, mats.slate)
      }
    }
  }

  // 2. Colour: satin enamel with the palette inlaid where the page uses it.
  {
    const mats = enamels(1)
    mesh(slab(plateShape(FULL), PLATE[1].d, 0.009), mats.enamel(tk.enamel), plates[1])
    const face = PLATE[1].d / 2
    const inlay: Inlay = (r, m, raise = 0.007) => mesh(slab(shapeOf(r), 0.014, 0.004), m, plates[1], face + raise - 0.007)
    const H = BLOCKS.headline
    const P = BLOCKS.paragraph
    inlay({ x: 64, y: 45, w: 164, h: 26, r: 6 }, mats.slate)
    inlay({ x: H.x, y: H.y + 14, w: 706, h: 68, r: 8 }, mats.slate)
    inlay({ x: H.x, y: H.y + 104, w: 772, h: 68, r: 8 }, mats.slate)
    inlay({ x: P.x, y: P.y + 4, w: 450, h: 18, r: 6 }, mats.stone)
    inlay({ x: P.x, y: P.y + 36, w: 486, h: 18, r: 6 }, mats.stone)
    inlay(BLOCKS.primary, mats.accent)
    inlay(BLOCKS.secondary, mats.sand)
    inlay(BLOCKS.switch, mats.stone)
    inlay(BLOCKS.motion, mats.accent)
    CARDS.forEach((c, i) => {
      picture(i, mats, inlay)
      inlay({ x: c.box.x + 16, y: c.box.y + 160, w: 190, h: 20, r: 6 }, mats.stone)
    })
    const z = face + 0.012
    edges(1, outline(FULL, -face, face))
    for (const k of ["primary", "secondary", "switch", "motion"] as const) edges(1, outline(BLOCKS[k], z, z))
    for (const c of CARDS) edges(1, outline(c.thumb, z, z))
    edges(1, [...outline({ x: H.x, y: H.y + 14, w: 706, h: 68, r: 8 }, z, z), ...outline({ x: H.x, y: H.y + 104, w: 772, h: 68, r: 8 }, z, z)])
    const t0 = CARDS[0].thumb
    dim(1, [t0.x, t0.y + t0.h], [t0.x + t0.w, t0.y + t0.h], 96, `inlay ${Math.round(t0.w)} × ${t0.h}`, z)
  }

  // 3. Type: heavy matte paper, the card pictures die-cut so the enamel shows through.
  {
    const map = own(paperTexture(tk, family))
    const tooth = own(toothTexture())
    const face = std(2, { map, roughness: 0.94, bumpMap: tooth, bumpScale: 0.35, envMapIntensity: 0.55 })
    const side = std(2, { color: tk.paper, roughness: 1, envMapIntensity: 0.55 })
    const windows = CARDS.map((c) => c.thumb)
    mesh(slab(plateShape(FULL, windows), PLATE[2].d, 0.004), [face, side], plates[2])
    const z = PLATE[2].d / 2 + 0.001
    edges(2, outline(FULL, -z, z))
    for (const k of ["nav", "headline", "paragraph"] as const) edges(2, outline(BLOCKS[k], z, z))
    for (const c of CARDS) edges(2, outline(c.thumb, -z, z))
    const H = BLOCKS.headline
    dim(2, [H.x, H.y], [H.x + H.w, H.y], -18, `headline ${Math.round(H.w)} × ${H.h}`, z)
    const P = BLOCKS.paragraph
    dim(2, [P.x, P.y + P.h], [P.x + P.w, P.y + P.h], 34, `measure ${Math.round(P.w)}`, z)
  }

  // 4. Components: matte ceramic parts floating in register. When presented they leave the
  // page positions and compose themselves: larger, thicker and at different depths.
  type Part = { group: THREE.Group; home: THREE.Vector3; show: THREE.Vector3; scale: number }
  const parts: Part[] = []
  /** The front face of each part, for laying a control over it. */
  const faces: { body: THREE.Object3D; rect: Rect; z: number }[] = []
  /** A part that pivots about its own centre; `body` keeps page coordinates. */
  const part = (i: number, z: number) => {
    const { rect: r, show, scale } = PARTS[i]
    const group = new THREE.Group()
    const home = new THREE.Vector3(toX(r.x + r.w / 2), toY(r.y + r.h / 2), 0)
    const body = new THREE.Group()
    body.position.copy(home).negate()
    group.position.copy(home)
    group.add(body)
    plates[3].add(group)
    parts.push({ group, home, show: new THREE.Vector3(...show), scale })
    faces.push({ body, rect: r, z })
    return body
  }
  let knob!: THREE.Mesh
  let motionKnob!: THREE.Mesh
  let track!: THREE.MeshPhysicalMaterial
  let motionTrack!: THREE.MeshPhysicalMaterial
  let primaryGlaze!: THREE.MeshPhysicalMaterial
  let secondaryGlaze!: THREE.MeshPhysicalMaterial
  const swapped: U = { value: 0 }
  {
    const ceramic = (color: string, p: THREE.MeshPhysicalMaterialParameters = {}) =>
      phys(3, { color, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.45, ...p })
    const piece = (r: Rect, d: number, m: THREE.Material, parent: THREE.Object3D, holes: Rect[] = []) =>
      mesh(slab(shapeOf(r, holes), d, holes.length ? 0.008 : Math.min(0.018, d * 0.36)), m, parent, d / 2)
    // `glaze` must be the same finish as the piece underneath.
    const label = (text: string, r: Rect, z: number, color: string, glaze: [string, THREE.MeshPhysicalMaterialParameters?], size: number, align: "center" | "left", parent: THREE.Object3D) => {
      const map = own(labelTexture(text, r.w, r.h, color, glaze[0], family, size, align))
      const m = ceramic("#ffffff", { ...glaze[1], map, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
      const o = mesh(new THREE.PlaneGeometry(r.w / UNIT, r.h / UNIT), m, parent, z, false)
      o.position.x = toX(r.x + r.w / 2)
      o.position.y = toY(r.y + r.h / 2)
      return m
    }
    /** Lets a button's lettering cross over to the other glaze along with the piece. */
    const tradable = (m: THREE.MeshPhysicalMaterial, text: string, r: Rect, color: string, glaze: string) => {
      const other = own(labelTexture(text, r.w, r.h, color, glaze, family, 21, "center"))
      const patched = m.onBeforeCompile.bind(m)
      m.onBeforeCompile = (shader, renderer) => {
        patched(shader, renderer)
        shader.uniforms.uOther = { value: other }
        shader.uniforms.uSwap = swapped
        shader.fragmentShader =
          "uniform sampler2D uOther; uniform float uSwap;\n" +
          shader.fragmentShader.replace("#include <map_fragment>", "diffuseColor *= mix(texture2D(map, vMapUv), texture2D(uOther, vMapUv), uSwap);")
      }
      m.customProgramCacheKey = () => "tradable"
    }
    const inset = (r: Rect, n: number): Rect => ({ x: r.x + n, y: r.y + n, w: r.w - n * 2, h: r.h - n * 2, r: 0 })
    const glazed = { roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 }
    const { primary, secondary } = BLOCKS

    const a = part(0, 0.079)
    primaryGlaze = ceramic(tk.accent, glazed)
    piece(primary, 0.078, primaryGlaze, a)
    const face = inset(primary, 9)
    tradable(label(COPY.primary, face, 0.0785, tk.onAccent, [tk.accent, glazed], 21, "center", a), COPY.primary, face, tk.paperText, tk.ceramic)
    edges(3, outline(primary, 0, 0.08), a)
    dim(3, [primary.x, primary.y], [primary.x + primary.w, primary.y], -16, `button ${Math.round(primary.w)} × ${primary.h}`, 0.08, false, a)

    const b = part(1, 0.065)
    secondaryGlaze = ceramic(tk.ceramic)
    piece(secondary, 0.064, secondaryGlaze, b)
    const back = inset(secondary, 9)
    tradable(label(COPY.secondary, back, 0.0645, tk.paperText, [tk.ceramic], 21, "center", b), COPY.secondary, back, tk.onAccent, tk.accent)
    edges(3, outline(secondary, 0, 0.066), b)

    const toggle = (i: number) => {
      const sw = PARTS[i].rect
      const g = part(i, 0.038)
      const m = ceramic(tk.stone)
      piece(sw, 0.036, m, g)
      const k = shapeOf({ x: sw.x + 3, y: sw.y + 3, w: 22, h: 22, r: 11 })
      const o = mesh(slab(k, 0.044, 0.014), ceramic(tk.onAccent, { roughness: 0.3 }), g, 0.052)
      edges(3, outline(sw, 0, 0.038), g)
      edges(3, outline({ x: sw.x + 3, y: sw.y + 3, w: 22, h: 22, r: 11 }, 0.074, 0.074), o)
      return { g, m, o }
    }
    const one = toggle(2)
    const two = toggle(3)
    ;[knob, track, motionKnob, motionTrack] = [one.o, one.m, two.o, two.m]
    const sw = BLOCKS.switch
    dim(3, [sw.x, sw.y + sw.h], [sw.x + sw.w, sw.y + sw.h], 8, `switch ${sw.w} × ${sw.h}`, 0.04, false, one.g)

    const mats = enamels(3)
    CARDS.forEach((c, i) => {
      const card = part(4 + i, 0.058)
      piece(c.box, 0.056, ceramic(tk.ceramic), card, [c.thumb])
      picture(i, mats, (r, m, raise = 0.007) => mesh(slab(shapeOf(r), 0.022, 0.004), m, card, 0.011 + raise - 0.007))
      label(c.name, { x: c.box.x + 16, y: c.box.y + 148, w: c.box.w - 32, h: 48, r: 0 }, 0.0565, tk.paperText, [tk.ceramic], 24, "left", card)
      edges(3, [...outline(c.box, 0, 0.058), ...outline(c.thumb, 0, 0.058)], card)
      if (i === 2) dim(3, [c.box.x, c.box.y + c.box.h], [c.box.x + c.box.w, c.box.y + c.box.h], 26, `card ${Math.round(c.box.w)} × ${c.box.h}`, 0.058, false, card)
    })
  }
  // 5. Motion: smoked glass, an etched easing curve, a steel bead. In place, the curve sits in
  // the page's empty corner. Presented, it grows across the sheet and shows where the bead
  // is after equal steps of time.
  const bead = new THREE.Mesh()
  const twin = new THREE.Mesh()
  const smallEtch: THREE.Material[] = []
  const bigEtch: THREE.Material[] = []
  const bigGroup = new THREE.Group()
  const curve = (() => {
    const v = CURVE.map(([x, y]) => new THREE.Vector3(toX(x), toY(y), 0))
    return new THREE.CubicBezierCurve3(v[0], v[1], v[2], v[3])
  })()
  // Transmission samples white outside the model on a transparent canvas.
  // Blend the tint directly over the page and deepen it as the graph opens.
  const glass = phys(4, {
    color: dark ? "#273340" : "#f2f6fa",
    transparent: true,
    opacity: 0.08,
    roughness: 0.22,
    envMapIntensity: 0.4,
    depthWrite: false,
  }, "clear")
  const BIG = { x0: 230, x1: 1090, y0: 560, y1: 150, track: 690 }
  const bigX = (time: number) => toX(mix(BIG.x0, BIG.x1, time))
  const bigY = (progress: number) => toY(mix(BIG.y0, BIG.y1, progress))
  {
    const g = plates[4]
    const side = phys(4, { color: tk.alu, transparent: true, opacity: 0.6, roughness: 0.12, metalness: 0.35, depthWrite: false }, "clear")
    mesh(slab(plateShape(FULL), PLATE[4].d, 0.012), [glass, side], g, 0, false).renderOrder = -1
    const front = PLATE[4].d / 2 + 0.0015
    const frost = (list: THREE.Material[], opacity: number, color = tk.etch) => {
      const m = patch(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false }), recede[4], "clear")
      m.userData.opacity = opacity
      list.push(m)
      return m
    }
    const stroke = (parent: THREE.Object3D, path: THREE.Curve<THREE.Vector3>, radius: number, m: THREE.Material, segments = 1) => {
      const o = mesh(new THREE.TubeGeometry(path, segments, radius, 6), m, parent, front, false)
      o.scale.z = 0.3
    }
    const segment = (parent: THREE.Object3D, ax: number, ay: number, bx: number, by: number, radius: number, m: THREE.Material) =>
      stroke(parent, new THREE.LineCurve3(new THREE.Vector3(ax, ay, 0), new THREE.Vector3(bx, by, 0)), radius, m)
    const ring = (parent: THREE.Object3D, x: number, y: number, r: number, m: THREE.Material) => {
      const o = mesh(new THREE.TorusGeometry(r, r * 0.18, 8, 40), m, parent, front, false)
      o.position.x = x
      o.position.y = y
      o.scale.z = 0.3
    }
    const disc = (parent: THREE.Object3D, x: number, y: number, r: number, m: THREE.Material) => {
      const o = mesh(new THREE.CircleGeometry(r, 28), m, parent, front, false)
      o.position.x = x
      o.position.y = y
    }

    {
      const small = new THREE.Group()
      g.add(small)
      const etch = frost(smallEtch, 0.9)
      const faint = frost(smallEtch, 0.55)
      const [p0, p1, p2, p3] = [curve.v0, curve.v1, curve.v2, curve.v3]
      stroke(small, curve, 0.0085, etch, 80)
      segment(small, p0.x, p0.y, p1.x, p1.y, 0.0028, faint)
      segment(small, p3.x, p3.y, p2.x, p2.y, 0.0028, faint)
      for (const p of [p0, p1, p2, p3]) ring(small, p.x, p.y, 0.026, etch)
      const c = BLOCKS.curve
      segment(small, toX(c.x), toY(c.y + c.h), toX(c.x), toY(c.y), 0.0028, faint)
      segment(small, toX(c.x), toY(c.y + c.h), toX(c.x + c.w), toY(c.y + c.h), 0.0028, faint)
    }

    g.add(bigGroup)
    const etch = frost(bigEtch, 0.95)
    const faint = frost(bigEtch, 0.32)
    const trace = frost(bigEtch, 1, tk.accentText)
    class Eased extends THREE.Curve<THREE.Vector3> {
      getPoint(u: number, out = new THREE.Vector3()) {
        return out.set(bigX(u), bigY(ease(u)), 0)
      }
    }
    stroke(bigGroup, new Eased(), 0.017, trace, 120)
    segment(bigGroup, bigX(0), bigY(0), bigX(1), bigY(0), 0.004, etch)
    segment(bigGroup, bigX(0), bigY(0), bigX(0), bigY(1), 0.004, etch)
    const trackY = toY(BIG.track)
    segment(bigGroup, bigX(0), trackY, bigX(1), trackY, 0.004, etch)
    const STEPS = 8
    for (let i = 0; i <= STEPS; i++) {
      const time = i / STEPS
      const x = bigX(time)
      const y = bigY(ease(time))
      // Equal steps along time; where each one lands on the curve, on the axis and on the track.
      segment(bigGroup, x, bigY(0), x, y, 0.0022, faint)
      segment(bigGroup, bigX(0), y, x, y, 0.0022, faint)
      segment(bigGroup, x, bigY(0), x, bigY(0) - 0.05, 0.004, etch)
      segment(bigGroup, bigX(0), y, bigX(0) - 0.05, y, 0.004, etch)
      ring(bigGroup, x, y, 0.036, trace)
      disc(bigGroup, bigX(ease(time)), trackY, 0.03, faint)
    }
    const word = (text: string, x: number, y: number, turn = 0) => {
      const map = own(etchTexture(text, 220, 48, tk.ink, family))
      const m = patch(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), recede[4], "clear")
      m.userData.opacity = 1
      bigEtch.push(m)
      const o = mesh(new THREE.PlaneGeometry(220 / UNIT, 48 / UNIT), m, bigGroup, front, false)
      o.position.set(toX(x), toY(y), front)
      o.rotation.z = turn
    }
    word("time", (BIG.x0 + BIG.x1) / 2, BIG.y0 + 48)
    word("progress", BIG.x0 - 62, (BIG.y0 + BIG.y1) / 2, Math.PI / 2)
    word("position", (BIG.x0 + BIG.x1) / 2, BIG.track + 44)

    bead.geometry = own(new THREE.SphereGeometry(0.056, 48, 32))
    bead.material = phys(4, { color: "#d7dbde", metalness: 1, roughness: 0.14 })
    bead.castShadow = true
    twin.geometry = bead.geometry
    twin.material = bead.material
    g.add(bead, twin)
    const z = PLATE[4].d / 2
    const c = BLOCKS.curve
    edges(4, [...outline(FULL, -z, z), ...outline(c, front, front)])
    const pts = curve.getPoints(60).flatMap((p, i, a) => (i ? [a[i - 1].x, a[i - 1].y, front, p.x, p.y, front] : []))
    edges(4, pts)
    dim(4, [0, 800], [1280, 800], 52, "1280", front, true)
    dim(4, [0, 0], [0, 800], -52, "800", front, true)
    dim(4, [BIG.x0, BIG.y1], [BIG.x1, BIG.y1], -34, "8 equal time steps", front)
  }

  // The back of the structure plate: a maker's plate, seen when the slab is turned over.
  {
    const tx = plateTextures(tk, family, dark)
    Object.values(tx).forEach(own)
    const geo = new THREE.ShapeGeometry(plateShape({ ...FULL, x: 8, y: 8, w: PAGE.w - 16, h: PAGE.h - 16 }), 10)
    const pos = geo.getAttribute("position")
    const uv = geo.getAttribute("uv")
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 3.2 + 0.5, pos.getY(i) / 2 + 0.5)
    const o = mesh(geo, metal(0, tx), plates[0], -PLATE[0].d / 2 - 0.0008, false)
    o.rotation.y = Math.PI
    const z = -PLATE[0].d / 2 - 0.002
    const rules: [number, number, number, number][] = [[56, 56, 1168, 688], [270, 222, 740, 118], [170, 466, 940, 68], [250, 592, 780, 46]]
    // Mirrored in x because this face is read from behind.
    edges(0, rules.flatMap(([x, y, w, h]) => outline({ x: PAGE.w - x - w, y, w, h, r: 10 }, z, z)))
  }

  // Screws that hold the stack, and the drawing's assembly lines.
  const screws: THREE.Group[] = []
  const steel = patch(new THREE.MeshPhysicalMaterial({ color: "#c3c8cc", metalness: 1, roughness: 0.26 }), { value: 0 }, "solid")
  const socket = patch(new THREE.MeshStandardMaterial({ color: "#2a3036", metalness: 0.8, roughness: 0.5 }), { value: 0 }, "solid")
  const screwEdge = patch(new THREE.LineBasicMaterial({ color: tk.ink }), { value: 0 }, "edge")
  {
    const profile = [
      [0, 0],
      [0.034, 0],
      [0.037, 0.005],
      [0.034, 0.015],
      [0.027, 0.021],
      [0, 0.021],
    ].map(([x, y]) => new THREE.Vector2(x, y))
    const head = own(new THREE.LatheGeometry(profile, 40))
    head.rotateX(Math.PI / 2)
    const hex = own(new THREE.CircleGeometry(0.016, 6))
    const shaft = own(new THREE.CylinderGeometry(0.013, 0.013, 0.28, 20))
    shaft.rotateX(Math.PI / 2)
    const ring: number[] = []
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      const b = ((i + 1) / 24) * Math.PI * 2
      ring.push(Math.cos(a) * 0.036, Math.sin(a) * 0.036, 0.022, Math.cos(b) * 0.036, Math.sin(b) * 0.036, 0.022)
    }
    for (const [px, py] of SCREWS) {
      const s = new THREE.Group()
      s.position.set(toX(px), toY(py), GLASS_FRONT)
      mesh(head, steel, s)
      mesh(hex, socket, s, 0.0218, false)
      mesh(shaft, steel, s, -0.14)
      s.add(lines(ring, screwEdge))
      screws.push(s)
      root.add(s)
    }
  }
  const axisMat = own(new THREE.LineDashedMaterial({ color: tk.ink, dashSize: 0.012, gapSize: 0.009, transparent: true, opacity: 0 }))
  const axisLines = SCREWS.map(() => {
    const l = lines([0, 0, 0, 0, 0, 1], axisMat)
    own(l.geometry)
    l.computeLineDistances()
    root.add(l)
    return l
  })
  // The locator: every plate in the small drawing gets an inked outline and a number, and
  // the slot the presented plate came from is filled with the accent.
  const loose = <T extends THREE.Material>(m: T) => ((m.transparent = true), (m.depthWrite = false), own(m))
  const frontOf = (i: number) => (i === 3 ? 0.09 : PLATE[i].d / 2 + 0.014)
  const inks = PLATE.map((_, i) => {
    const m = loose(new THREE.LineBasicMaterial({ color: tk.ink, opacity: 0 }))
    const l = lines(outline(FULL, frontOf(i), frontOf(i)), m)
    own(l.geometry)
    plates[i].add(l)
    return m
  })
  // A slot fills as its plate leaves it, so each has its own materials.
  const slots = PLATE.map(() => ({
    fill: loose(new THREE.MeshBasicMaterial({ color: tk.accentText, opacity: 0, side: THREE.DoubleSide, toneMapped: false })),
    edge: loose(new THREE.LineBasicMaterial({ color: tk.accentText, opacity: 0 })),
  }))
  const ghosts = PLATE.map((_, i) => {
    const group = new THREE.Group()
    const fill = new THREE.Mesh(own(new THREE.ShapeGeometry(shapeOf(FULL), 8)), slots[i].fill)
    const rim = lines(outline(FULL, 0, 0), slots[i].edge)
    own(rim.geometry)
    group.add(fill, rim)
    group.visible = false
    root.add(group)
    return group
  })
  const balloons = PLATE.map((_, i) => {
    const a = new THREE.Object3D()
    a.position.set(-1.45, 1, 0)
    root.add(a)
    labels.push({ plate: i, anchor: a, text: String(i + 1), hero: false, balloon: true })
    return a
  })

  const right = new THREE.Vector3()
  const up = new THREE.Vector3()
  const back = new THREE.Vector3()
  const offset = new THREE.Vector3()
  const slot = new THREE.Vector3()
  const centre = new THREE.Vector3() // a presented plate sits where the camera looks
  const tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.07, -0.3, 0))
  const identity = new THREE.Quaternion()
  const stoneColor = new THREE.Color(tk.stone)
  const accentColor = new THREE.Color(tk.accent)
  const ceramicColor = new THREE.Color(tk.ceramic)

  const componentsTilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.2, -0.46, 0.02))
  const facing2 = new THREE.Quaternion()

  function update(f: Frame) {
    const s = separation(f.t)
    const weights = PLATE.map((_, i) => focus(f.t, i))
    const F = locator(f.t)
    const paths = weights.map(drawer)
    const comes = paths.map((p) => p.come)
    root.rotation.set(f.tiltX, f.tiltY, 0)

    f.camera.updateMatrixWorld()
    f.camera.matrixWorld.extractBasis(right, up, back)
    // The camera's angles, read back from its axes.
    const az = THREE.MathUtils.radToDeg(Math.atan2(-right.z, right.x))
    const el = THREE.MathUtils.radToDeg(Math.acos(up.y))
    const dist = f.camera.position.length()
    const depth = 6
    const persp = (dist + depth) / dist
    const aspect = f.camera.aspect
    // Where the small exploded drawing sits, as fractions of the screen from the focused plate.
    const dx = f.narrow ? 0.0 : 0.13
    const dy = f.narrow ? 0.43 : 0.375
    offset
      .copy(back)
      .multiplyScalar(-depth)
      .addScaledVector(right, dx * aspect * f.viewH * persp)
      .addScaledVector(up, dy * f.viewH * persp)
      .multiplyScalar(F)
    const scale = mix(1, f.narrow ? 0.4 : 0.35, F)
    const gap = GAP * mix(1, 1.3, F)
    const slotZ = (i: number) => PLATE[i].z - 0.05 + (i - 2) * gap * s

    plates.forEach((plate, i) => {
      const w = weights[i]
      const { slide, come } = paths[i]
      slot.set(0, 0, slotZ(i)).multiplyScalar(scale).add(offset)
      ghosts[i].position.copy(slot)
      ghosts[i].scale.setScalar(scale)
      ghosts[i].visible = slide > 0
      slots[i].fill.opacity = 0.22 * F * slide
      slots[i].edge.opacity = F * slide
      balloons[i].position.set(-1.6 * scale, 1.13 * scale, 0).add(slot)

      slot.y -= slide * slideDistance(i, gap * s, az, el) * scale
      plate.position.lerpVectors(slot, centre, come)
      facing2.copy(f.camera.quaternion).multiply(i === 3 ? componentsTilt : tilt)
      plate.quaternion.slerpQuaternions(identity, facing2, come)
      plate.scale.setScalar(mix(scale, 1, come))
      recede[i].value = 0.1 * F * (1 - w)
      inks[i].opacity = 0.8 * F * (1 - w)
      // The assembled hero settles into register in a quiet back-to-front sequence.
      // It shares the page's scroll value, so restored positions and reduced motion land settled.
      const reveal = f.intro === false ? 1 : layerReveal(f.t, i)
      plate.scale.multiplyScalar(mix(0.965, 1, reveal))
      plate.position.z += (1 - reveal) * (i % 2 ? 0.018 : -0.018)
    })

    const front = slotZ(4) + PLATE[4].d / 2 + 0.62 * s
    screws.forEach((screw, i) => {
      const [px, py] = SCREWS[i]
      screw.position.set(toX(px), toY(py), front).multiplyScalar(scale).add(offset)
      screw.scale.setScalar(scale)
      screw.rotation.z = s * Math.PI * 3
    })
    const rear = slotZ(0)
    axisMat.opacity = s * mix(0.42, 0.55, F)
    axisLines.forEach((l, i) => {
      const [px, py] = SCREWS[i]
      l.position.set(toX(px) * scale, toY(py) * scale, rear * scale).add(offset)
      l.scale.set(1, 1, (front - rear) * scale)
      l.visible = s > 0.01
    })

    const spread = smooth((comes[3] - 0.3) / 0.7)
    if (f.narrow) plates[3].scale.multiplyScalar(mix(1, 0.8, spread))
    parts.forEach((p, i) => {
      const lift = f.lifts[i] ?? 0
      const press = f.press?.[i] ?? 0
      p.group.position.lerpVectors(p.home, p.show, spread)
      p.group.position.y += lift * 0.1
      p.group.position.z += lift * 0.2 - press * 0.1
      const k = mix(1, p.scale, spread) * (1 - 0.04 * press)
      p.group.scale.set(k, k, mix(1, 2.6, spread))
    })
    knob.position.x = f.knob * (22 / UNIT)
    motionKnob.position.x = f.motionKnob * (22 / UNIT)
    swapped.value = f.swap ?? 0
    primaryGlaze.color.lerpColors(accentColor, ceramicColor, swapped.value)
    secondaryGlaze.color.lerpColors(ceramicColor, accentColor, swapped.value)
    track.color.lerpColors(stoneColor, accentColor, f.knob)
    motionTrack.color.lerpColors(stoneColor, accentColor, f.motionKnob)

    const grown = smooth((comes[4] - 0.35) / 0.65)
    glass.opacity = mix(0.08, 0.78, grown)
    for (const m of smallEtch) m.opacity = m.userData.opacity * (1 - grown)
    for (const m of bigEtch) m.opacity = m.userData.opacity * grown
    bigGroup.visible = grown > 0.01
    twin.visible = grown > 0.5
    return { s, weights, comes, F, grown }
  }

  const corner = new THREE.Vector3()
  /** Where the front face of part `i` falls on screen, in pixels from the canvas's corner. */
  const corners = (i: number, camera: THREE.Camera, width: number, height: number) => {
    const { body, rect: r, z } = faces[i]
    body.updateWorldMatrix(true, false)
    return [
      [r.x, r.y],
      [r.x + r.w, r.y],
      [r.x, r.y + r.h],
    ].map(([x, y]) => {
      corner.set(toX(x), toY(y), z).applyMatrix4(body.matrixWorld).project(camera)
      return [((corner.x + 1) / 2) * width, ((1 - corner.y) / 2) * height]
    }) as [[number, number], [number, number], [number, number]]
  }

  const small = new THREE.Vector3()
  /** `time` is the share of the trip, 0 to 1; the bead is eased along it. */
  const setBead = (time: number, grown: number) => {
    const c = BLOCKS.curve
    const progress = ease(time)
    small.set(toX(c.x + 28 + (c.w - 56) * time), toY(c.y + c.h - 40 - (c.h - 80) * progress), 0)
    bead.position.set(mix(small.x, bigX(time), grown), mix(small.y, bigY(progress), grown), PLATE[4].d / 2 + 0.05)
    bead.scale.setScalar(mix(1, 1.25, grown))
    twin.position.set(bigX(progress), toY(BIG.track), PLATE[4].d / 2 + 0.05)
    twin.scale.setScalar(grown)
  }

  return {
    root,
    plates,
    labels,
    sweep,
    update,
    corners,
    setBead,
    dispose: () => disposables.forEach((d) => d.dispose()),
  }
}
