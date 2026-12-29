import { show } from '../engine/expr'
import { count, Grip, MID, Text, tidy, type ModelProps } from './grip'

/** Живые картинки для графиков, рядов, углов и кругов. */

export type Point = [number, number]
export const path = (...points: Point[]) => `M${points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}`
/** 0 вправо, 90 вверх. */
export const toward = ([x, y]: Point, angle: number, far: number): Point => [x + far * Math.cos(angle * Math.PI / 180), y - far * Math.sin(angle * Math.PI / 180)]
const degrees = (dx: number, dy: number) => Math.atan2(dy, dx) * 180 / Math.PI
export const wedge = (at: Point, from: number, to: number, r: number) => {
  const [a, b] = [toward(at, from, r), toward(at, to, r)]
  return `${path(at, a)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 0 ${b[0].toFixed(1)} ${b[1].toFixed(1)}Z`
}

/**
 * Поле с осями. k и b: прямая, k2 и b2 вторая, stairs рисует ступеньки наклона, x: точка на прямой.
 * mx и my: одна точка вместо линии, её возят по клеткам. p и q: вершина параболы, half: две точки на одной высоте по сторонам от неё, aimx и aimy: куда её нужно привести.
 * over: кривая y = over/x, а x на ней показывает прямоугольник x на y. root: 1 кривая √x, cube: 1 кривая x³. gap: на линии при таком x нет точки.
 */
export function Plot({ v, hold, onRest }: ModelProps) {
  const { x0 = -7, x1 = 7, y0 = -5, y1 = 5, k = 0, b = 0, p, q = 0, grip = 1 } = v
  const cell = Math.min(303 / (x1 - x0), 200 / (y1 - y0))
  const [ox, oy] = [MID - (x0 + x1) / 2 * cell, 110 + (y0 + y1) / 2 * cell]
  const at = (x: number, y: number): Point => [ox + x * cell, oy - y * cell]
  const { over } = v
  const f = (x: number) => (over !== undefined ? over / x : v.root ? Math.sqrt(x) : v.cube ? x ** 3 : p === undefined ? k * x + b : (x - p) ** 2 + q)
  const fine = (from: number, to: number) => count(81).map((i) => from + (to - from) * i / 80)
  const xs = p !== undefined ? count(81).map((i) => p - 4 + i / 10) : v.root ? fine(0, x1).map((x) => x * x / x1) : v.cube ? fine(Math.max(x0, -3), Math.min(x1, 3)) : [x0, x1]
  const line = (g: (x: number) => number) => path(...xs.map((x) => at(x, g(x))))
  const [left, top] = at(x0, y1)
  const [right, bottom] = at(x1, y0)
  const gap = cell < 27 ? 2 : 1
  const named = (from: number, to: number) => count(to - from + 1).map((i) => from + i).filter((n) => n !== 0 && n % gap === 0)
  const { half, x } = v
  return (
    <>
      <clipPath id="field"><rect x={left} y={top} width={right - left} height={bottom - top} /></clipPath>
      <path class="mesh" d={count(x1 - x0 + 1).map((i) => path(at(x0 + i, y0), at(x0 + i, y1))).join('') + count(y1 - y0 + 1).map((i) => path(at(x0, y0 + i), at(x1, y0 + i))).join('')} />
      <path class="axis" d={path(at(x0, 0), at(x1, 0)) + path(at(0, y0), at(0, y1))} />
      {named(x0, x1).map((n) => <Text key={n} x={at(n, 0)[0]} y={oy + 17} class="mini">{show(n)}</Text>)}
      {named(y0, y1).map((n) => <Text key={n} x={ox - 6} y={at(0, n)[1] + 5} anchor="end" class="mini">{show(n)}</Text>)}
      <g clip-path="url(#field)">
        {v.stairs !== undefined && count(v.stairs).map((i) => <path key={i} class="jump two" d={path(at(i, f(i)), at(i + 1, f(i)), at(i + 1, f(i + 1)))} />)}
        {v.k2 !== undefined && <path class="curve two" d={line((n) => v.k2! * n + (v.b2 ?? 0))} />}
        {over !== undefined && x !== undefined && <path class="share a" d={`${path(at(0, 0), at(x, 0), at(x, f(x)), at(0, f(x)))}Z`} />}
        {over !== undefined ? [1, -1].map((side) => <path key={side} class="curve" d={path(...fine(0.08, 1).map((share) => { const far = side * share * share * Math.max(-x0, x1); return at(far, f(far)) }))} />)
          : v.mx === undefined && <path class="curve" d={line(f)} />}
      </g>
      {v.gap !== undefined && <circle class="open" cx={at(v.gap, 0)[0]} cy={at(0, f(v.gap))[1]} r="7" />}
      {v.aimx !== undefined && <circle class="hole" cx={at(v.aimx, 0)[0]} cy={at(0, v.aimy ?? 0)[1]} r="13" />}
      {half !== undefined && p !== undefined && (
        <><path class="cut" d={path(at(p - half, f(p - half)), at(p + half, f(p + half)))} /><circle class="start" cx={at(p - half, 0)[0]} cy={at(0, f(p - half))[1]} r="7" /></>
      )}
      {x !== undefined && <><path class="hole" d={path(at(x, 0), at(x, f(x)), at(0, f(x)))} />{!hold.x && <circle class="start" cx={at(x, 0)[0]} cy={at(0, f(x))[1]} r="7" />}</>}
      {v.mx !== undefined && v.my !== undefined && (
        <><path class="cut" fill="none" d={path(at(v.mx, 0), at(v.mx, v.my), at(0, v.my))} />
          <Grip x={at(v.mx, 0)[0]} y={at(0, v.my)[1]} pulls={[[hold.mx, (px) => (px - ox) / cell], [hold.my, (_, py) => (oy - py) / cell]]} onRest={onRest} /></>
      )}
      <Grip x={at(grip, 0)[0]} y={at(0, f(grip))[1]} pulls={[[hold.k, (_, py) => ((oy - py) / cell - b) / grip]]} onRest={onRest} />
      <Grip x={ox} y={at(0, b)[1]} pulls={[[hold.b, (_, py) => (oy - py) / cell]]} onRest={onRest} />
      <Grip x={at(x ?? 0, 0)[0]} y={at(0, f(x ?? 0))[1]} pulls={[[hold.x, (px) => (px - ox) / cell]]} onRest={onRest} />
      <Grip x={at(p ?? 0, 0)[0]} y={at(0, q)[1]} pulls={[[hold.p, (px) => (px - ox) / cell], [hold.q, (_, py) => (oy - py) / cell]]} onRest={onRest} />
      <Grip x={at((p ?? 0) + (half ?? 0), 0)[0]} y={at(0, f((p ?? 0) + (half ?? 0)))[1]} pulls={[[hold.half, (px) => (px - ox) / cell - (p ?? 0)]]} onRest={onRest} />
      {/* Дырка видна и тогда, когда на ней стоит палец. */}
      {v.gap !== undefined && x === v.gap && <circle class="open" cx={at(v.gap, 0)[0]} cy={at(0, f(v.gap))[1]} r="6" pointer-events="none" />}
    </>
  )
}

