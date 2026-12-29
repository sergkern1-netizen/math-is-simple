import { show } from '../engine/expr'
import { count, Grip, MID, Text, tidy, type ModelProps } from './grip'
import { path, toward, type Point } from './shapes'
import { captions, commands, heading, pointsIn, Strokes } from './scheme'

/** Живые картинки: чертёж по точкам, запятая, разрезанный куб, циферблат, оплата монетами, круги множеств, точки данных и две кости. */

/** Чертёж по точкам, запись в ui/scheme.tsx. x0, x1, y0, y1 это края поля. Точку Ax, Ay возят пальцем, а по кругу её ведёт t вместе с командой turn. */
export function Scheme({ v, hold, names, draw = '', onRest }: ModelProps) {
  const { x0 = 0, x1 = 10, y0 = 0, y1 = 6 } = v
  const tall = hold.slider ? 172 : 204
  const u = Math.min(303 / (x1 - x0), tall / (y1 - y0))
  const [ox, oy] = [MID - (x0 + x1) / 2 * u, 10 + tall / 2 + (y0 + y1) / 2 * u]
  const at = (name: string): Point => [ox + v[`${name}x`]! * u, oy - v[`${name}y`]! * u]
  const list = commands(draw, v)
  const held = [...pointsIn(v).filter((name) => hold[`${name}x`] || hold[`${name}y`]), ...(hold.t ? list.flatMap((c) => (c.what === 'turn' ? c.args[0]! : [])) : [])]
  return (
    <>
      <Strokes list={list} at={at} />
      {captions(names, list, at, [MID, 10 + tall / 2], held).map((c) => <Text key={c.key} x={c.x} y={c.y} anchor={c.anchor} class={c.kind === 'name' ? 'spot' : c.kind === 'inside' ? 'tag' : 'hot'}>{c.text}</Text>)}
      {pointsIn(v).map((name) => (hold[`${name}x`] || hold[`${name}y`]) && (
        <Grip key={name} x={at(name)[0]} y={at(name)[1]} pulls={[[hold[`${name}x`], (px) => (px - ox) / u], [hold[`${name}y`], (_, py) => (oy - py) / u]]} onRest={onRest} />
      ))}
      {list.filter((c) => c.what === 'turn').map(({ args: [c, o] }) => <Grip key={c} x={at(c!)[0]} y={at(c!)[1]} pulls={[[hold.t, (px, py) => (heading(at(o!), [px, py]) + 360) % 360]]} onRest={onRest} />)}
    </>
  )
}

/** Число из цифр d, у которого запятая уехала на n мест вправо, а с минусом влево. Пустые места сами заполняются нулями. */
export function Digits({ v, hold, onRest }: ModelProps) {
  const { d = 3, n = 0, from = -4, to = 6 } = v
  const digits = String(d)
  const [first, last] = [Math.min(0, from), Math.max(digits.length - 1, to)]
  const wide = Math.min(34, 300 / (last - first + 1))
  const left = MID - (last - first + 1) * wide / 2
  const at = (i: number) => left + (i - first) * wide
  const y = 96
  /** Запятая стоит сразу после первой цифры, а потом едет. */
  const comma = at(1 + n)
  const filled = (i: number) => i >= Math.min(0, n) && i <= Math.max(digits.length - 1, n)
  return (
    <>
      {count(last - first + 1).map((i) => i + first).map((i) => {
        const own = i >= 0 && i < digits.length
        return filled(i) && (
          <g key={i}><rect class={`cell share ${own ? 'a' : 'b'}`} x={at(i) + 1} y={y - 24} width={wide - 2} height="48" rx="7" /><Text x={at(i) + wide / 2} y={y + 7} class="tag">{own ? digits[i] : 0}</Text></g>
        )
      })}
      {count(Math.abs(n)).map((i) => { const a = at(1) + Math.sign(n) * i * wide; const b = a + Math.sign(n) * wide; return <path key={i} class="jump" fill="none" d={`M${a} ${y + 30}Q${(a + b) / 2} ${y + 54} ${b} ${y + 30}`} /> })}
      {n !== 0 && <circle class="open" cx={at(1)} cy={y + 30} r="4" />}
      <path class="fits" d={`M${comma} ${y + 16}v16`} />
      <Text x={comma} y={y + 82} class="hot">{n === 0 ? 0 : `${n > 0 ? '' : '−'}${Math.abs(n)}`}</Text>
      <Grip x={comma} y={y + 38} pulls={[[hold.n, (px) => (px - at(1)) / wide]]} onRest={onRest} />
    </>
  )
}

