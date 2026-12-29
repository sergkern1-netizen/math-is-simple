import type { ComponentChildren, VNode } from 'preact'

/** Из чего собраны сцены к рассказам: поле 335 на 190, тонкая светлая линия, тёплые заливки, надпись. */

export const SCENE = { w: 335, h: 190 }
/** note: дата, число или знак из рассказа, который сцена показывает на своём месте. */
export type SceneShape = (props: { note: string }) => VNode
export type Point = [number, number]

/** ln светлая линия, th тонкая, dk тёмная заливка, md бордо, bd ярче, wm терракота, pl светлая. */
export const P = ({ d, c = 'ln', o }: { d: string; c?: string; o?: number }) => <path class={c} d={d} opacity={o} />
export const C = ({ x, y, r, c = 'dk', o }: { x: number; y: number; r: number; c?: string; o?: number }) => <circle class={c} cx={x} cy={y} r={r} opacity={o} />
export const B = ({ x, y, w, h, r = 0, c = 'dk', o }: { x: number; y: number; w: number; h: number; r?: number; c?: string; o?: number }) => <rect class={c} x={x} y={y} width={w} height={h} rx={r} opacity={o} />
/** Надпись, которая сама уменьшается, чтобы войти в отведённую ширину. После ^ идёт степень: «x^2», «9^(1/2)». */
export const N = ({ x, y, w = 90, size = 30, c = 'nt', children }: { x: number; y: number; w?: number; size?: number; c?: string; children: string }) => {
  const parts = children.split(/\^(\([^)]*\)|[^\s)|=+]+)/)
  const long = parts.reduce((sum, part, i) => sum + (i % 2 ? 0.66 * part.replace(/[()]/g, '').length : part.length), 0)
  const fit = Math.min(size, w / Math.max(1, long) / 0.56)
  return (
    <text class={c} x={x} y={y + fit * 0.35} text-anchor="middle" style={{ fontSize: `${fit.toFixed(1)}px` }}>
      {parts.map((part, i) => (i % 2 ? <tspan key={i} dy={-fit * 0.36} font-size={fit * 0.62}>{part.replace(/[()]/g, '')}</tspan> : <tspan key={i} dy={i ? fit * 0.36 : 0}>{part}</tspan>))}
    </text>
  )
}
export const G = ({ x = 0, y = 0, turn = 0, k = 1, children }: { x?: number; y?: number; turn?: number; k?: number; children: ComponentChildren }) =>
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${k})`}>{children}</g>

export const many = <T,>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i))
export const polar = (x: number, y: number, r: number, angle: number): Point => [x + r * Math.cos(angle * Math.PI / 180), y - r * Math.sin(angle * Math.PI / 180)]
export const line = (...points: Point[]) => `M${points.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('L')}`
/** Одни и те же «случайные» числа от 0 до 1 для одного имени. */
export const chance = (seed: string) => {
  let h = [...seed].reduce((a, ch) => Math.imul(a ^ ch.charCodeAt(0), 16777619), 2166136261)
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6D2B79F5 | 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296 }
}
/** Строчки чужого письма: читать нельзя, видно, что исписано. */
export const Script = ({ x, y, w, rows, gap = 11, seed = 'a', c = 'th' }: { x: number; y: number; w: number; rows: number; gap?: number; seed?: string; c?: string }) => {
  const next = chance(seed)
  return <P c={c} d={many(rows, (r) => { let d = ''; let at = x; const end = x + w * (r === rows - 1 ? 0.62 : 0.86 + next() * 0.14); while (at < end - 4) { const word = Math.min(6 + next() * 20, end - at); d += `M${at.toFixed(1)} ${y + r * gap}h${word.toFixed(1)}`; at += word + 4 } return d }).join('')} />
}
/** Источник света: свеча, солнце, звезда. */
export const Light = ({ x, y, r }: { x: number; y: number; r: number }) => <circle cx={x} cy={y} r={r} fill="url(#warm)" />

/** Поле сцены: свечение и звёзды, как у самого космоса вокруг. */
export const Sky = ({ seed, children }: { seed: string; children: ComponentChildren }) => {
  const next = chance(seed)
  return (
    <>
      <defs>
        <radialGradient id="mist"><stop offset="0" stop-color="#A3304A" stop-opacity=".5" /><stop offset=".55" stop-color="#6E2034" stop-opacity=".22" /><stop offset="1" stop-color="#3A101C" stop-opacity="0" /></radialGradient>
        <radialGradient id="warm"><stop offset="0" stop-color="#FFE3C2" stop-opacity=".95" /><stop offset=".25" stop-color="#F4A98B" stop-opacity=".5" /><stop offset="1" stop-color="#C2455B" stop-opacity="0" /></radialGradient>
      </defs>
      <ellipse cx="168" cy="98" rx="166" ry="92" fill="url(#mist)" />
      {many(13, (i) => <circle key={i} class="star" cx={(8 + next() * 319).toFixed(1)} cy={(4 + next() * 116).toFixed(1)} r={(0.6 + next() * 0.9).toFixed(1)} opacity={(0.35 + next() * 0.5).toFixed(2)} />)}
      {children}
    </>
  )
}