/** Два чека: a квадратов и b кружков в каждом. gone первых предметов убраны из обоих. */
export function Pairs({ v, names }: ModelProps) {
  const { a = 2, b = 3, c = 2, d = 1, gone = 0 } = v
  const row = (y: number, squares: number, circles: number, total?: string) => (
    <>
      {count(squares + circles).map((i) => (
        <g key={i} class={i < gone ? 'gone' : ''}>
          {i < squares ? <rect class="cell share a" x={14 + i * 42} y={y - 18} width="36" height="36" rx="8" /> : <circle class="cell share c" cx={32 + i * 42} cy={y} r="18" />}
          <Text x={32 + i * 42} y={y + 6} class="tag">{i < squares ? names.a ?? 'x' : names.b ?? 'y'}</Text>
        </g>
      ))}
      <Text x={326} y={y + 7} anchor="end" class="hot">{total}</Text>
    </>
  )
  return <>{row(56, a, b, names.top)}{row(136, c, d, names.bottom)}</>
}

/** Лестница из n столбиков: первый a, каждый следующий выше на d. away: рядом такая же, перевёрнутая, и она подъезжает. */
export function Stairs({ v, hold, onRest }: ModelProps) {
  const { a = 1, d = 1, n = 5, mn = n, away } = v
  const last = a + (mn - 1) * d
  const cell = Math.min((away === undefined ? 290 : 150) / mn, (hold.slider ? 176 : 200) / (away === undefined ? last : last + a))
  const wide = away === undefined ? Math.min(290 / mn, 44) : cell
  const shift = (away ?? 0) * cell / 2
  const [x, bottom] = [MID - mn * wide / 2, hold.slider ? 190 : 214]
  const column = (i: number, from: number, tall: number, name: string, dx: number) => (
    <g key={`${name}${i}`}><rect class={`cell share ${name}`} x={x + i * wide + dx} y={bottom - (from + tall) * cell} width={wide} height={tall * cell} />
      <path class="lines" d={count(tall - 1).map((j) => `M${x + i * wide + dx} ${bottom - (from + j + 1) * cell}h${wide}`).join('')} /></g>
  )
  return (
    <>
      {count(n).map((i) => column(i, 0, a + i * d, 'a', -shift))}
      {away !== undefined && count(n).map((i) => column(i, a + i * d, last - i * d, 'c', shift))}
      <Grip x={x + n * wide} y={bottom - (a + (n - 1) * d) * cell} pulls={[[hold.n, (px) => (px - x) / wide]]} onRest={onRest} />
    </>
  )
}

