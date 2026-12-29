import type { ComponentChildren } from 'preact'

/** Из чего сделаны живые картинки: поле, ручка под палец, подпись. */
export const VIEW = { w: 335, h: 236 }
export const MID = VIEW.w / 2

/** Ручка: то, что двигается, и как потянуть его к нужному значению. */
export interface Control { label: string; now: number; from: number; to: number; pull: (target: number) => void; step: (by: number) => void }
export interface ModelProps { v: Record<string, number>; hold: Partial<Record<string, Control>>; names: Record<string, string>; /** Что провести между точками, только для scheme. */ draw?: string; onRest: () => void }

/** Место, за которое берутся пальцем. to переводит точку картинки в значение. */
export function Grip({ x, y, pulls, onRest }: { x: number; y: number; pulls: [Control | undefined, (x: number, y: number) => number][]; onRest: () => void }) {
  const held = pulls.filter((p): p is [Control, (x: number, y: number) => number] => p[0] !== undefined)
  const main = held[0]?.[0]
  if (!main) return null
  const move = (e: PointerEvent) => {
    const grip = e.currentTarget as SVGGElement
    if (!grip.hasPointerCapture(e.pointerId)) return
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(grip.ownerSVGElement!.getScreenCTM()!.inverse())
    for (const [control, to] of held) control.pull(to(at.x, at.y))
  }
  const typed = (e: KeyboardEvent) => {
    const by = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowUp: [1, -1], ArrowDown: [1, 1] }[e.key]
    if (!by) return
    e.preventDefault()
    const one = held.length === 1
    held[one ? 0 : by[0]!]![0].step(one && by[0] ? -by[1]! : by[1]!)
    onRest()
  }
  return (
    <g
      class="grip" transform={`translate(${x} ${y})`} tabIndex={0} role="slider"
      aria-label={main.label} aria-valuemin={main.from} aria-valuemax={main.to} aria-valuenow={main.now}
      onPointerDown={(e) => { (e.currentTarget as SVGGElement).setPointerCapture(e.pointerId) }}
      onPointerMove={move} onPointerUp={onRest} onPointerCancel={onRest} onKeyDown={typed}
    >
      <circle r="28" class="reach" /><circle r="17" class="halo" /><circle r="11" class="knob" />
    </g>
  )
}

export const Text = ({ x, y, class: name = '', anchor = 'middle', children }: { x: number; y: number; class?: string; anchor?: string; children: ComponentChildren }) =>
  <text x={x} y={y} text-anchor={anchor} class={name}>{children}</text>
/** Без хвоста вроде 0,30000000000000004. */
export const tidy = (n: number) => Math.round(n * 1e6) / 1e6
export const count = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i)
