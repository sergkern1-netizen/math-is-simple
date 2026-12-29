import type { ComponentChildren, VNode } from 'preact'

/**
 * Рисунок по точкам для задач и знакомств. Точка это заглавная буква, её место Ax и Ay (вверх больше), а что провести, перечисляет draw через «;»:
 *   shape ABC      фигура с заливкой и границей        part ABM a      её часть, цвет a, b, c или d
 *   line AB CD     отрезки, ABC ломаная                 dash AB         пунктир
 *   bold AB        яркий отрезок                        dot A B         точки
 *   circle O A     круг с центром O через A             arc O A B       яркая дуга от A до B против часовой стрелки
 *   right ABC      квадратик прямого угла при B         angle ABC       дужка угла при B, angle2 двойная
 *   tick AB CD     чёрточки равных отрезков, tick2 по две, tick3 по три
 *   name O 90      куда от точки уходит её имя: 0 вправо, 90 вверх
 *   turn C O       точку C возят вокруг O, ручка t
 * Команда с «?lit» на конце рисуется, только когда число lit не ноль.
 * Подписи: A имя точки, AB длина справа, если идти от A к B (у фигуры, обойдённой против часовой стрелки, это снаружи),
 * ABC угол при B, «in ABC» надпись внутри.
 */
export type Point = [number, number]
type Place = (name: string) => Point
interface Command { what: string; args: string[] }

export const commands = (draw: string, flags: Record<string, number> = {}): Command[] =>
  draw.split(';').map((text) => text.trim()).filter(Boolean)
    .filter((text) => { const flag = /\?(\w+)$/.exec(text); return !flag || flags[flag[1]!] })
    .map((text) => { const [what = '', ...args] = text.replace(/\s*\?\w+$/, '').split(/\s+/); return { what, args } })