/** Квадрат, в котором каждый раз закрашивают половину остатка. */
export function Halves({ v }: ModelProps) {
  const { n = 1 } = v
  const size = 184
  let [x, y, w, h] = [MID - size / 2, 8, size, size]
  const parts = count(n).map((i) => {
    const part = i % 2 ? { x, y, w, h: h / 2 } : { x, y, w: w / 2, h }
    if (i % 2) { y += h / 2; h /= 2 } else { x += w / 2; w /= 2 }
    return part
  })
  return (
    <>
      <rect class="empty" x={MID - size / 2} y={8} width={size} height={size} /><rect class="hole" x={MID - size / 2} y={8} width={size} height={size} />
      {parts.map((part, i) => (
        <g key={i}><rect class={`cell share ${i % 2 ? 'c' : 'a'}`} x={part.x} y={part.y} width={part.w} height={part.h} />{i < 4 && <Text x={part.x + part.w / 2} y={part.y + part.h / 2 + 6} class="tag">{`1/${2 ** (i + 1)}`}</Text>}</g>
      ))}
    </>
  )
}

/** Треугольник с нижними углами A и B, и те же углы ещё раз у верхней вершины, вдоль линии, параллельной низу. */
export function Corners({ v, hold, onRest }: ModelProps) {
  const { A = 60, B = 60 } = v
  const [bottom, long] = [204, 178]
  const [ta, tb] = [Math.tan(A * Math.PI / 180), Math.tan(B * Math.PI / 180)]
  const high = long / (1 / ta + 1 / tb)
  const a: Point = [MID - long / 2, bottom]
  const b: Point = [a[0] + long, bottom]
  const top: Point = [a[0] + high / ta, bottom - high]
  const c = 180 - A - B
  const [cx, cy] = toward(top, 180 + A + c / 2, 58)
  const beside = (from: number, to: number) => toward(top, (from + to) / 2, 52)
  return (
    <>
      <path class="hole" d={path([14, top[1]], [321, top[1]])} />
      <path class="share a" d={wedge(a, 0, A, 38) + wedge(top, 180, 180 + A, 38)} />
      <path class="share c" d={wedge(b, 180 - B, 180, 38) + wedge(top, 360 - B, 360, 38)} />
      <path class="share b" d={wedge(top, 180 + A, 360 - B, 38)} />
      <path class="outline" d={`${path(a, top, b)}Z`} />
      <Text x={a[0] - 8} y={bottom + 4} anchor="end" class="tag">{A}°</Text><Text x={b[0] + 8} y={bottom + 4} anchor="start" class="tag">{B}°</Text>
      <Text x={cx} y={cy + 6} class="hot">{c}°</Text>
      <Text x={beside(180, 180 + A)[0] - 6} y={beside(180, 180 + A)[1] + 6} anchor="end">{A}°</Text><Text x={beside(360 - B, 360)[0] + 6} y={beside(360 - B, 360)[1] + 6} anchor="start">{B}°</Text>
      <Grip x={top[0]} y={top[1]} pulls={[[hold.A, (x, y) => degrees(x - a[0], bottom - y)], [hold.B, (x, y) => degrees(b[0] - x, bottom - y)]]} onRest={onRest} />
    </>
  )
}

