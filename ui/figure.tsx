import type { ComponentChildren } from 'preact'
import type { Drawing } from '../engine/types'
import { captions, circles, commands, pointsIn, Strokes } from './scheme'

const W = 260
const H = 116
const MID = W / 2
const NAMES: Record<Drawing['kind'], string> = {
  rect: 'Прямоугольник', triangle: 'Треугольник с высотой', right: 'Треугольник с прямым углом', corner: 'Прямоугольник без угла',
  angles: 'Углы треугольника', outside: 'Угол снаружи треугольника', beside: 'Два угла вдоль линии', parallel: 'Линия поперёк двух параллельных',
  circle: 'Круг', slice: 'Кусок круга', ring: 'Кольцо', pair: 'Два треугольника одной формы', cut: 'Треугольник с линией вдоль низа', plot: 'Прямая на клетках',
  points: 'Точки на клетках', chart: 'Столбики', box: 'Коробка', scheme: 'Чертёж',
}

type Point = [number, number]
type Side = (name: string, x: number, y: number, anchor?: string) => ComponentChildren
type Shape = (size: Record<string, number>, side: Side, labels: Record<string, string>, draw: string) => ComponentChildren

const count = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
const path = (...points: Point[]) => `M${points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}`
/** Точка на расстоянии far от from в сторону угла: 0 вправо, 90 вверх. */
const toward = ([x, y]: Point, angle: number, far: number): Point => [x + far * Math.cos(angle * Math.PI / 180), y - far * Math.sin(angle * Math.PI / 180)]
const arc = (at: Point, from: number, to: number, r = 17) => {
  const [a, b] = [toward(at, from, r), toward(at, to, r)]
  return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 0 ${b[0].toFixed(1)} ${b[1].toFixed(1)}`
}
/** Подпись внутри угла: чем угол острее, тем дальше от вершины. */
const insideAngle = (at: Point, from: number, to: number, least = 36): Point => {
  const [x, y] = toward(at, (from + to) / 2, Math.min(74, Math.max(least, 15 / Math.sin((to - from) * Math.PI / 360))))
  return [x, y + 6]
}
const Mark = ({ at: [x, y] }: { at: Point }) => <path class="thin" d={`M${x + 10} ${y}v-10h-10`} />

/** Прямоугольник, треугольник с высотой, с прямым углом и прямоугольник без угла. */
const plain = (kind: 'rect' | 'triangle' | 'right' | 'corner'): Shape => (size, side, labels) => {
  // Слишком узкая фигура не вместит подписи, поэтому пропорция ограничена.
  const ratio = Math.min(2.1, Math.max(0.75, size.w! / size.h!))
  const h = Math.min(H, W / ratio)
  const w = h * ratio
  const [x, y] = [(W - w) / 2, (H - h) / 2]
  const [right, bottom] = [x + w, y + h]
  const [cw, ch] = [w * (size.cw ?? 0) / size.w!, h * (size.ch ?? 0) / size.h!]
  const apex = x + w * (size.at ?? 0)
  const shape = {
    rect: `M${x} ${y}H${right}V${bottom}H${x}Z`,
    triangle: `M${x} ${bottom}L${apex} ${y}L${right} ${bottom}Z`,
    right: `M${x} ${y}V${bottom}H${right}Z`,
    corner: `M${x} ${y}H${right - cw}V${y + ch}H${right}V${bottom}H${x}Z`,
  }[kind]
  const lean = 180 - Math.atan2(h, w) * 180 / Math.PI
  return (
    <>
      <path class="shape" d={shape} />
      {kind === 'right' && <Mark at={[x, bottom]} />}
      {kind === 'triangle' && <><path class="dash" d={`M${apex} ${y}V${bottom}`} /><Mark at={[apex, bottom]} /></>}
      {kind === 'rect' && labels.d && <path class="dash" d={`M${x} ${bottom}L${right} ${y}`} />}
      {labels.a && <><path class="thin" d={arc([right, bottom], lean, 180, 24)} />{side('a', ...insideAngle([right, bottom], lean, 180, 42))}</>}
      {side('w', x + w / 2, bottom + 20)}
      {kind === 'triangle' ? side('h', apex - 7, y + h * 0.66, 'end') : side('h', x - 9, y + h / 2 + 6, 'end')}
      {kind === 'right' ? side('d', x + w / 2 + 12, y + h / 2 - 6, 'start') : side('d', x + w / 2 - 6, y + h / 2 - 8, 'end')}
      {kind === 'corner' && <path class="dash" d={`M${right - cw} ${y}H${right}V${y + ch}`} />}
      {side('cw', right - cw / 2, y - 7)}
      {side('ch', right + 8, y + ch / 2 + 6, 'start')}
      {side('s', x + w / 2, y + h / 2 + 6)}
    </>
  )
}

/** Треугольник по двум нижним углам. room: сколько места справа оставить продолжению низа. */
const angled = (room: number): Shape => ({ A, B, same }, side, labels) => {
  const [ta, tb] = [Math.tan(A! * Math.PI / 180), Math.tan(B! * Math.PI / 180)]
  // Высота и место вершины, если низ равен единице.
  const high = 1 / (1 / ta + 1 / tb)
  const over = high / ta
  const [from, to] = [Math.min(0, over), Math.max(1, over)]
  const k = Math.min(H / high, (room ? 168 : 184) / (to - from))
  const left = MID - room / 2 - k * (from + to) / 2
  const [a, b, c]: Point[] = [[left, H], [left + k, H], [left + k * over, H - k * high]]
  const tick = (p: Point, angle: number) => { const m: Point = [(p[0] + c![0]) / 2, (p[1] + c![1]) / 2]; return path(toward(m, angle, 6), toward(m, angle, -6)) }
  return (
    <>
      <path class="shape" d={`${path(a!, c!, b!)}Z`} />
      <path class="thin" d={arc(a!, 0, A!) + arc(c!, 180 + A!, 360 - B!) + (labels.B ? arc(b!, 180 - B!, 180) : '')} />
      {same && <path class="thin" d={tick(a!, A! + 90) + tick(b!, 270 - B!)} />}
      {room > 0 && <><path class="dash" d={path(b!, [b![0] + room, H])} /><path class="thin" d={arc(b!, 0, 180 - B!)} />{side('D', ...insideAngle(b!, 0, 180 - B!, 34))}</>}
      {side('A', a![0] - 8, H + 2, 'end')}
      {side('B', b![0] + 8, H + 2, 'start')}
      {side('C', c![0], c![1] - 8)}
    </>
  )
}

/** Клетки с нулём посередине: по 8 вбок и по 4 вверх и вниз. */
const CELL = 14
const place = (x: number, y: number): Point => [MID + x * CELL, H / 2 - y * CELL]
const Field = () => (
  <>
    <path class="mesh" d={count(-8, 8).map((x) => path(place(x, -4), place(x, 4))).join('') + count(-4, 4).map((y) => path(place(-8, y), place(8, y))).join('')} />
    <path class="thin" d={path(place(-8.4, 0), place(8.4, 0)) + path(place(0, -4.4), place(0, 4.4))} />
    {[-6, -4, -2, 2, 4, 6].map((n) => <text key={n} class="mini" x={place(n, 0)[0]} y={H / 2 + 13} text-anchor="middle">{String(n).replace('-', '−')}</text>)}
    {[-4, -2, 2, 4].map((n) => <text key={n} class="mini" x={MID - 5} y={place(0, n)[1] + 4} text-anchor="end">{String(n).replace('-', '−')}</text>)}
  </>
)

const SHAPES: Record<Drawing['kind'], Shape> = {
  rect: plain('rect'), triangle: plain('triangle'), right: plain('right'), corner: plain('corner'),
  angles: angled(0), outside: angled(64),

  beside: ({ A }, side) => {
    const at: Point = [MID, H - 8]
    return (
      <>
        <path class="shape" d={path([14, at[1]], at, toward(at, A!, 112), at, [W - 14, at[1]])} />
        <path class="thin" d={arc(at, 0, A!, 20) + arc(at, A!, 180, 26)} />
        {side('A', ...insideAngle(at, 0, A!, 44))}{side('D', ...insideAngle(at, A!, 180, 50))}
      </>
    )
  },

  parallel: ({ A }, side) => {
    const [top, low] = [46, 108]
    const run = (low - top) / Math.tan(A! * Math.PI / 180)
    const [p, q]: Point[] = [[MID + run / 2, top], [MID - run / 2, low]]
    const reach = 40 / Math.sin(A! * Math.PI / 180)
    return (
      <>
        <path class="shape line" d={`M6 ${top}H${W - 6}M6 ${low}H${W - 6}${path(toward(q!, A!, -14), toward(p!, A!, reach))}`} />
        <path class="thin" d={arc(p!, 0, A!) + arc(q!, A!, 180)} />
        {side('A', ...insideAngle(p!, 0, A!, 38))}{side('D', ...insideAngle(q!, A!, 180, 34))}
      </>
    )
  },

  circle: (_, side, labels) => (
    <>
      <circle class="shape" cx={MID} cy={H / 2} r={H / 2} />
      <path class="dash" d={labels.d ? `M${MID - H / 2} ${H / 2}h${H}` : `M${MID} ${H / 2}h${H / 2}`} />
      <circle class="dot" cx={MID} cy={H / 2} r="3" />
      {side('r', MID + H / 4, H / 2 - 8)}{side('d', MID, H / 2 - 9)}
    </>
  ),

  slice: ({ g }, side) => {
    const [at, r]: [Point, number] = [[MID, H / 2], H / 2]
    const [x, y] = toward(at, g! / 2, r + 9)
    return (
      <>
        <circle class="dash" fill="none" cx={at[0]} cy={at[1]} r={r} />
        <path class="shape" d={`${path(at, toward(at, 0, r))}${arc(at, 0, g!, r).replace('M', 'L')}Z`} />
        {side('r', MID + r / 2, H / 2 + 19)}{side('g', x, y + 6, g! < 180 ? 'start' : 'end')}
      </>
    )
  },

  ring: ({ share }, side) => {
    const r = H / 2 * share!
    return (
      <>
        <path class="shape" fill-rule="evenodd" d={[H / 2, r].map((one) => `M${MID - one} ${H / 2}a${one} ${one} 0 1 0 ${2 * one} 0a${one} ${one} 0 1 0 ${-2 * one} 0Z`).join('')} />
        <path class="dash" d={`M${MID - r} ${H / 2}H${MID + H / 2}`} /><circle class="dot" cx={MID} cy={H / 2} r="3" />
        {side('r', MID - r / 2, H / 2 - 7)}{side('R', MID + H / 2 + 9, H / 2 + 6, 'start')}
      </>
    )
  },

  pair: ({ w, h }, side) => {
    const ratio = w! / h!
    const big = Math.min(H, 130 / ratio)
    const small = big * 0.52
    const gap = 58
    const left = MID - (small * ratio + gap + big * ratio) / 2 + 8
    const one = (x: number, tall: number, below: string, beside: string) => (
      <><path class="shape" d={`M${x} ${H - tall}V${H}H${x + tall * ratio}Z`} /><Mark at={[x, H]} />{side(below, x + tall * ratio / 2, H + 20)}{side(beside, x - 8, H - tall / 2 + 6, 'end')}</>
    )
    return <>{one(left, small, 'w', 'h')}{one(left + small * ratio + gap, big, 'W', 'H')}</>
  },

  cut: ({ share }, side) => {
    const [top, a, b]: Point[] = [[112, 0], [46, H], [218, H]]
    const on = (end: Point): Point => [top![0] + (end[0] - top![0]) * share!, H * share!]
    const [p, q] = [on(a!), on(b!)]
    return (
      <>
        <path class="shape" d={`${path(top!, b!, a!)}Z`} /><path class="cut" d={path(p, q)} />
        {side('t', (top![0] + p[0]) / 2 - 10, p[1] / 2 + 6, 'end')}{side('u', (a![0] + p[0]) / 2 - 10, (H + p[1]) / 2 + 6, 'end')}
        {side('s', (p[0] + q[0]) / 2, p[1] + 19)}{side('W', (a![0] + b![0]) / 2, H + 20)}
      </>
    )
  },

  plot: ({ x1, y1, x2, y2, over }, _, labels) => {
    const [wide, tall] = [8, 4.2]
    if (over !== undefined) {
      // Две ветви y = over/x: каждая от края поля до края.
      const branch = (sign: number) => path(...count(0, 60).map((i): Point => { const x = sign * Math.abs(over) / tall * (wide * tall / Math.abs(over)) ** (i / 60); return place(x, over / x) }))
      const [px, py] = place(x1!, y1!)
      return (
        <>
          <Field />
          <path class="graph" d={branch(1) + branch(-1)} />
          {labels.p && <><circle class="dot" cx={px} cy={py} r="4.5" /><text x={px + 9} y={py - 7} text-anchor="start">{labels.p}</text></>}
        </>
      )
    }
    const k = (y2! - y1!) / (x2! - x1!)
    // Прямая рисуется до края поля.
    const ends = [-wide, wide, x1! + (tall - y1!) / k, x1! + (-tall - y1!) / k].filter((x) => Math.abs(x) <= wide && Math.abs(y1! + k * (x - x1!)) <= tall + 1e-6).sort((a, b) => a - b)
    const [from, to] = [ends[0]!, ends.at(-1)!].map((x) => place(x, y1! + k * (x - x1!))) as [Point, Point]
    return (
      <>
        <Field />
        {labels.p !== undefined && <path class="dash" d={path(place(x1!, y1!), place(x2!, y1!), place(x2!, y2!))} />}
        <path class="graph" d={path(from, to)} />
        {labels.p !== undefined && [place(x1!, y1!), place(x2!, y2!)].map(([x, y]) => <circle key={x} class="dot" cx={x} cy={y} r="4.5" />)}
      </>
    )
  },

  points: (size, _, labels) => {
    const spots = (['p', 'q', 'r'] as const).map((name, i) => ({ name, x: size[`x${i + 1}`], y: size[`y${i + 1}`] })).filter((s) => s.x !== undefined)
    const at = spots.map((s) => place(s.x!, s.y!))
    const middle = at.reduce((sum, [x]) => sum + x, 0) / at.length
    return (
      <>
        <Field />
        {size.join !== undefined && <path class={size.join === 2 ? 'shape' : 'graph'} d={path(...at) + (size.join === 2 ? 'Z' : '')} />}
        {spots.map(({ name, y }, i) => {
          const [px, py] = at[i]!
          // Подпись уходит от фигуры наружу, а у одинокой точки вправо и вверх.
          const left = at.length > 1 && px <= middle
          return labels[name] ? <g key={name}><circle class="dot" cx={px} cy={py} r="4.5" /><text x={px + (left ? -9 : 9)} y={py + (y! < 0 ? 15 : -5)} text-anchor={left ? 'end' : 'start'}>{labels[name]}</text></g> : null
        })}
      </>
    )
  },

  chart: (size, side) => {
    const [left, wide, step] = [46, 34, 50]
    const up = (n: number) => H - n * H / 10
    return (
      <>
        <path class="mesh" d={count(0, 10).map((n) => `M${left - 14} ${up(n)}H${left + 4 * step - 2}`).join('')} />
        {[2, 4, 6, 8, 10].map((n) => <text key={n} class="mini" x={left - 19} y={up(n) + 4} text-anchor="end">{n}</text>)}
        {(['a', 'b', 'c', 'd'] as const).map((name, i) => (
          <g key={name}><path class="shape" d={`M${left + i * step} ${H}V${up(size[name]!)}h${wide}V${H}Z`} />{side(name, left + i * step + wide / 2, H + 19)}</g>
        ))}
        <path class="thin" d={`M${left - 14} ${H}H${left + 4 * step - 2}`} />
      </>
    )
  },

  scheme: (size, _, labels, draw) => {
    const names = pointsIn(size)
    const list = commands(draw, size)
    const raw = (name: string): Point => [size[`${name}x`]!, -size[`${name}y`]!]
    const rounds = circles(list, raw)
    const edge = (i: 0 | 1, sign: 1 | -1) => sign * Math.max(...names.map((name) => sign * raw(name)[i]), ...rounds.map((c) => sign * c.at[i] + c.r))
    const [left, right, top, bottom] = [edge(0, -1), edge(0, 1), edge(1, -1), edge(1, 1)]
    const u = Math.min(W / Math.max(right - left, 1e-6), H / Math.max(bottom - top, 1e-6))
    const at = (name: string): Point => [MID + (raw(name)[0] - (left + right) / 2) * u, H / 2 + (raw(name)[1] - (top + bottom) / 2) * u]
    return (
      <>
        <Strokes list={list} at={at} />
        {captions(labels, list, at, [MID, H / 2]).map((c) => <text key={c.key} x={c.x} y={c.y} text-anchor={c.anchor} class={c.text.includes('?') ? 'ask' : c.kind === 'name' ? 'spot' : ''}>{c.text}</text>)}
      </>
    )
  },

  box: ({ w, d, h }, side) => {
    // Глубина уходит вправо и вверх под углом и рисуется короче, как видит глаз.
    const [dx, dy] = [0.5, 0.34]
    const u = Math.min(H / (h! + dy * d!), 196 / (w! + dx * d!))
    const [x, bottom] = [MID - (w! + dx * d!) * u / 2, H]
    const [wide, tall, sx, sy] = [w! * u, h! * u, dx * d! * u, dy * d! * u]
    return (
      <>
        <path class="shape" d={`M${x} ${bottom}V${bottom - tall}l${sx} ${-sy}h${wide}v${tall}l${-sx} ${sy}Z`} />
        <path class="thin" d={`M${x} ${bottom - tall}h${wide}v${tall}M${x + wide} ${bottom - tall}l${sx} ${-sy}`} />
        {side('w', x + wide / 2, bottom + 20)}{side('h', x - 9, bottom - tall / 2 + 6, 'end')}{side('d', x + wide + sx / 2 + 9, bottom - sy / 2 + 12, 'start')}
      </>
    )
  },
}
/** Подпись над фигурой требует места сверху. */
const HEADROOM = ['angles', 'outside', 'scheme']

/** Чертёж к задаче: стороны в правдоподобных пропорциях, искомое подписано «?». */
export function Figure({ kind, size, labels, draw }: Drawing) {
  const side: Side = (name, x, y, anchor = 'middle') => labels[name] && (
    <text x={x} y={y} text-anchor={anchor} class={labels[name].includes('?') ? 'ask' : ''}>{labels[name]}</text>
  )
  const high = labels.cw || HEADROOM.includes(kind)
  return (
    <svg class="figure" viewBox={`-34 ${high ? -24 : -8} ${W + 68} ${H + (high ? 50 : 34)}`} role="img" aria-label={[NAMES[kind], Object.values(labels).filter(Boolean).join(', ')].filter(Boolean).join(': ')}>
      {SHAPES[kind](size, side, labels, draw ?? '')}
    </svg>
  )
}
