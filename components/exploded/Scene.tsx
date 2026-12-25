"use client"

import { useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { ContactShadows, Environment, Lightformer } from "@react-three/drei"
import * as THREE from "three"
import { buildModel } from "./model"
import { archivo, mono } from "./fonts"
import { THEMES, type ThemeName } from "./theme"
import { NARROW, WIDE, beadAt, focus, smooth, viewAt } from "./view"
import { give3dUp } from "./gpu"
import type { Store } from "./store"
import { placeControls, settled } from "./controls"
import styles from "./exploded.module.css"

type Props = {
  mode: "explode" | "contact"
  store: Store
  theme: ThemeName
  narrow: boolean
  still: boolean
  labels: RefObject<HTMLDivElement | null>
  controls?: RefObject<HTMLDivElement | null>
  onReady: () => void
  onFail: () => void
}

type Spring = { x: number; v: number }
/** Critically damped: settles on the target without overshooting it. */
function spring(s: Spring, target: number, omega: number, dt: number) {
  const d = s.x - target
  const k = (s.v + omega * d) * dt
  const e = Math.exp(-omega * dt)
  s.v = (s.v - omega * k) * e
  s.x = target + (d + k) * e
  if (Math.abs(s.x - target) < 2e-4 && Math.abs(s.v) < 2e-3) {
    s.x = target
    s.v = 0
    return false
  }
  return true
}

/** Pixels from a point to the nearest edge of a convex outline; negative inside it. */
function outside(quad: [number, number][], x: number, y: number) {
  const area = quad.reduce((sum, [ax, ay], i) => sum + ax * quad[(i + 1) % 4][1] - quad[(i + 1) % 4][0] * ay, 0)
  return Math.max(
    ...quad.map(([ax, ay], i) => {
      const [bx, by] = quad[(i + 1) % 4]
      return ((by - ay) * (x - ax) - (bx - ax) * (y - ay)) / (Math.hypot(bx - ax, by - ay) * Math.sign(area))
    }),
  )
}

/** Set once the device has shown it can draw frames fast enough. */
let proven = false

/** Height of the contact shadow under the slab. */
const FLOOR = -1.42

const CONTACT = {
  wide: { az: -14, el: 10, cx: 0.715, cy: 0.53, w: 5.8, h: 3.4, fov: 22 },
  narrow: { az: -10, el: 10, cx: 0.5, cy: 0.55, w: 3.7, h: 2.7, fov: 22 },
}

/** A soft-edged bar of light, so reflections have no hard or stepped edges. */
function softStrip() {
  const c = document.createElement("canvas")
  c.width = 64
  c.height = 256
  const g = c.getContext("2d")!
  const across = g.createLinearGradient(0, 0, 64, 0)
  for (let i = 0; i <= 10; i++) across.addColorStop(i / 10, `rgba(255,255,255,${smooth(1 - Math.abs(i - 5) / 5)})`)
  g.fillStyle = across
  g.fillRect(0, 0, 64, 256)
  return new THREE.CanvasTexture(c)
}

function Strip({ map, intensity, position, width }: { map: THREE.Texture; intensity: number; position: [number, number, number]; width: number }) {
  const color = useMemo(() => new THREE.Color().setScalar(intensity), [intensity])
  return (
    <mesh position={position} rotation={[0, 0, -0.62]}>
      <planeGeometry args={[width, 5]} />
      <meshBasicMaterial map={map} color={color} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

function Rig({ mode, store, theme, narrow, still, labels, controls, onReady }: Props) {
  const { camera, gl, scene, size, invalidate } = useThree()
  const [family, setFamily] = useState<string | null>(null)
  const key = useRef<THREE.DirectionalLight>(null)
  const shadows = useRef<THREE.Group>(null)
  const strip = useMemo(() => softStrip(), [])
  const springs = useRef({ t: { x: store.t, v: 0 }, px: { x: 0, v: 0 }, py: { x: 0, v: 0 }, knob: { x: (store.flips[0] ?? store.inspect) ? 1 : 0, v: 0 }, motionKnob: { x: (store.flips[1] ?? store.motion) ? 1 : 0, v: 0 }, swap: { x: store.swap ? 1 : 0, v: 0 }, press: [0, 1].map(() => ({ x: 0, v: 0 })), lifts: store.lifts.map(() => ({ x: 0, v: 0 })) })
  const tk = THEMES[theme]

  // Canvas text needs the web fonts, so the textures wait for them.
  useEffect(() => {
    let live = true
    const fam = archivo.style.fontFamily
    const first = fam.split(",")[0]
    Promise.all([400, 500, 600, 650].map((w) => document.fonts.load(`${w} 40px ${first}`)))
      .catch(() => {})
      .then(() => document.fonts.ready)
      .then(() => live && setFamily(fam))
    return () => {
      live = false
    }
  }, [])

  const model = useMemo(() => (family ? buildModel(tk, family, narrow) : null), [tk, family, narrow])
  useEffect(() => () => model?.dispose(), [model])

  const tags = useRef<HTMLSpanElement[]>([])
  useEffect(() => {
    const host = labels.current
    if (!model || !host) return
    tags.current = model.labels.map((l) => {
      const el = document.createElement("span")
      el.className = l.balloon ? styles.balloonTag : `${styles.tag} ${mono.className}`
      el.textContent = l.text
      host.appendChild(el)
      return el
    })
    invalidate()
    return () => tags.current.forEach((el) => el.remove())
  }, [model, labels, invalidate])

  useEffect(() => {
    // oxlint-disable-next-line react/immutability -- the store is mutable on purpose: scroll and pointer feed the 3D without re-rendering
    store.invalidate = () => store.visible && invalidate()
    invalidate()
    return () => {
      store.invalidate = () => {}
    }
  }, [store, invalidate])

  useEffect(() => {
    // oxlint-disable-next-line react/immutability -- three.js objects are updated in place
    scene.background = new THREE.Color(tk.bg)
    invalidate()
  }, [scene, tk, invalidate, size, model, still])

  // A device that never gets through its first frames keeps the drawing. The clock starts once
  // there is something to draw, so a slow network does not count against the graphics card, and
  // it only runs while the tab is showing, because a hidden tab draws no frames at all.
  const drawable = !!model
  useEffect(() => {
    if (proven || !drawable) return
    let left = 10000
    let since = 0
    let late = 0
    const clock = () => {
      clearTimeout(late)
      if (since) left -= performance.now() - since
      since = document.hidden ? 0 : performance.now()
      if (since) late = window.setTimeout(() => proven || give3dUp(), left)
    }
    clock()
    document.addEventListener("visibilitychange", clock)
    return () => {
      clearTimeout(late)
      document.removeEventListener("visibilitychange", clock)
    }
  }, [drawable])

  // Build the shaders before the first frame, off the main thread where the driver can.
  const [compiled, setCompiled] = useState(false)
  useEffect(() => {
    if (!model || compiled) return
    let live = true
    const done = () => {
      if (!live) return
      setCompiled(true)
      invalidate()
    }
    gl.compileAsync(model.root, camera, scene).then(done, done)
    return () => {
      live = false
    }
  }, [model, compiled, gl, camera, scene, invalidate])

  // Frame callbacks can tick on time while the drawing itself lags far behind (a CPU posing as a
  // GPU). So the first frames are timed one by one: a fence says when each was really finished,
  // and only then is the next asked for. Nothing queues up, so the page never waits on a backlog.
  const times = useRef<number[]>([])
  const pending = useRef(0)
  /** Drops the measurement in progress, with its frame callback, fence and listener. */
  const stop = useRef(() => {})
  useEffect(() => () => stop.current(), [])

  const judge = (ms: number) => {
    const t = times.current
    t.push(ms)
    if (proven) return t.length < 3 ? invalidate() : onReady()
    // The first two include building shaders. After them, three very slow frames in a row settle
    // it: a single one may only be the page stalling on something else.
    if (t.length > 4 && t.slice(-3).every((v) => v > 600)) return give3dUp()
    if (t.length < 8) return invalidate()
    // Under ten frames a second. A modest real GPU is well clear of this.
    if (t.slice(-5).sort((a, b) => a - b)[2] > 100) return give3dUp()
    proven = true
    onReady()
  }

  const timeFrame = () => {
    const since = performance.now()
    const ctx = gl.getContext() as WebGL2RenderingContext
    let fence: WebGLSync | null = null
    // Time spent in a hidden tab says nothing about the graphics card.
    let hidden = document.hidden
    const hide = () => (hidden = true)
    document.addEventListener("visibilitychange", hide)
    stop.current = () => {
      cancelAnimationFrame(pending.current)
      pending.current = 0
      if (fence) ctx.deleteSync(fence)
      fence = null
      document.removeEventListener("visibilitychange", hide)
    }
    const poll = () => {
      // Placed on the next tick, after this frame's draw calls have been issued.
      if (!fence) {
        fence = ctx.fenceSync(ctx.SYNC_GPU_COMMANDS_COMPLETE, 0)
        ctx.flush()
      } else if (ctx.clientWaitSync(fence, 0, 0) !== ctx.TIMEOUT_EXPIRED) {
        stop.current()
        // Not judged: ask for another frame and time that one instead.
        return hidden ? invalidate() : judge(performance.now() - since)
      }
      pending.current = requestAnimationFrame(poll)
    }
    pending.current = requestAnimationFrame(poll)
  }

  const point = useMemo(() => new THREE.Vector3(), [])

  useFrame((_, delta) => {
    if (!model || !compiled) return
    const dt = Math.min(delta, 1 / 30)
    const s = springs.current
    let moving = false
    const contact = mode === "contact"
    if (still) s.t.x = 1
    else moving = spring(s.t, store.t, 18, dt) || moving
    moving = spring(s.px, still ? 0 : store.px, 5, dt) || moving
    moving = spring(s.py, still ? 0 : store.py, 5, dt) || moving
    moving = spring(s.knob, (store.flips[0] ?? store.inspect) ? 1 : 0, 16, dt) || moving
    moving = spring(s.motionKnob, (store.flips[1] ?? store.motion) ? 1 : 0, 16, dt) || moving
    moving = spring(s.swap, store.swap ? 1 : 0, 14, dt) || moving
    s.press.forEach((p, i) => {
      // A push: it starts moving at once, peaks near 1 and comes back.
      if (store.kicks[i]) p.v = 50
      store.kicks[i] = false
      moving = spring(p, 0, 18, dt) || moving
    })
    s.lifts.forEach((l, i) => (moving = spring(l, store.lifts[i] ? 1 : 0, 12, dt) || moving))
    // In the contact scene the number is how far the slab has turned; it stays assembled.
    const turn = contact ? s.t.x : 0
    const t = contact ? 0 : s.t.x

    const cam = camera as THREE.PerspectiveCamera
    const v = contact ? { ...CONTACT[narrow ? "narrow" : "wide"] } : viewAt(t, narrow ? NARROW : WIDE)
    if (still) Object.assign(v, contact ? { az: 0, el: 6, cx: 0.5, cy: 0.5 } : { cx: 0.5, cy: 0.5, w: 5.6, h: 4.2 })
    // Edge-on, the near side of the slab swells with perspective: give it room.
    if (contact) {
      const swell = 1 + 0.22 * Math.sin(turn * Math.PI)
      v.w *= swell
      v.h *= swell
    }
    const aspect = size.width / size.height
    const viewH = Math.max(v.h, v.w / aspect)
    const az = THREE.MathUtils.degToRad(v.az)
    const el = THREE.MathUtils.degToRad(v.el)
    const dist = viewH / (2 * Math.tan(THREE.MathUtils.degToRad(v.fov) / 2))
    cam.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(dist)
    cam.lookAt(0, 0, 0)
    // oxlint-disable-next-line react/immutability -- three.js objects are updated in place
    cam.fov = v.fov
    cam.near = Math.max(0.5, dist - 14)
    cam.far = dist + 24
    cam.setViewOffset(size.width, size.height, (0.5 - v.cx) * size.width, (0.5 - v.cy) * size.height, size.width, size.height)
    cam.updateProjectionMatrix()

    // The object leans toward the pointer, most at the start.
    const lean = 1 - 0.65 * smooth(t)
    const { weights, comes, F, grown } = model.update({
      t,
      camera: cam,
      viewH,
      narrow,
      tiltX: s.py.x * 0.055 * lean,
      tiltY: s.px.x * 0.085 * lean,
      lifts: s.lifts.map((l) => l.x),
      knob: s.knob.x,
      motionKnob: s.motionKnob.x,
      swap: s.swap.x,
      press: s.press.map((p) => p.x),
    })
    if (contact) {
      // oxlint-disable-next-line react/immutability -- three.js objects are updated in place
      model.root.rotation.y += turn * Math.PI
      model.root.rotation.x += Math.sin(turn * Math.PI) * 0.09
    }
    model.setBead(beadAt(t), grown)
    model.sweep.value = store.sweep * gl.domElement.width
    key.current?.position.set(-3.2 + s.px.x * 2.4, 4 - s.py.x * 1.2, 4.5)
    scene.environmentRotation.set(-s.py.x * 0.1, s.px.x * 0.4, 0)
    if (shadows.current) shadows.current.visible = store.sweep < 0.5

    // The plate on its way out or back, and its outline on screen, so no number floats over it.
    const out = weights.findIndex((w) => w > 0)
    const quad: [number, number][] = []
    let low = 0
    if (out >= 0) {
      model.plates[out].updateWorldMatrix(true, false)
      for (const [px, py] of [[-1.6, -1], [1.6, -1], [1.6, 1], [-1.6, 1]]) {
        point.set(px, py, 0).applyMatrix4(model.plates[out].matrixWorld)
        low = Math.min(low, point.y)
        point.project(cam)
        quad.push([((point.x + 1) / 2) * size.width, ((1 - point.y) / 2) * size.height])
      }
    }
    // A plate drawering down would pass through the shadow's floor, so the floor gives way.
    if (shadows.current) shadows.current.position.y = Math.min(0, low - 0.35 - FLOOR)

    model.labels.forEach((label, i) => {
      const tag = tags.current[i]
      if (!tag) return
      let near = label.balloon
        ? smooth((F - 0.7) * 4)
        : label.hero
          ? still
            ? 0
            : 1 - smooth((contact ? turn : t) * 4)
          : smooth((comes[label.plate] - 0.75) * 4)
      label.anchor.getWorldPosition(point).project(cam)
      const x = ((point.x + 1) / 2) * size.width
      const y = ((1 - point.y) / 2) * size.height
      if (label.balloon && comes[out] > 0) near *= smooth(outside(quad, x, y) / 16)
      // Balloon numbers are part of the drawing; dimensions only show under Inspect.
      const on = near > 0.01 && (label.balloon || (store.sweep > 0 && x < store.sweep * size.width))
      if (label.lines) label.lines.visible = near > 0.5
      if (label.balloon) tag.toggleAttribute("data-here", weights[label.plate] > 0.5)
      tag.style.opacity = on ? String(near) : "0"
      tag.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`
    })

    const host = controls?.current
    if (host && !still) {
      const box = gl.domElement.getBoundingClientRect()
      placeControls(host, settled(t), (i) => model.corners(i, cam, size.width, size.height).map(([x, y]) => [x + box.left, y + box.top]) as ReturnType<typeof model.corners>)
      // Back in the stack: the parts return to showing the real switches.
      if (!focus(t, 3)) store.home()
    }

    if (times.current.length < (proven ? 3 : 8)) {
      if (!pending.current) timeFrame()
    } else if (moving) invalidate()
  })

  const dark = theme === "dark"
  return (
    <>
      {model && compiled && <primitive object={model.root} />}
      <directionalLight
        ref={key}
        castShadow
        intensity={dark ? 2.1 : 1.7}
        color={dark ? "#dfe8f2" : "#fff6ea"}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.012}
        shadow-radius={5}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />
      <directionalLight position={[5, 1.8, -2.5]} intensity={dark ? 3.4 : 0.9} color="#eaf2ff" />
      <Environment key={theme} resolution={narrow ? 256 : 512} frames={1} environmentIntensity={dark ? 1.05 : 0.95}>
        <color attach="background" args={[dark ? "#30353b" : "#a4a9ae"]} />
        {/* Big soft key, overhead bank, rim strip, edge strip and a low bounce card. */}
        <Lightformer form="rect" intensity={dark ? 1.8 : 1.3} position={[-5.5, 0.8, 4]} scale={[4, 6, 1]} target={[0, 0, 0]} />
        {/* Two soft strips on the camera side draw the streak across enamel, glass and metal. */}
        <Strip map={strip} intensity={dark ? 3 : 8} position={[0.22, 1.02, 6]} width={0.55} />
        <Strip map={strip} intensity={dark ? 1.2 : 1.8} position={[-0.3, 0.85, 6]} width={0.2} />
        <Lightformer form="rect" intensity={dark ? 2.4 : 2.2} position={[-3.5, 2.6, 4.5]} scale={[4, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={dark ? 0.7 : 1.3} position={[1.2, 0.6, 6]} scale={[1.6, 5, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={dark ? 1.1 : 1.4} position={[0, 6, 0.5]} scale={[9, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={dark ? 4 : 2.6} position={[5.5, 1, 1]} scale={[1, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={dark ? 4.5 : 1.4} position={[-6, -0.5, 0.5]} scale={[0.6, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={dark ? 0.25 : 0.8} position={[0, -5, 2]} scale={[8, 3, 1]} target={[0, 0, 0]} />
      </Environment>
      <group ref={shadows}>
        <ContactShadows position={[0, FLOOR, 0]} scale={13} blur={2.3} far={3} resolution={512} opacity={dark ? 0.85 : 0.42} color={dark ? "#000000" : "#1b252e"} />
      </group>
    </>
  )
}

export default function Scene(props: Props) {
  return (
    <Canvas
      frameloop="demand"
      shadows="percentage"
      dpr={[1, props.narrow ? 1.5 : 1.75]}
      camera={{ fov: 22, position: [0, 0, 10] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.NeutralToneMapping
        gl.toneMappingExposure = 1.04
        // Unmounting also drops the context; only a canvas still on the page has failed.
        gl.domElement.addEventListener("webglcontextlost", () => gl.domElement.isConnected && props.onFail())
      }}
    >
      <Rig {...props} />
    </Canvas>
  )
}