/** Фигура с n одинаковыми сторонами, разрезанная из одного угла на треугольники. */
export function Fan({ v }: ModelProps) {
  const { n = 5 } = v
  const at = (i: number) => toward([MID, 102], 90 + i * 360 / n, 92)
  return (
    <>
      {count(n - 2).map((i) => <path key={i} class={`cell share ${'abc'[i % 3]}`} d={`${path(at(0), at(i + 1), at(i + 2))}Z`} />)}
      <path class="outline" d={`${path(...count(n).map(at))}Z`} />
      {count(n - 2).map((i) => { const [p, q, r] = [at(0), at(i + 1), at(i + 2)]; return n < 9 && <Text key={i} x={(p[0] + 1.6 * q[0] + 1.6 * r[0]) / 4.2} y={(p[1] + 1.6 * q[1] + 1.6 * r[1]) / 4.2 + 6} class="tag">{i + 1}</Text> })}
    </>
  )
}

/** Колесо катится по линейке, на которой отложены его поперечники. turn: двенадцатые доли оборота. */
export function Wheel({ v, hold, onRest }: ModelProps) {
  const { turn = 0 } = v
  const [r, start, ground] = [34, 56, 150]
  const cx = start + turn / 12 * 2 * Math.PI * r
  const [mx, my] = [cx - r * Math.sin(turn * Math.PI / 6), ground - r + r * Math.cos(turn * Math.PI / 6)]
  return (
    <>
      <path class="axis" d={`M8 ${ground}H327`} />
      {count(3).map((i) => <g key={i}><rect class={`cell share ${i % 2 ? 'b' : 'a'}`} x={start + i * 2 * r} y={ground + 14} width={2 * r} height="26" /><Text x={start + (i * 2 + 1) * r} y={ground + 33} class="tag">{i + 1}</Text></g>)}
      <circle class="outline" cx={cx} cy={ground - r} r={r} />
      <path class="hole" d={`M${cx - r} ${ground - r}h${2 * r}`} />
      <path class="fits" d={`M${start} ${ground}H${cx}`} />
      <path class="cut" d={`M${cx} ${ground - r}L${mx} ${my}M${start} ${ground - 6}v58M${cx} ${ground}v52`} /><circle class="weight" cx={mx} cy={my} r="6" />
      <Grip x={cx} y={ground - r} pulls={[[hold.turn, (px) => (px - start) / (2 * Math.PI * r) * 12]]} onRest={onRest} />
    </>
  )
}

/** Круг, разрезанный на n кусков, и те же куски, уложенные в ряд. */
export function Slices({ v }: ModelProps) {
  const { n = 4 } = v
  const [r, half] = [54, 180 / n]
  const at: Point = [MID, 62]
  const [dx, dy] = [r * Math.sin(half * Math.PI / 180), r * Math.cos(half * Math.PI / 180)]
  const [left, low] = [MID - (n - 1) * dx / 2, 194]
  return (
    <>
      {count(n).map((i) => <path key={i} class={`cell share ${i % 2 ? 'c' : 'a'}`} d={wedge(at, i * 2 * half, (i + 1) * 2 * half, r)} />)}
      {count(n).map((i) => <path key={-i - 1} class={`cell share ${i % 2 ? 'c' : 'a'}`} d={i % 2 ? wedge([left + i * dx, low - dy], 270 - half, 270 + half, r) : wedge([left + i * dx, low], 90 - half, 90 + half, r)} />)}
      <Text x={left - dx - 10} y={low - r / 2 + 6} anchor="end" class="hot">r</Text><Text x={left + n * dx + 8} y={low + 2} anchor="start" class="hot">πr</Text>
    </>
  )
}

