"use client"

import { useId } from "react"
import ui from "./ui.module.css"

/** A row of latching keys: real radio buttons underneath. */
export default function Choice<T extends string>({ legend, options, value, onChange }: { legend: string; options: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void }) {
  const name = useId()
  return (
    <fieldset className={ui.choice}>
      <legend>{legend}</legend>
      {options.map(([v, label]) => (
        <label key={v}>
          <input type="radio" name={name} checked={value === v} onChange={() => onChange(v)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  )
}
