"use client"

import { useId } from "react"
import ui from "./ui.module.css"

type Props = {
  label: string
  value: number
  min: number
  max: number
  step?: number
  format?: (v: number) => string
  onChange: (v: number) => void
}

export default function Range({ label, value, min, max, step = 1, format = String, onChange }: Props) {
  const id = useId()
  return (
    <div className={ui.range}>
      <label htmlFor={id}>{label}</label>
      {/* The slider announces its own value. */}
      <span className={ui.measure} aria-hidden="true">
        {format(value)}
      </span>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={format(value)} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  )
}