/** Треугольник с прямым углом, увеличенный в k раз. mesh показывает внутри маленькие копии, angle рисует угол α. */
export function Grow({ v, hold, names, onRest }: ModelProps) {
  const { w = 4, h = 3, k = 1, mk = k } = v
  const u = Math.min(236 / (mk * w), 172 / (mk * h))
  const [x, bottom] = [MID - mk * w * u / 2, 196]
  const at = (i: number, j: number): Point => [x + i * w * u, bottom - j * h * u]
  const lean = 180 - degrees(w, h)
  const [ax, ay] = toward(at(k, 0), (lean + 180) / 2, Math.min(50, k * w * u * 0.5))
  return (
    <>
      <path class="share a" d={`${path(at(0, 0), at(0, k), at(k, 0))}Z`} />
      {v.mesh !== undefined && <><path class="share c" d={`${path(at(0, 0), at(0, 1), at(1, 0))}Z`} /><path class="lines" d={count(k - 1).map((i) => path(at(0, i + 1), at(k - i - 1, i + 1)) + path(at(i + 1, 0), at(i + 1, k - i - 1)) + path(at(i + 1, 0), at(0, i + 1))).join('')} /></>}
      <path class="outline" d={`${path(at(0, 0), at(0, k), at(k, 0))}Z`} />
      <path class="axis" d={`M${x + 12} ${bottom}v-12h-12`} />
      {v.angle !== undefined && <><path class="cut" d={wedge(at(k, 0), lean, 180, 24)} fill="none" /><Text x={ax} y={ay + 5} class="tag">α</Text></>}
      <Text x={x + k * w * u / 2} y={bottom + 23} class="tag">{names.w}</Text><Text x={x - 10} y={bottom - k * h * u / 2 + 6} anchor="end" class="hot">{names.h}</Text>
      <Text x={x + k * w * u / 2 + 12} y={bottom - k * h * u / 2 - 8} anchor="start" class="tag">{names.d}</Text>
      <Grip x={x} y={bottom - k * h * u} pulls={[[hold.k, (_, y) => (bottom - y) / (h * u)]]} onRest={onRest} />
    </>
  )
}

/** Коробка w × d × h из маленьких кубиков, с одним k это куб. */
export function Cubes({ v, hold }: ModelProps) {
  const { k = 1, w = k, d = k, h = k } = v
  // Под ползунком коробке остаётся меньше места, и она не меняет размер кубика, пока её тянут.
  const u = Math.min(21, (hold.slider ? 176 : 206) / ((w + d) / 2 + (v.mh ?? h)))
  const [ex, ey] = [u * Math.cos(Math.PI / 6), u / 2]
  const middle = hold.slider ? 100 : 110
  const top: Point = v.w === undefined ? [MID, 100 - k * u] : [MID + (d - w) * ex / 2, middle + ((v.mh ?? h) / 2 - h) * u - (w + d) * ey / 2]
  const face = (from: Point, one: Point, two: Point, a: number, b: number, name: string) => {
    const p = (i: number, j: number): Point => [from[0] + i * one[0] + j * two[0], from[1] + i * one[1] + j * two[1]]
    return <><path class={`share ${name}`} d={`${path(p(0, 0), p(a, 0), p(a, b), p(0, b))}Z`} /><path class="lines" d={count(a + 1).map((i) => path(p(i, 0), p(i, b))).join('') + count(b + 1).map((i) => path(p(0, i), p(a, i))).join('')} /></>
  }
  return (
    <>
      {face(top, [ex, ey], [-ex, ey], w, d, 'c')}
      {face([top[0] - d * ex, top[1] + d * ey], [ex, ey], [0, u], w, h, 'a')}
      {face([top[0] + (w - d) * ex, top[1] + (w + d) * ey], [ex, -ey], [0, u], d, h, 'b')}
    </>
  )
}

/** Палка на шарнире: угол angle, её конец на высоте, которую подписывает содержание. */
export function Swing({ v, hold, names, onRest }: ModelProps) {
  const { angle = 45 } = v
  const [pivot, long]: [Point, number] = [[262, 200], 172]
  const end = toward(pivot, 180 - angle, long)
  const [ax, ay] = toward(pivot, 180 - angle / 2, 62)
  const [far, near] = [toward(pivot, 90, long), toward(pivot, 180, long)]
  return (
    <>
      <path class="axis" d={`M20 ${pivot[1]}H315`} />
      <path class="hole" d={`M${far[0]} ${far[1]}A${long} ${long} 0 0 0 ${near[0]} ${near[1]}`} />
      <path class="share a" d={`${path(end, [end[0], pivot[1]], pivot)}Z`} />
      <path class="cut" d={path(end, [end[0], pivot[1]])} /><path class="outline" d={path(end, pivot)} />
      <path class="axis" d={wedge(pivot, 180 - angle, 180, 30)} />
      <Text x={ax} y={ay + 6} class="tag">{tidy(angle)}°</Text>
      <Text x={end[0] - 14} y={(end[1] + pivot[1]) / 2 + 6} anchor="end" class="hot">{names.h}</Text>
      <Text x={(end[0] + pivot[0]) / 2 + 12} y={(end[1] + pivot[1]) / 2 - 10} anchor="start" class="tag">{names.d}</Text>
      <Grip x={end[0]} y={end[1]} pulls={[[hold.angle, (x, y) => degrees(pivot[0] - x, pivot[1] - y)]]} onRest={onRest} />
    </>
  )
}
