"use client"

import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Environment, Lightformer, RoundedBox } from "@react-three/drei"
import { useEffect, useRef } from "react"
import { useMedia } from "@/components/exploded/useStage"
import type { Finish } from "./Material"

/** Steps the camera back in a narrow box, so the part is never cut off at the sides. */
function Fit() {
  const { camera, size, invalidate } = useThree()
  // The first frame on demand can be drawn before every mesh is in: draw a few more.
  const drawn = useRef(0)
  useFrame(() => {
    if (drawn.current++ < 3) invalidate()
  })
  useEffect(() => {
    // oxlint-disable-next-line react/immutability -- three.js objects are updated in place
    camera.position.z = 5.7 * Math.max(1, 1 / (size.width / size.height))
    invalidate()
  }, [camera, size, invalidate])
  return null
}

/** A small machined part: a plate, a knurled knob and a screw head. */
function Part({ finish, turn }: { finish: Finish; turn: { x: number; y: number } }) {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => invalidate(), [finish, turn, invalidate])
  const material = <meshStandardMaterial color={finish.colour} roughness={finish.roughness} metalness={finish.metalness} />
  return (
    <group rotation={[turn.x, turn.y, 0]}>
      <RoundedBox args={[2.5, 2.5, 0.36]} radius={0.14} smoothness={5}>
        {material}
      </RoundedBox>
      <mesh position={[0, 0, 0.46]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.78, 0.82, 0.56, 48]} />
        {material}
      </mesh>
      {Array.from({ length: 40 }, (_, i) => {
        const a = (i / 40) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.46]} rotation={[0, 0, a]}>
            <boxGeometry args={[0.07, 0.055, 0.5]} />
            {material}
          </mesh>
        )
      })}
      <mesh position={[0, 0.5, 0.75]}>
        <boxGeometry args={[0.07, 0.34, 0.03]} />
        <meshStandardMaterial color="#f4f5f6" roughness={0.5} />
      </mesh>
      {[
        [-0.95, 0.95],
        [0.95, 0.95],
        [-0.95, -0.95],
        [0.95, -0.95],
      ].map(([x, y]) => (
        <mesh key={`${x}${y}`} position={[x, y, 0.21]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.08, 6]} />
          <meshStandardMaterial color="#c9ced2" roughness={0.3} metalness={1} />
        </mesh>
      ))}
    </group>
  )
}

export default function MaterialScene({ finish, turn }: { finish: Finish; turn: { x: number; y: number } }) {
  const dark = useMedia("(prefers-color-scheme: dark)")
  return (
    <Canvas frameloop="demand" dpr={[1, 2]} camera={{ position: [0, 0, 6], fov: 32 }} aria-hidden="true">
      <directionalLight position={[3, 4, 5]} intensity={2.2} />
      <directionalLight position={[-5, 0, 2]} intensity={0.8} />
      {/* A studio built from flat lights: no image is downloaded. The pale room is what a metal
          reflects, and the narrow bars are what roughness smears. */}
      <Environment key={String(dark)} resolution={128} environmentIntensity={1.25}>
        <color attach="background" args={[dark ? "#8b959e" : "#aab1b7"]} />
        <Lightformer intensity={4} position={[-4, 3, 3]} scale={[4, 4, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={5} position={[-1.2, 1.5, 5]} scale={[0.6, 5, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={3} position={[2.8, 0.5, 4]} scale={[0.8, 6, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={3} position={[5, 0, 1]} scale={[1, 6, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={2} position={[0, 5, 2]} scale={[8, 2, 1]} target={[0, 0, 0]} />
        {/* The front face mirrors what is low on the left: two bars and a shadow there. */}
        <Lightformer intensity={5} position={[-4, -2.6, 1.2]} scale={[0.5, 6, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={1} color="#333a44" position={[-3.4, -3.4, 0.6]} scale={[0.8, 6, 1]} target={[0, 0, 0]} />
        <Lightformer intensity={2.5} position={[-2.6, -4, 1.8]} scale={[1.4, 4, 1]} target={[0, 0, 0]} />
      </Environment>
      <Part finish={finish} turn={turn} />
      <Fit />
    </Canvas>
  )
}