const path = (...points: Point[]) => `M${points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}`
const chain = (at: Place, names: string) => path(...[...names].map(at))
const far = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(bx - ax, by - ay)
/** Направление от a к b на экране: 0 вправо, 90 вверх. */
export const heading = ([ax, ay]: Point, [bx, by]: Point) => Math.atan2(ay - by, bx - ax) * 180 / Math.PI
const toward = ([x, y]: Point, angle: number, long: number): Point => [x + long * Math.cos(angle * Math.PI / 180), y - long * Math.sin(angle * Math.PI / 180)]
const wrap = (angle: number) => ((angle % 360) + 360) % 360
/** Угол при b: откуда начинается и сколько градусов до второй стороны, всегда меньше половины круга. */
const corner = (at: Place, [a, b, c]: string) => {
  const [one, two] = [heading(at(b!), at(a!)), heading(at(b!), at(c!))]
  return wrap(two - one) <= 180 ? { from: one, turn: wrap(two - one) } : { from: two, turn: wrap(one - two) }
}
const bow = (at: Point, from: number, turn: number, r: number) => {
  const [a, b] = [toward(at, from, r), toward(at, from + turn, r)]
  return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}A${r.toFixed(1)} ${r.toFixed(1)} 0 ${turn > 180 ? 1 : 0} 0 ${b[0].toFixed(1)} ${b[1].toFixed(1)}`
}

/** Какие круги есть на рисунке: им тоже нужно место. */
export const circles = (list: Command[], at: Place): { at: Point; r: number }[] =>
  list.filter((c) => c.what === 'circle').map(({ args: [o, a] }) => ({ at: at(o!), r: far(at(o!), at(a!)) }))

const DRAW: Record<string, (at: Place, args: string[]) => ComponentChildren> = {
  shape: (at, args) => args.map((names) => <path key={names} class="g-shape" d={`${chain(at, names)}Z`} />),
  part: (at, [names, tone = 'a']) => <path class={`share ${tone}`} d={`${chain(at, names!)}Z`} />,
  line: (at, args) => <path class="g-line" d={args.map((names) => chain(at, names)).join('')} />,
  dash: (at, args) => <path class="g-dash" d={args.map((names) => chain(at, names)).join('')} />,
  bold: (at, args) => <path class="g-bold" d={args.map((names) => chain(at, names)).join('')} />,
  circle: (at, [o, a]) => <circle class="g-line" cx={at(o!)[0]} cy={at(o!)[1]} r={far(at(o!), at(a!))} />,
  arc: (at, [o, a, b]) => { const from = heading(at(o!), at(a!)); return <path class="g-bold" d={bow(at(o!), from, wrap(heading(at(o!), at(b!)) - from), far(at(o!), at(a!)))} /> },
  right: (at, args) => args.map((names) => {
    const [a, b, c] = [...names].map(at) as [Point, Point, Point]
    const [p, q] = [toward(b, heading(b, a), 10), toward(b, heading(b, c), 10)]
    return <path key={names} class="g-thin" d={path(p, [p[0] + q[0] - b[0], p[1] + q[1] - b[1]], q)} />
  }),
  angle: (at, args) => args.map((names) => { const { from, turn } = corner(at, names); return <path key={names} class="g-thin" d={bow(at(names[1]!), from, turn, 17)} /> }),
  angle2: (at, args) => args.map((names) => { const { from, turn } = corner(at, names); return <path key={names} class="g-thin" d={bow(at(names[1]!), from, turn, 15) + bow(at(names[1]!), from, turn, 19)} /> }),
  dot: (at, args) => args.map((name) => <circle key={name} class="g-dot" cx={at(name)[0]} cy={at(name)[1]} r="4" />),
}
const ticks = (at: Place, args: string[], many: number) => (
  <path class="g-thin" d={args.map((names) => {
    const [a, b] = [at(names[0]!), at(names[1]!)]
    const turn = heading(a, b)
    return Array.from({ length: many }, (_, i) => {
      const middle = toward([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], turn, (i - (many - 1) / 2) * 5)
      return path(toward(middle, turn + 90, 6), toward(middle, turn - 90, 6))
    }).join('')
  }).join('')} />
)
for (const [name, many] of [['tick', 1], ['tick2', 2], ['tick3', 3]] as const) DRAW[name] = (at, args) => ticks(at, args, many)

/** Всё, что проведено, по порядку перечисления. name и turn ничего не рисуют. */
export const Strokes = ({ list, at }: { list: Command[]; at: Place }): VNode => <>{list.map(({ what, args }, i) => <g key={i}>{DRAW[what]?.(at, args)}</g>)}</>
export const KNOWN = [...Object.keys(DRAW), 'name', 'turn']

export interface Caption { key: string; x: number; y: number; anchor: 'start' | 'middle' | 'end'; text: string; kind: 'name' | 'side' | 'angle' | 'inside' }

/** Подпись стоит в стороне от линии: чем больше направление вбок, тем раньше текст начинается от края, а не от середины. */
const beside = ([x, y]: Point, nx: number, ny: number, off: number) =>
  ({ x: x + nx * off, y: y + ny * off + 6, anchor: nx > 0.35 ? 'start' as const : nx < -0.35 ? 'end' as const : 'middle' as const })

/** held: точки с ручкой под палец, их имя стоит дальше. */
export function captions(labels: Record<string, string>, list: Command[], at: Place, middle: Point, held: string[] = []): Caption[] {
  const asked = new Map(list.filter((c) => c.what === 'name').map(({ args: [name, angle] }) => [name!, Number(angle)]))
  return Object.entries(labels).filter(([, text]) => text).map(([key, text]): Caption => {
    if (key.startsWith('in ')) {
      const spots = [...key.slice(3)].map(at)
      return { key, text, kind: 'inside', anchor: 'middle', x: spots.reduce((s, p) => s + p[0], 0) / spots.length, y: spots.reduce((s, p) => s + p[1], 0) / spots.length + 6 }
    }
    if (key.length === 3) {
      const { from, turn } = corner(at, key)
      // Острый угол отодвигает надпись дальше от вершины, пока она не встанет между сторонами, не задев их.
      const wide = text.length * 4.4 + 2
      const room = Math.max(...[from, from + turn].map((d) => wide * Math.abs(Math.sin(d * Math.PI / 180)) + 7 * Math.abs(Math.cos(d * Math.PI / 180)))) + 2
      const [x, y] = toward(at(key[1]!), from + turn / 2, Math.min(66, Math.max(33, room / Math.sin(Math.min(90, Math.max(turn / 2, 1)) * Math.PI / 180))))
      return { key, text, kind: 'angle', anchor: 'middle', x, y: y + 6 }
    }
    if (key.length === 2) {
      const [a, b] = [at(key[0]!), at(key[1]!)]
      const long = far(a, b) || 1
      return { key, text, kind: 'side', ...beside([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], -(b[1] - a[1]) / long, (b[0] - a[0]) / long, 12) }
    }
    const spot = at(key)
    const turn = asked.get(key) ?? heading(middle, spot)
    return { key, text, kind: 'name', ...beside(spot, Math.cos(turn * Math.PI / 180), -Math.sin(turn * Math.PI / 180), held.includes(key) ? 24 : 13) }
  })
}

/** Имена точек, у которых есть место: Ax и Ay. */
export const pointsIn = (size: Record<string, number>): string[] => Object.keys(size).filter((key) => /^[A-Z]x$/.test(key)).map((key) => key[0]!)