/** Куб со стороной a + b, разрезанный тремя плоскостями на восемь кусков. gap раздвигает их от 0 до 10. */
export function CutCube({ v }: ModelProps) {
  const { a = 3, b = 2, gap = 0 } = v
  const apart = gap / 10 * 2.2
  const u = 150 / (2 * (a + b) + 2 * 2.2)
  const [ex, ey] = [u * Math.cos(Math.PI / 6), u / 2]
  const high = a + b + apart
  // Место точки в пространстве: i вправо к нам, j влево к нам, k вверх.
  const at = (i: number, j: number, k: number): Point => [MID + (i - j) * ex, 96 + (i + j - high) * ey + (high / 2 - k) * u]
  const parts = [0, 1].flatMap((k) => [0, 1].flatMap((i) => [0, 1].map((j) => ({ i, j, k }))))
  return (
    <>
      {parts.map(({ i, j, k }) => {
        // Большой куб стоит внизу ближе к нам, маленький вверху в дальнем углу: видны оба.
        const [x, y, z] = [i ? b + apart : 0, j ? b + apart : 0, k ? a + apart : 0]
        const [w, d, h] = [i ? a : b, j ? a : b, k ? b : a]
        const tone = 'dbca'[i + j + 1 - k]!
        const face = (...spots: Point[]) => `${path(...spots)}Z`
        const top = face(at(x, y, z + h), at(x + w, y, z + h), at(x + w, y + d, z + h), at(x, y + d, z + h))
        const near = face(at(x, y + d, z + h), at(x + w, y + d, z + h), at(x + w, y + d, z), at(x, y + d, z))
        const side = face(at(x + w, y, z + h), at(x + w, y + d, z + h), at(x + w, y + d, z), at(x + w, y, z))
        return <g key={`${i}${j}${k}`}><path class={`cell share ${tone}`} d={top + near + side} /><path class="shade" d={near} /><path class="shade deep" d={side} /><path class="lines thin" d={top + near + side} /></g>
      })}
    </>
  )
}

/** Циферблат с m делениями от нуля. Стрелка прошла n делений, step: шагает по столько, и след шагов виден хордами, а надпись стоит в углу. from и go: дуга от деления from на go вперёд или, с минусом, назад. */
export function Dial({ v, hold, names, onRest }: ModelProps) {
  const { m = 12, n = 0, step, from = 0, go = step === undefined ? Math.max(0, n) : 0 } = v
  const [middle, r]: [Point, number] = [[MID, hold.slider ? 98 : 112], hold.slider ? 72 : 82]
  const angle = (k: number) => 90 - k * 360 / m
  const at = (k: number, far = r) => toward(middle, angle(k), far)
  const now = ((n % m) + m) % m
  /** Дуга без полных кругов. Ровно круг рисуется почти целым: у замкнутой дуги нет направления. */
  const way = go === 0 ? 0 : go % m || Math.sign(go) * (m - 0.02)
  const visited = step === undefined ? [] : count(Math.round(Math.abs(n / step)) + 1).map((i) => i * step)
  /** Хорды идут через середину, поэтому надпись уходит в угол. */
  const side = step !== undefined
  return (
    <>
      <circle class="g-line" cx={middle[0]} cy={middle[1]} r={r} />
      {way !== 0 && <path class="fits" fill="none" d={`M${at(from).join(' ')}A${r} ${r} 0 ${Math.abs(way) * 2 > m ? 1 : 0} ${way > 0 ? 1 : 0} ${at(from + way).join(' ')}`} />}
      {from !== 0 && <circle class="weight" cx={at(from)[0]} cy={at(from)[1]} r="5" />}
      {visited.length > 1 && <path class="jump" fill="none" d={path(...visited.map((k) => at(k)))} />}
      {count(m).map((k) => <g key={k}><circle class={visited.some((s) => ((s % m) + m) % m === k) ? 'weight' : 'g-dot small'} cx={at(k)[0]} cy={at(k)[1]} r={visited.length ? 5 : 3} />{k !== now && <Text x={at(k, r + 17)[0]} y={at(k, r + 17)[1] + 5} class="mini">{k}</Text>}</g>)}
      <circle class="start" cx={at(now)[0]} cy={at(now)[1]} r="7" />
      <Text x={at(now, r + 20)[0]} y={at(now, r + 20)[1] + 7} class="hot">{now}</Text>
      {names.top && <Text x={side ? 22 : MID} y={side ? 34 : middle[1] - 2} class="tag" anchor={side ? 'start' : 'middle'}>{names.top}</Text>}
      {names.bottom && <Text x={side ? 22 : MID} y={side ? 56 : middle[1] + 20} anchor={side ? 'start' : 'middle'}>{names.bottom}</Text>}
      <Grip x={at(now)[0]} y={at(now)[1]} pulls={[[hold.n, (x, y) => ((90 - heading(middle, [x, y]) + 360) % 360) * m / 360]]} onRest={onRest} />
    </>
  )
}

