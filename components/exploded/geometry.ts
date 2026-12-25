import * as THREE from "three"
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import { SCREWS, UNIT, toX, toY, type Rect } from "./layout"

/** Rounded rectangle in plate units, from a rect in page pixels. */
export function rectPath<T extends THREE.Path>(path: T, r: Rect): T {
  const x = toX(r.x)
  const y = toY(r.y + r.h)
  const w = r.w / UNIT
  const h = r.h / UNIT
  const c = Math.min(r.r / UNIT, w / 2, h / 2)
  path.moveTo(x + c, y)
  path.lineTo(x + w - c, y)
  path.absarc(x + w - c, y + c, c, -Math.PI / 2, 0, false)
  path.lineTo(x + w, y + h - c)
  path.absarc(x + w - c, y + h - c, c, 0, Math.PI / 2, false)
  path.lineTo(x + c, y + h)
  path.absarc(x + c, y + h - c, c, Math.PI / 2, Math.PI, false)
  path.lineTo(x, y + c)
  path.absarc(x + c, y + c, c, Math.PI, Math.PI * 1.5, false)
  return path
}

export const shapeOf = (r: Rect, holes: Rect[] = []) => {
  const s = rectPath(new THREE.Shape(), r)
  s.holes.push(...holes.map((h) => rectPath(new THREE.Path(), h)))
  return s
}

/** A plate with its four registration holes. */
export function plateShape(plate: Rect, windows: Rect[] = []) {
  const s = shapeOf(plate, windows)
  for (const [x, y] of SCREWS) {
    const hole = new THREE.Path()
    hole.absarc(toX(x), toY(y), 14 / UNIT, 0, Math.PI * 2, true)
    s.holes.push(hole)
  }
  return s
}

/** Extruded, bevelled solid of total thickness `depth`, centred on z = 0, with plate-wide UVs. */
export function slab(shape: THREE.Shape, depth: number, bevel: number) {
  const raw = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 4,
    curveSegments: 10,
  })
  raw.translate(0, 0, -(depth - bevel * 2) / 2)
  const g = toCreasedNormals(raw, Math.PI / 4.5)
  const pos = g.getAttribute("position")
  const uv = g.getAttribute("uv")
  // The flat faces stay dead flat; only the bevels are smoothed.
  const normal = g.getAttribute("normal")
  const cap = raw.groups[0]
  for (let i = cap.start; i < cap.start + cap.count; i++) normal.setXYZ(i, 0, 0, Math.sign(pos.getZ(i)))
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 3.2 + 0.5, pos.getY(i) / 2 + 0.5)
  return g
}

/** Drawing-office edges for a rect: front loop, back loop and four corners. */
export function outline(r: Rect, z0: number, z1: number) {
  const pts = rectPath(new THREE.Path(), r).getPoints(6)
  const out: number[] = []
  for (const z of z0 === z1 ? [z0] : [z0, z1])
    pts.forEach((p, i) => {
      const q = pts[(i + 1) % pts.length]
      out.push(p.x, p.y, z, q.x, q.y, z)
    })
  if (z0 !== z1) {
    const n = pts.length
    for (const k of [0.125, 0.375, 0.625, 0.875]) {
      const p = pts[Math.floor(n * k)]
      out.push(p.x, p.y, z0, p.x, p.y, z1)
    }
  }
  return out
}

export function lines(points: number[], material: THREE.Material) {
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3))
  return new THREE.LineSegments(g, material)
}
