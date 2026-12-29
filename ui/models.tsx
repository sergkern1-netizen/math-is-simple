import type { ComponentChildren } from 'preact'
import type { Scene } from '../content/types'
import { show } from '../engine/expr'

/** Живые картинки. Каждая рисует числа, которые ей дали, и отдаёт палец обратно в числа. Что они значат, знает только содержание. */
export const VIEW = { w: 335, h: 236 }
const MID = VIEW.w / 2

/** Ручка: то, что двигается, и как потянуть его к нужному значению. */
export interface Control { label: string; now: number; from: number; to: number; pull: (target: number) => void; step: (by: number) => void }
export interface ModelProps { v: Record<string, number>; hold: Partial<Record<string, Control>>; names: Record<string, string>; onRest: () => void }

/** Место, за которое берутся пальцем. to переводит точку картинки в значение. */
function Grip({ x, y, pulls, onRest }: { x: number; y: number; pulls: [Control | undefined, (x: number, y: number) => number][]; onRest: () => void }) {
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

const Text = ({ x, y, class: name = '', anchor = 'middle', children }: { x: number; y: number; class?: string; anchor?: string; children: ComponentChildren }) =>
  <text x={x} y={y} text-anchor={anchor} class={name}>{children}</text>
/** Без хвоста вроде 0,30000000000000004. */
const tidy = (n: number) => Math.round(n * 1e6) / 1e6
const count = (n: number) => Array.from({ length: Math.max(0, n) }, (_, i) => i)

/** Числовая прямая: точка x, прыжки от a через x к end или одинаковые прыжки hop от нуля. */
function Line({ v, hold, onRest }: ModelProps) {
  const { from = 0, to = 10, x = 0, by = 1 } = v
  const unit = 291 / (to - from)
  const at = (n: number) => 22 + (n - from) * unit
  const y = hold.slider ? 112 : 150
  const arc = (a: number, b: number, name: string) => a !== b && <path class={name} d={`M${at(a)} ${y - 7}Q${(at(a) + at(b)) / 2} ${y - 22 - Math.min(74, Math.abs(at(b) - at(a)) * 0.62)} ${at(b)} ${y - 7}`} />
  const step = to - from > 40 ? 10 : 1
  const marks = count(Math.floor((to - from) / step) + 1).map((i) => from + i * step)
  const named = (n: number) => n === from || n === to || n === 0 || n === v.a || n === v.end || (step === 1 && n % 10 === 0 && at(n) - at(from) > 36 && at(to) - at(n) > 30)
  return (
    <>
      <path class="axis" d={`M8 ${y}H327`} />
      {marks.map((n) => <path key={n} class={n === 0 || named(n) ? 'tick big' : 'tick'} d={`M${at(n)} ${y - 7}v14`} />)}
      {marks.filter((n) => named(n) && Math.abs(at(n) - at(x)) > 20).map((n) => <Text key={n} x={at(n)} y={y + 50}>{show(n / by)}</Text>)}
      {v.a !== undefined && <>{arc(v.a, x, 'jump')}<circle class="start" cx={at(v.a)} cy={y} r="5" /></>}
      {v.end !== undefined && arc(x, v.end, 'jump two')}
      {v.hop !== undefined && count(Math.abs(Math.round(x / v.hop))).map((i) => arc(i * Math.abs(v.hop!) * Math.sign(x), (i + 1) * Math.abs(v.hop!) * Math.sign(x), 'jump'))}
      {!hold.x && <circle class="start" cx={at(x)} cy={y} r="8" />}
      <Text x={at(x)} y={y + 50} class="hot">{show(x / by)}</Text>
      <Grip x={at(x)} y={y} pulls={[[hold.x, (px) => from + (px - 22) / unit]]} onRest={onRest} />
    </>
  )
}

/** Две линейки, которые растут вместе. */
function Twin({ v, hold, names, onRest }: ModelProps) {
  const { from = 0, to = 10, step = 1, k = 1, x = 0 } = v
  const at = (n: number) => 34 + (n - from) / (to - from) * 267
  const marks = count(Math.round((to - from) / step) + 1).map((i) => from + i * step)
  const row = (y: number, name: string, value: (n: number) => number, over: boolean) => (
    <>
      <path class="axis" d={`M${at(from)} ${y}H${at(to)}`} />
      {marks.map((n) => <path key={n} class="tick" d={`M${at(n)} ${y - 6}v12`} />)}
      {[from, to].filter((n) => Math.abs(at(n) - at(x)) > 62).map((n) => <Text key={n} x={at(n)} y={over ? y - 34 : y + 40}>{show(tidy(value(n)))}</Text>)}
      <Text x={at(x)} y={over ? y - 34 : y + 40} class="hot">{show(tidy(value(x)))}{name}</Text>
    </>
  )
  return (
    <>
      <path class="share a" d={`M${at(from)} 88H${at(x)}V156H${at(from)}Z`} />
      {row(88, names.top ?? '', (n) => n, true)}
      {row(156, names.bottom ?? '', (n) => n * k, false)}
      <path class="cut" d={`M${at(x)} 88V156`} />
      <Grip x={at(x)} y={88} pulls={[[hold.x, (px) => from + (px - 34) / 267 * (to - from)]]} onRest={onRest} />
    </>
  )
}

/**
 * Прямоугольник из клеток. cutx и cuty делят его на части, have показывает, сколько клеток уже есть в дальнем углу,
 * extra это отдельные клетки рядом (место для них есть всегда, даже когда их ноль), whole: размер постоянный, меняется число клеток.
 */
function Grid({ v, hold, names, onRest }: ModelProps) {
  const { w = 1, h = 1, mw = w, mh = h, cutx = w, cuty = h, extra = 0 } = v
  const left = v.extra !== undefined ? 58 : 0
  // Под картинкой с ползунком остаётся место для него.
  const tall = hold.slider ? 172 : 196
  const cell = Math.min((268 - left) / mw, tall / mh)
  const [cx, cy] = v.whole ? [tall / w, tall / h] : [cell, cell]
  const [ox, oy] = v.whole ? [MID - tall / 2, 12] : [MID - (mw * cell - left) / 2, 12 + (tall - mh * cell) / 2]
  const [px, py] = [(n: number) => ox + n * cx, (n: number) => oy + n * cy]
  const box = (x0: number, y0: number, x1: number, y1: number, name: string) => x1 > x0 && y1 > y0 && <path class={name} d={`M${px(x0)} ${py(y0)}H${px(x1)}V${py(y1)}H${px(x0)}Z`} />
  const tag = (x0: number, y0: number, x1: number, y1: number, text?: string) => text && x1 > x0 && y1 > y0 && <Text x={px((x0 + x1) / 2)} y={py((y0 + y1) / 2) + 6} class="tag">{text}</Text>
  const corner = w - cutx
  // Закрашенная часть уже показывает разрез по высоте, второй раз делить клетки не нужно.
  const floor = v.shadey === undefined ? cuty : h
  const have = v.have === undefined ? Infinity : v.have
  return (
    <>
      {count(extra).map((i) => <rect key={i} class={`cell share ${v.have === undefined ? 'b' : 'c'}`} x={ox - left} y={oy + i * (cell + 6)} width={cell} height={cell} />)}
      {box(0, 0, cutx, floor, 'share a')}
      {box(cutx, 0, w, floor, 'share b')}
      {box(0, floor, cutx, h, 'share b')}
      {have === Infinity ? box(cutx, floor, w, h, v.cutx === undefined || v.cuty === undefined ? 'share b' : 'share c')
        : count(corner * (h - cuty)).map((i) => <rect key={i} class={`cell ${i < have ? 'share c' : 'hole'}`} x={px(cutx + i % corner)} y={py(cuty + Math.floor(i / corner))} width={cx} height={cy} />)}
      {v.shadey !== undefined && box(0, 0, v.shadex ?? cutx, v.shadey, 'share c')}
      <path class="lines" d={count(w + 1).map((i) => `M${px(i)} ${py(0)}V${py(h)}`).join('') + count(h + 1).map((i) => `M${px(0)} ${py(i)}H${px(w)}`).join('')} />
      {cutx > 0 && cutx < w && <path class="cut" d={`M${px(cutx)} ${py(0)}V${py(h)}`} />}
      {cuty > 0 && cuty < h && <path class="cut" d={`M${px(0)} ${py(cuty)}H${px(w)}`} />}
      {tag(0, 0, cutx, cuty, names.a)}{tag(cutx, 0, w, cuty, names.b)}{tag(0, cuty, cutx, h, names.c)}{tag(cutx, cuty, w, h, names.d)}
      <Grip x={px(cutx)} y={py(0)} pulls={[[hold.cutx, (x) => (x - ox) / cx]]} onRest={onRest} />
      <Grip x={px(w)} y={py(cuty)} pulls={[[hold.cuty, (_, y) => (y - oy) / cy]]} onRest={onRest} />
      <Grip x={px(w)} y={py(h)} pulls={v.whole ? [] : [[hold.w, (x) => (x - ox) / cx], [hold.h, (_, y) => (y - oy) / cy]]} onRest={onRest} />
    </>
  )
}

/** Полоска: целое (или len целых) разрезано на n частей, закрашено fill. one и two: два куска подряд над линейкой из n делений. */
function Bar({ v, hold, onRest }: ModelProps) {
  const { n = 1, fill = 0, len = 1 } = v
  const at = (share: number) => 22 + share * 291
  const block = (a: number, b: number, name: string, y = 72, tall = 74) => <path class={name} d={`M${at(a)} ${y}H${at(b)}v${tall}H${at(a)}Z`} />
  const cuts = (y: number, tall: number) => count(n + 1).map((i) => `M${at(i / n)} ${y}v${tall}`).join('')
  if (v.one !== undefined && v.two !== undefined) {
    return (
      <>
        {block(0, 1, 'empty')}{block(0, v.one, 'share a')}{block(v.one, v.one + v.two, 'share c')}
        <path class="lines" d={cuts(72, 100)} />
        <path class="axis" d={`M${at(0)} 172H${at(1)}`} />
        {[v.one, v.one + v.two].map((edge) => <path key={edge} class={Number.isInteger(Math.round(edge * n * 1e6) / 1e6) ? 'fits' : 'cut'} d={`M${at(edge)} 60v124`} />)}
      </>
    )
  }
  return (
    <>
      {block(0, 1, 'empty')}{block(0, fill / n, 'share a')}
      <path class="lines" d={cuts(72, 74)} />
      <path class="axis" d={count(len + 1).map((i) => `M${at(i / len)} 62v94`).join('')} />
      <Grip x={at(fill / n)} y={109} pulls={[[hold.fill, (x) => (x - 22) / 291 * n]]} onRest={onRest} />
    </>
  )
}

/** 2^n точек: каждое удвоение видно глазом. */
function Folds({ v }: ModelProps) {
  const { n = 0 } = v
  const size = 6
  const [w, h] = [2 ** Math.ceil(n / 2) * size, 2 ** Math.floor(n / 2) * size]
  return (
    <>
      <pattern id="dots" width={size} height={size} patternUnits="userSpaceOnUse" x={MID - w / 2} y={104 - h / 2}><circle cx={size / 2} cy={size / 2} r="2" /></pattern>
      <rect x={MID - w / 2} y={104 - h / 2} width={w} height={h} fill="url(#dots)" />
    </>
  )
}

/** Цепочка из total одинаковых множителей, граница cut делит её на два показателя. */
function Chain({ v, hold, onRest }: ModelProps) {
  const { total = 5, cut = 1, base = 2 } = v
  const size = Math.min(40, 283 / total)
  const left = MID - (total * size + 16) / 2
  const at = (i: number) => left + i * size + (i >= cut ? 16 : 0)
  const brace = (from: number, to: number, name: string) => to > from && (
    <><path class="axis" d={`M${at(from)} 144v7H${at(to - 1) + size}v-7`} /><Text x={(at(from) + at(to - 1) + size) / 2} y={176} class={name}>{to - from}</Text></>
  )
  return (
    <>
      {count(total).map((i) => (
        <g key={i}><rect class={`cell share ${i < cut ? 'a' : 'c'}`} x={at(i) + 2} y={100} width={size - 4} height={size} rx="8" /><Text x={at(i) + size / 2} y={100 + size / 2 + 6} class="tag">{base}</Text></g>
      ))}
      {brace(0, cut, 'hot')}{brace(cut, total, 'hot')}
      <path class="cut" d={`M${left + cut * size + 8} 82V148`} />
      <Grip x={left + cut * size + 8} y={74} pulls={[[hold.cut, (x) => (x - left - 8) / size]]} onRest={onRest} />
    </>
  )
}

/** p и q полосок одной и той же неизвестной длины x, рядом units отдельных клеток. */
function Tiles({ v, hold, names, onRest }: ModelProps) {
  const { p = 1, q = 0, x = 1, units = 0 } = v
  const cell = 26
  const tall = Math.min(28, 170 / (p + q))
  const top = 104 - (p + q) * tall / 2
  return (
    <>
      {count(p + q).map((i) => (
        <g key={i}><rect class={`cell share ${i < p ? 'a' : 'c'}`} x={40} y={top + i * tall + 2} width={x * cell} height={tall - 4} rx="7" /><Text x={40 + x * cell / 2} y={top + i * tall + tall / 2 + 6} class="tag">{names.a ?? 'x'}</Text></g>
      ))}
      {count(units).map((i) => <rect key={i} class="cell share b" x={270} y={top + i * 26} width={20} height={20} rx="5" />)}
      <path class="cut" d={`M${40 + x * cell} ${top - 8}V${top + (p + q) * tall + 8}`} />
      <Grip x={40 + x * cell} y={104} pulls={[[hold.x, (px) => (px - 40) / cell]]} onRest={onRest} />
    </>
  )
}

/** Весы в равновесии: слева boxes коробок и left гирек, справа right гирек, разложенных на groups кучек. */
function Balance({ v }: ModelProps) {
  const { boxes = 1, left = 0, right = 1, groups = 1 } = v
  const rows = count(groups).map((i) => Math.floor(right / groups) + (i < right % groups ? 1 : 0))
  const wide = groups > 1 ? Math.max(...rows) : Math.ceil(right / 3)
  const placed = groups > 1 ? rows.flatMap((n, row) => count(n).map((i) => [i, row] as const)) : count(right).map((i) => [i % wide, Math.floor(i / wide)] as const)
  const gap = groups > 1 ? 30 : 19
  return (
    <g transform="translate(0 -34)">
      <path class="axis" d="M84 176H252M168 176v34M140 210h56M26 160q58 26 116 0M194 160q58 26 116 0" />
      {count(boxes).map((i) => <g key={i}><rect class="cell share a" x={34 + i * 36 - (boxes - 3) * 4} y={126} width={32} height={32} rx="8" /><Text x={50 + i * 36 - (boxes - 3) * 4} y={148} class="tag">x</Text></g>)}
      {count(left).map((i) => <circle key={i} class="weight" cx={50 + i * 20} cy={112} r="8" />)}
      {placed.map(([i, row], n) => <circle key={n} class="weight" cx={252 + (i - (wide - 1) / 2) * 20} cy={148 - row * gap} r="8" />)}
    </g>
  )
}

/** Кривая x² − 4x + c и линия нуля. С x по кривой едет точка, без него поднимается вся кривая. */
function Parabola({ v, hold, onRest }: ModelProps) {
  const { c = 0 } = v
  const [sx, sy, axis] = [44, 21, 136]
  const px = (x: number) => MID + (x - 2) * sx
  const py = (y: number) => axis - y * sy
  const curve = (x: number) => x * x - 4 * x + c
  const points = count(61).map((i) => -1 + i / 10).filter((x) => py(curve(x)) > 4)
  const half = Math.sqrt(Math.max(0, 4 - c))
  const { x } = v
  return (
    <>
      <path class="axis" d={`M12 ${axis}H323`} />
      <path class="curve" d={points.map((x, i) => `${i ? 'L' : 'M'}${px(x).toFixed(1)} ${py(curve(x)).toFixed(1)}`).join('')} />
      {count(5).map((n) => <path key={n} class="tick big" d={`M${px(n)} ${axis - 6}v12`} />)}
      {count(5).map((n) => <Text key={n} x={px(n)} y={axis + 58} class={n === x ? 'hot' : ''}>{n}</Text>)}
      {x === undefined && c <= 4 && [...new Set([2 - half, 2 + half])].map((root) => <circle key={root} class="start" cx={px(root)} cy={axis} r="7" />)}
      {x !== undefined && <path class="cut" d={`M${px(x)} ${axis}V${py(curve(x))}`} />}
      <Grip x={px(x ?? 2)} y={py(curve(x ?? 2))} pulls={[[hold.c, (_, y) => 4 + (axis - y) / sy], [hold.x, (at) => 2 + (at - MID) / sx]]} onRest={onRest} />
    </>
  )
}

/** Треугольник внутри прямоугольника: вершина ездит по верхней стороне. */
function Triangle({ v, hold, onRest }: ModelProps) {
  const { w = 6, h = 4, at = 0 } = v
  const cell = Math.min(270 / w, 160 / h)
  const [x, y] = [MID - w * cell / 2, 30]
  const [bottom, apex] = [y + h * cell, x + at * cell]
  return (
    <>
      <path class="empty" d={`M${x} ${y}h${w * cell}V${bottom}h${-w * cell}Z`} />
      <path class="share a" d={`M${x} ${bottom}L${apex} ${y}L${x + w * cell} ${bottom}Z`} />
      <path class="lines" d={count(w + 1).map((i) => `M${x + i * cell} ${y}V${bottom}`).join('') + count(h + 1).map((i) => `M${x} ${y + i * cell}h${w * cell}`).join('')} />
      <path class="cut" d={`M${apex} ${y}V${bottom}`} />
      <Text x={MID} y={bottom + 24}>{w}</Text><Text x={x - 14} y={(y + bottom) / 2 + 6}>{h}</Text>
      <Grip x={apex} y={y} pulls={[[hold.at, (px) => (px - x) / cell]]} onRest={onRest} />
    </>
  )
}

/** Прямой угол и квадраты, построенные на всех трёх сторонах. */
function Pyth({ v, hold, onRest }: ModelProps) {
  const { a = 3, b = 4 } = v
  const u = 17.5
  const [x, y] = [132, 162]
  const [ax, by] = [x + a * u, y - b * u]
  const grid = (x0: number, y0: number, n: number) => count(n + 1).map((i) => `M${x0 + i * u} ${y0}v${n * u}M${x0} ${y0 + i * u}h${n * u}`).join('')
  return (
    <>
      <path class="share b" d={`M${x} ${y}h${a * u}v${a * u}h${-a * u}Z`} /><path class="lines" d={grid(x, y, a)} />
      <path class="share c" d={`M${x} ${y}v${-b * u}h${-b * u}v${b * u}Z`} /><path class="lines" d={grid(x - b * u, by, b)} />
      <path class="share a" d={`M${ax} ${y}L${x} ${by}l${b * u} ${-a * u}L${ax + b * u} ${y - a * u}Z`} />
      <path class="tri" d={`M${x} ${y}V${by}L${ax} ${y}Z`} />
      <Text x={x + a * u / 2} y={y + a * u / 2 + 6} class="tag">{a * a}</Text>
      <Text x={x - b * u / 2} y={y - b * u / 2 + 6} class="tag">{b * b}</Text>
      <Text x={(x + ax + b * u) / 2} y={(y + by - a * u) / 2 + 6} class="tag hot">{a * a + b * b}</Text>
      <Grip x={ax} y={y} pulls={[[hold.a, (px) => (px - x) / u]]} onRest={onRest} />
      <Grip x={x} y={by} pulls={[[hold.b, (_, py) => (y - py) / u]]} onRest={onRest} />
    </>
  )
}

/** Старый китайский чертёж: наклонный квадрат внутри прямого, по углам четыре одинаковых треугольника. */
function Tilt({ v }: ModelProps) {
  const { a = 3, b = 4 } = v
  const n = a + b
  const u = 200 / n
  const [x, y] = [MID - 100, 18]
  return (
    <>
      <path class="share b" d={`M${x} ${y}h200v200h-200Z`} />
      <path class="share a" d={`M${x + a * u} ${y}L${x + 200} ${y + a * u}L${x + b * u} ${y + 200}L${x} ${y + b * u}Z`} />
      <path class="lines" d={count(n + 1).map((i) => `M${x + i * u} ${y}v200M${x} ${y + i * u}h200`).join('')} />
      <path class="cut" fill="none" d={`M${x + a * u} ${y}L${x + 200} ${y + a * u}L${x + b * u} ${y + 200}L${x} ${y + b * u}Z`} />
      <Text x={x + a * u / 2} y={y - 6}>{a}</Text><Text x={x + (a + n) * u / 2} y={y - 6}>{b}</Text>
      <Text x={MID} y={y + 107} class="tag hot">{a * a + b * b}</Text>
    </>
  )
}

export const models: Record<Scene['kind'], (props: ModelProps) => ComponentChildren> = {
  line: Line, twin: Twin, grid: Grid, bar: Bar, folds: Folds, chain: Chain, tiles: Tiles, balance: Balance, parabola: Parabola, triangle: Triangle, pyth: Pyth, tilt: Tilt,
}

/** Обычный ползунок для картинок, где потянуть саму фигуру не за что. */
export function Slider({ control, onRest }: { control: Control; onRest: () => void }) {
  const at = 40 + (control.now - control.from) / (control.to - control.from) * 255
  return (
    <>
      <path class="track" d="M40 218H295" /><path class="track on" d={`M40 218H${at}`} />
      <Grip x={at} y={218} pulls={[[control, (x) => control.from + (x - 40) / 255 * (control.to - control.from)]]} onRest={onRest} />
    </>
  )
}