/** Полоска длины total: слева p кусков по a, за ними кусков по b, сколько войдёт. Что не закрылось, пусто. */
export function Pay({ v, hold, onRest }: ModelProps) {
  const { total = 41, a = 5, b = 3, p = 0 } = v
  const u = 291 / total
  const rest = total - a * p
  const q = Math.max(0, Math.floor(rest / b))
  const hole = rest - q * b
  const block = (x: number, wide: number, tone: string, key: string) => <g key={key}><rect class={`cell share ${tone}`} x={22 + x * u} y="76" width={wide * u} height="54" rx="5" />{wide * u > 17 && <Text x={22 + (x + wide / 2) * u} y={109} class="tag">{wide}</Text>}</g>
  return (
    <>
      <rect class="hole cell" x="22" y="76" width="291" height="54" rx="5" />
      {count(p).map((i) => block(i * a, a, 'a', `a${i}`))}
      {count(q).map((i) => block(a * p + i * b, b, 'c', `b${i}`))}
      <Text x={22} y={50} anchor="start">{`${p} по ${a}`}</Text><Text x={313} y={50} anchor="end">{`${q} по ${b}`}</Text>
      {hole > 0 && <Text x={313 - hole * u / 2} y={158} class="hot">{hole}</Text>}
      <Grip x={22 + a * p * u} y={130} pulls={[[hold.p, (px) => (px - 22) / u / a]]} onRest={onRest} />
    </>
  )
}

/** Два круга: left только в первом, both в обоих, right только во втором, out снаружи. Каждый человек это точка. */
export function Venn({ v, names, hold }: ModelProps) {
  const { left = 5, both = 3, right = 4, out = 0 } = v
  const y = hold.slider ? 104 : 116
  const [r, a, b] = [74, MID - 42, MID + 42]
  const spots = count(20).flatMap((i) => count(10).map((j): Point => [MID + (i - 9.5) * 15 + (j % 2 ? 7.5 : 0), y + (j - 4.5) * 14]))
  const inside = ([px, py]: Point, cx: number, off: number) => Math.hypot(px - cx, py - y) < r + off
  const take = (n: number, fit: (p: Point) => boolean, cx: number) => spots.filter(fit).sort((p, q) => Math.hypot(p[0] - cx, p[1] - y) - Math.hypot(q[0] - cx, q[1] - y)).slice(0, n)
  const dots = (list: Point[], tone: string) => list.map(([px, py]) => <circle key={`${px} ${py}`} class={tone} cx={px} cy={py} r="4.6" />)
  return (
    <>
      <circle class="share a soft" cx={a} cy={y} r={r} /><circle class="share c soft" cx={b} cy={y} r={r} />
      <circle class="g-line" cx={a} cy={y} r={r} /><circle class="g-line" cx={b} cy={y} r={r} />
      {dots(take(left, (p) => inside(p, a, -9) && !inside(p, b, 8), a - 34), 'g-dot rose')}
      {dots(take(right, (p) => inside(p, b, -9) && !inside(p, a, 8), b + 34), 'g-dot clay')}
      {dots(take(both, (p) => inside(p, a, -7) && inside(p, b, -7), MID), 'g-dot')}
      {dots(count(out).map((i): Point => [i % 2 ? 318 - Math.floor(i / 4) * 14 : 17 + Math.floor(i / 4) * 14, y + (i % 4 < 2 ? 66 : 50)]), 'g-dot dim')}
      <Text x={a - 30} y={y - r - 8} class="tag">{names.a}</Text><Text x={b + 30} y={y - r - 8} class="tag">{names.b}</Text>
    </>
  )
}

