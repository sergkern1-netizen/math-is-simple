import type { ComponentChildren } from 'preact'
import type { Drawing } from '../engine/types'

const W = 260
const H = 116
const MID = W / 2
const NAMES: Record<Drawing['kind'], string> = {
  rect: 'Прямоугольник', triangle: 'Треугольник с высотой', right: 'Треугольник с прямым углом', corner: 'Прямоугольник без угла',
  angles: 'Углы треугольника', outside: 'Угол снаружи треугольника', beside: 'Два угла вдоль линии', parallel: 'Линия поперёк двух параллельных',
  circle: 'Круг', slice: 'Кусок круга', ring: 'Кольцо', pair: 'Два треугольника одной формы', cut: 'Треугольник с линией вдоль низа', plot: 'Прямая на клетках',
}

type Point = [number, number]
type Side = (name: string, x: number, y: number, anchor?: string) => ComponentChildren
type Shape = (size: Record<string, number>, side: Side, labels: Record<string, string>) => ComponentChildren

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

  plot: ({ x1, y1, x2, y2 }, _, labels) => {
    const cell = 14
    const at = (x: number, y: number): Point => [MID + x * cell, H / 2 - y * cell]
    const [wide, tall] = [8, 4.2]
    const k = (y2! - y1!) / (x2! - x1!)
    // Прямая рисуется до края поля.
    const ends = [-wide, wide, x1! + (tall - y1!) / k, x1! + (-tall - y1!) / k].filter((x) => Math.abs(x) <= wide && Math.abs(y1! + k * (x - x1!)) <= tall + 1e-6).sort((a, b) => a - b)
    const [from, to] = [ends[0]!, ends.at(-1)!].map((x) => at(x, y1! + k * (x - x1!))) as [Point, Point]
    return (
      <>
        <path class="mesh" d={count(-8, 8).map((x) => path(at(x, -4), at(x, 4))).join('') + count(-4, 4).map((y) => path(at(-8, y), at(8, y))).join('')} />
        <path class="thin" d={path(at(-8.4, 0), at(8.4, 0)) + path(at(0, -4.4), at(0, 4.4))} />
        {[-6, -4, -2, 2, 4, 6].map((n) => <text key={n} class="mini" x={at(n, 0)[0]} y={H / 2 + 13} text-anchor="middle">{String(n).replace('-', '−')}</text>)}
        {[-4, -2, 2, 4].map((n) => <text key={n} class="mini" x={MID - 5} y={at(0, n)[1] + 4} text-anchor="end">{String(n).replace('-', '−')}</text>)}
        {labels.p !== undefined && <path class="dash" d={path(at(x1!, y1!), at(x2!, y1!), at(x2!, y2!))} />}
        <path class="graph" d={path(from, to)} />
        {labels.p !== undefined && [at(x1!, y1!), at(x2!, y2!)].map(([x, y]) => <circle key={x} class="dot" cx={x} cy={y} r="4.5" />)}
      </>
    )
  },
}
/** Подпись над фигурой требует места сверху. */
const HEADROOM = ['angles', 'outside']

/** Чертёж к задаче: стороны в правдоподобных пропорциях, искомое подписано «?». */
export function Figure({ kind, size, labels }: Drawing) {
  const side: Side = (name, x, y, anchor = 'middle') => labels[name] && (
    <text x={x} y={y} text-anchor={anchor} class={labels[name].includes('?') ? 'ask' : ''}>{labels[name]}</text>
  )
  const high = labels.cw || HEADROOM.includes(kind)
  return (
    <svg class="figure" viewBox={`-34 ${high ? -24 : -8} ${W + 68} ${H + (high ? 50 : 34)}`} role="img" aria-label={[NAMES[kind], Object.values(labels).filter(Boolean).join(', ')].filter(Boolean).join(': ')}>
      {SHAPES[kind](size, side, labels)}
    </svg>
  )
}