/** Точки данных p1, p2, … на линии от x0 до x1. half: 1 отмечает середину ряда, mean: 1 среднее, band: полоса такой ширины в обе стороны от среднего. */
export function Marks({ v, hold, onRest }: ModelProps) {
  const { x0 = 0, x1 = 20 } = v
  const keys = Object.keys(v).filter((key) => /^p\d$/.test(key)).sort()
  const at = (n: number) => 22 + (n - x0) / (x1 - x0) * 291
  const y = 128
  const sorted = keys.map((key) => v[key]!).sort((a, b) => a - b)
  const middle = (sorted[Math.floor((sorted.length - 1) / 2)]! + sorted[Math.floor(sorted.length / 2)]!) / 2
  const mean = sorted.reduce((s, n) => s + n, 0) / sorted.length
  /** Одинаковые числа встают друг на друга. */
  const level = (i: number) => keys.slice(0, i).filter((key) => v[key] === v[keys[i]!]).length
  const step = x1 - x0 > 40 ? 10 : x1 - x0 > 16 ? 5 : 1
  return (
    <>
      {v.band !== undefined && <rect class="share b" x={at(Math.max(x0, mean - v.band))} y={y - 74} width={at(Math.min(x1, mean + v.band)) - at(Math.max(x0, mean - v.band))} height="74" rx="4" />}
      <path class="axis" d={`M8 ${y}H327`} />
      {count(x1 - x0 + 1).map((i) => i + x0).filter((n) => x1 - x0 <= 40 || n % 5 === 0).map((n) => <path key={n} class={(n - x0) % step === 0 ? 'tick big' : 'tick'} d={`M${at(n)} ${y}v${(n - x0) % step === 0 ? 9 : 5}`} />)}
      {count(Math.floor((x1 - x0) / step) + 1).map((i) => x0 + i * step).map((n) => <Text key={n} x={at(n)} y={y + 25} class="mini">{show(n)}</Text>)}
      {keys.map((key, i) => !hold[key] && <circle key={key} class="weight" cx={at(v[key]!)} cy={y - 12 - level(i) * 19} r="8.5" />)}
      {v.half === 1 && <><path class="cut" d={`M${at(middle)} ${y - 62}V${y}`} /><Text x={at(middle)} y={y - 70} class="hot">{show(tidy(middle))}</Text></>}
      {v.mean === 1 && <><path class="share c" d={`M${at(mean)} ${y + 32}l9 16h-18Z`} /><Text x={at(mean)} y={y + 68} class="tag">{show(Math.round(mean * 100) / 100)}</Text></>}
      {keys.map((key, i) => <Grip key={key} x={at(v[key]!)} y={y - 12 - level(i) * 19} pulls={[[hold[key], (px) => x0 + (px - 22) / 291 * (x1 - x0)]]} onRest={onRest} />)}
    </>
  )
}

/** Таблица двух костей. Горят клетки, где сумма равна s, или где хотя бы на одной кости выпало any. */
export function Dice({ v }: ModelProps) {
  const { s, any } = v
  const [size, left, top] = [27, MID - 3 * 27 + 12, 32]
  const lit = (i: number, j: number) => (s !== undefined && i + j === s) || (any !== undefined && (i === any || j === any))
  const six = count(6).map((i) => i + 1)
  return (
    <>
      {six.map((i) => <g key={i}><Text x={left + (i - 0.5) * size} y={top - 9} class="tag">{i}</Text><Text x={left - 15} y={top + (i - 0.5) * size + 6} class="tag">{i}</Text></g>)}
      {six.flatMap((i) => six.map((j) => (
        <g key={`${i}${j}`}><rect class={`cell share ${lit(i, j) ? 'c' : 'b'}`} x={left + (i - 1) * size} y={top + (j - 1) * size} width={size} height={size} rx="5" />
          {s !== undefined && <Text x={left + (i - 0.5) * size} y={top + (j - 0.5) * size + 5} class={lit(i, j) ? 'mini ink' : 'mini'}>{i + j}</Text>}</g>
      )))}
    </>
  )
}
