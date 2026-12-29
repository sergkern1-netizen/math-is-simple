import { B, C, chance, G, Light, line, many, N, P, polar, type Point, type SceneShape } from './kit'
import { ground, Man } from './places'

/** Наука: приборы, опыты и чертежи, где длины, углы и равновесие настоящие. */

const deg = (rad: number) => rad * 180 / Math.PI
const between = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
/** Цветок, который циркуль рисует, не меняя раствора: дуги того же радиуса через центр. */
const daisy = (x: number, y: number, r: number) => many(6, (i) => { const [a, b] = polar(x, y, r, 90 + i * 60).map((n) => n.toFixed(1)); return `M${x} ${y}A${r} ${r} 0 0 1 ${a} ${b}A${r} ${r} 0 0 1 ${x} ${y}Z` }).join('')

/** Спиральная галактика под углом. */
export const galaxy: SceneShape = () => {
  const next = chance('галактика')
  const at = (r: number, a: number): Point => { const [x, y] = polar(0, 0, r, a); return [168 + x * 0.95 + y * 0.13, 95 - x * 0.31 + y * 0.4] }
  const [reach, turn] = [(t: number) => 17 * Math.exp(t * 2.1), 400]
  const arm = (shift: number, wide: number) => `${line(...many(61, (i) => at(reach(i / 60), shift + i / 60 * turn)), ...many(61, (i) => { const t = 1 - i / 60; return at(reach(t) * (1 - wide * Math.sin(Math.PI * t) ** 0.8), shift + t * turn) }))}Z`
  return (
    <>
      <P c="md" d={`${line(...many(72, (i) => at(144, i * 5)))}Z`} o={0.5} />
      {[90, 270].map((a) => <P key={a} c="bd" d={arm(a, 0.2)} o={0.8} />)}{[0, 180].map((a) => <P key={a} c="wm" d={arm(a, 0.34)} o={0.85} />)}
      {many(56, (i) => { const r = 40 + next() * 96; const t = Math.log(r / 17) / 2.1; const [x, y] = at(r * (0.76 + next() * 0.24), (i % 2) * 180 + t * turn); return <C key={i} x={x} y={y} r={0.7 + next() * 1.1} c="pl" /> })}
      <Light x={168} y={95} r={50} /><P c="pl" d={`${line(...many(36, (i) => at(17, i * 10)))}Z`} />
    </>
  )
}
/** Ядро и электроны на орбитах; note: подпись под рисунком. */
export const atom: SceneShape = ({ note }) => {
  const y = note ? 78 : 95
  const r = note ? 84 : 98
  return (
    <>
      <Light x={168} y={y} r={48} />
      {[0, 60, 120].map((turn, i) => { const t = [0.62, 2.5, 5.6][i]!; return <g key={turn} transform={`rotate(${turn} 168 ${y})`}><ellipse class="ln" cx="168" cy={y} rx={r} ry={r * 0.36} /><C x={168 + r * Math.cos(t)} y={y + r * 0.36 * Math.sin(t)} r={6} c="pl" /></g> })}
      {many(7, (i) => { const [a, b] = i < 6 ? polar(168, y, 10.5, i * 60 + 20) : [168, y]; return <C key={i} x={a} y={b} r={6.8} c={i % 2 ? 'wm' : 'hot'} /> })}
      {note && <N x={168} y={174} w={250} size={24}>{note}</N>}
    </>
  )
}
/** Микроскоп сбоку: труба, дуга, столик, зеркальце. */
export const microscope: SceneShape = () => (
  <>
    <P c="md" d="M112 176V170Q112 162 122 162H214Q224 162 224 170V176Z" /><P c="bd" d="M178 162L185 132H199L208 162Z" />
    <G x={192} y={133} turn={18} k={0.88}>
      <P c="bd" d="M-34 -104H-14Q18 -94 18 -50Q18 -14 6 8L-8 2Q2 -18 2 -48Q2 -76 -18 -84H-34Z" />
      <B x={-54} y={-143} w={20} h={8} r={2} c="wm" /><B x={-51} y={-135} w={14} h={14} c="dk" /><B x={-57} y={-121} w={26} h={62} r={2} c="wm" /><P c="th" d="M-57 -108H-31M-57 -72H-31" />
      <P c="md" d="M-55 -59H-33L-37 -50H-51Z" /><B x={-50} y={-50} w={12} h={15} c="pl" /><P c="wm" d="M-48 -35H-40L-42 -28H-46Z" />
      <B x={-82} y={-19} w={84} h={7} r={2} c="md" /><B x={-60} y={-23} w={34} h={4} c="pl" />
      <P d="M-6 2L-44 10" /><ellipse class="pl" cx="-44" cy="10" rx="15" ry="4.5" transform="rotate(-24 -44 10)" />
      <C x={12} y={-50} r={8} c="wm" /><C x={0} y={0} r={6} c="wm" />
    </G>
    <P c="th" d="M60 176H276" />
  </>
)
/** Ферма железного моста: одни равносторонние треугольники. */
export const truss: SceneShape = () => {
  const [side, low] = [72, 120]
  const high = low - side * Math.sqrt(3) / 2
  const [bottom, top] = [many(5, (i): Point => [24 + i * side, low]), many(4, (i): Point => [60 + i * side, high])]
  return (
    <>
      <B x={8} y={132} w={32} h={42} c="md" /><B x={296} y={132} w={32} h={42} c="md" /><P c="th" d="M8 146H40M8 160H40M296 146H328M296 160H328M24 132v14M16 146v14M32 146v14M312 132v14M304 146v14M320 146v14" />
      <P c="hot" d={`${line(top[1]!, bottom[2]!, bottom[1]!)}Z`} o={0.55} />
      <P c="thick" d={line(...many(9, (i) => (i % 2 ? top[(i - 1) / 2]! : bottom[i / 2]!))) + line(top[0]!, top[3]!)} />
      <B x={6} y={low - 1} w={324} h={11} r={2} c="bd" />
      {[...top, ...bottom].map(([x, y]) => <g key={`${x}/${y}`}><C x={x} y={y} r={7} c="wm" /><C x={x} y={y} r={2} /></g>)}
      <P c="th" d="M60 158q9 -6 18 0t18 0t18 0t18 0t18 0M168 172q9 -6 18 0t18 0t18 0t18 0t18 0" />
    </>
  )
}
/** Круглое окно собора: двенадцать лепестков, внутри цветок циркуля. */
export const rose: SceneShape = () => {
  const cut = (r: number, a: number) => polar(168, 95, r, a).map((n) => n.toFixed(2)).join(' ')
  const [far, half] = [61, 12.8]
  const cap = far * Math.sin(half * Math.PI / 180)
  const edge = far * Math.cos(half * Math.PI / 180)
  return (
    <>
      <Light x={168} y={95} r={112} /><C x={168} y={95} r={88} c="md" /><C x={168} y={95} r={82} c="dk" />
      {many(12, (i) => <P key={i} c={i % 2 ? 'bd' : 'wm'} d={`M${cut(35, i * 30 - half)}L${cut(edge, i * 30 - half)}A${cap} ${cap} 0 0 0 ${cut(edge, i * 30 + half)}L${cut(35, i * 30 + half)}A35 35 0 0 1 ${cut(35, i * 30 - half)}Z`} />)}
      {many(12, (i) => { const [x, y] = polar(168, 95, 73.5, i * 30 + 15); return <C key={i} x={x} y={y} r={5.4} c="hot" /> })}
      <C x={168} y={95} r={30} c="bd" /><P c="pl" d={daisy(168, 95, 26)} />
    </>
  )
}
/** Монета после щелчка: крутится и летит по дуге; note: на лицевой стороне. */
export const coin: SceneShape = ({ note }) => {
  const at = (x: number) => 72 + ((x - 176) / 124) ** 2 * 92
  const [r, flat, thick] = [47, 0.8, 11]
  return (
    <>
      <path class="dash" d={line(...many(41, (i): Point => [52 + i * 6.2, at(52 + i * 6.2)]))} />
      <G x={74} y={at(74)} turn={-64}><B x={-26} y={-4} w={52} h={8} r={1.5} c="md" /><P c="th" d="M-26 0H26" /></G>
      <G x={284} y={at(284)} turn={24}><P c="md" d="M-26 0V6A26 13 0 0 0 26 6V0Z" /><ellipse class="bd" cx="0" cy="0" rx="26" ry="13" /></G>
      <Light x={176} y={72} r={80} />
      <G x={176} y={66} turn={-20}>
        <P c="bd" d={`M${-r} 0V${thick}A${r} ${r * flat} 0 0 0 ${r} ${thick}V0Z`} /><P c="th" d={many(17, (i) => { const a = (i + 1) * Math.PI / 18; return `M${(r * Math.cos(a)).toFixed(1)} ${(r * flat * Math.sin(a)).toFixed(1)}v${thick}` }).join('')} />
        <ellipse class="wm" cx="0" cy="0" rx={r} ry={r * flat} /><ellipse class="ink" cx="0" cy="0" rx={r - 6} ry={(r - 6) * flat} />
        <g transform={`scale(1 ${flat})`}>{note ? <N x={0} y={0} w={66} size={44} c="nt dark">{note}</N> : <P c="pl" d={daisy(0, 0, 28)} />}</g>
      </G>
      {ground(172)}
    </>
  )
}
/** Где пересекаются две окружности. */
const meet = (a: Point, ra: number, b: Point, rb: number): Point[] => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const d = Math.hypot(dx, dy) || 1
  const t = (d * d + ra * ra - rb * rb) / (2 * d)
  const h = Math.sqrt(ra * ra - t * t)
  return Number.isNaN(h) ? [] : [-h, h].map((s) => [a[0] + (dx * t - dy * s) / d, a[1] + (dy * t + dx * s) / d])
}
/** Стеклянная чаша с шарами; note: «3 2» это три светлых и два тёмных. */
export const urn: SceneShape = ({ note }) => {
  const [light = 4, dark = 3] = (note.match(/\d+/g) ?? []).map(Number)
  const n = Math.min(60, light + dark)
  const share = light / Math.max(1, light + dark)
  const r = Math.min(17, 68 * Math.sqrt(0.5 / Math.max(1, n)))
  const room = 68 - r
  const balls: Point[] = []
  // Каждый шар ложится в самое низкое место, где он касается чаши или соседей
  while (balls.length < n) {
    const spots: Point[] = [[0, room], ...balls.flatMap((a, i) => [...meet([0, 0], room, a, 2 * r), ...balls.slice(i + 1).flatMap((b) => meet(a, 2 * r, b, 2 * r))])]
    const free = spots.filter((p) => Math.hypot(...p) < room + 0.01 && balls.every((b) => Math.hypot(p[0] - b[0], p[1] - b[1]) > 2 * r - 0.01))
    if (!free.length) break
    balls.push(free.reduce((best, p) => (p[1] > best[1] + 0.01 ? p : best)))
  }
  return (
    <>
      <ellipse class="md" cx="168" cy="173" rx="44" ry="8" /><P c="dk" d="M116 38Q124 42 120 52A70 70 0 1 0 216 52Q212 42 220 38A52 8 0 0 1 116 38Z" o={0.75} />
      {balls.map(([x, y], i) => <C key={i} x={168 + x} y={103 + y} r={r} c={Math.floor((i + 1) * share + 1e-9) > Math.floor(i * share + 1e-9) ? 'pl' : 'bd'} />)}
      <P d="M116 38Q124 42 120 52A70 70 0 1 0 216 52Q212 42 220 38" /><ellipse class="ln" cx="168" cy="38" rx="52" ry="8" /><P c="pl-line" d={line(...many(9, (i) => polar(168, 103, 62, 152 + i * 7)))} o={0.7} />
    </>
  )
}
/** Опыт Бойля: поршень сжимает воздух в трубке; note: число на поршне. */
export const pump: SceneShape = ({ note }) => {
  const next = chance('воздух')
  return (
    <>
      <B x={116} y={106} w={104} h={56} c="hot" o={0.4} />
      {many(32, (i) => <C key={i} x={122 + (i % 8) * 11.6 + next() * 10} y={113 + Math.floor(i / 8) * 12 + next() * 8} r={2} c="pl" />)}
      <P c="thick" d="M168 74V20M140 18H196" /><B x={117} y={70} w={102} h={36} r={2} c="wm" /><P c="ink" d="M117 76H219M117 100H219" />{note && <N x={168} y={88} w={88} size={28} c="nt dark">{note}</N>}
      <P d="M116 38V162M220 38V162" /><B x={98} y={162} w={140} h={12} r={3} c="md" /><P c="th" d={many(12, (i) => `M224 ${156 - i * 10}h${i % 5 ? 7 : 13}`).join('')} />
      <P c="hot-line" d="M90 34V92M90 92l-7 -10M90 92l7 -10" />{ground(174)}
    </>
  )
}
const common = (a: number, b: number): number => (b ? common(b, a % b) : a)
/** Качели в равновесии: плечи обратны грузам; note: «2|6» подписи грузов. */
export const seesaw: SceneShape = ({ note }) => {
  const texts = note.split('|')
  const read = texts.map((t) => parseFloat(t.replace(',', '.')))
  const [a, b] = !note ? [1, 3] : read[0]! > 0 && read[1]! > 0 ? [read[0]!, read[1]!] : [1, 1]
  const heavy = Math.max(a, b)
  const arms = [116 * b / heavy, 116 * a / heavy]
  const big = Math.min(46, 2 * Math.min(...arms) + 18)
  // Засечки на доске: сколько равных шагов от опоры до каждого груза
  const steps = Number.isInteger(a) && Number.isInteger(b) ? heavy / common(a, b) : 0
  return (
    <>
      <P c="md" d="M168 118L140 164H196Z" /><P d="M168 118L140 164H196Z" /><B x={26} y={108} w={284} h={10} r={3} c="wm" />
      {steps > 1 && steps < 13 && <P c="ink" d={many(2 * steps + 1, (i) => `M${(168 + (i - steps) * 116 / steps).toFixed(1)} 109v8`).join('')} />}
      {[a, b].map((w, i) => { const s = Math.max(12, big * Math.sqrt(w / heavy)); const x = 168 + (i ? 1 : -1) * arms[i]!; return (
        <g key={i}><circle class="ln" cx={x} cy={108 - s * 0.86} r={s * 0.17} /><P c={w === heavy ? 'bd' : 'hot'} d={`M${x - s / 2} 108L${x - s * 0.36} ${108 - s * 0.76}H${x + s * 0.36}L${x + s / 2} 108Z`} /><N x={x} y={90 - s * 1.03} w={78} size={26}>{texts[i] ?? ''}</N></g>
      ) })}
      <C x={168} y={113} r={4} c="dk" />{ground(164)}
    </>
  )
}
/** Бильярд сверху: от борта шар уходит под тем же углом, под каким пришёл. */
export const billiard: SceneShape = () => {
  const [left, top, right, foot] = [52, 32, 284, 158]
  const way: Point[] = [[98, 128]]
  let [dx, dy] = [Math.cos(0.7), -Math.sin(0.7)]
  for (let i = 0; i < 4; i++) {
    const [x, y] = way[i]!
    const [tx, ty] = [((dx > 0 ? right : left) - x) / dx, ((dy > 0 ? foot : top) - y) / dy]
    const t = i === 3 ? 118 : Math.min(tx, ty)
    way.push([x + dx * t, y + dy * t])
    if (tx < ty) dx = -dx; else dy = -dy
  }
  /** Угол между бортом и дорожкой к точке q. */
  const angle = (p: Point, q: Point) => { const side = p[1] === top || p[1] === foot; const d = Math.hypot(q[0] - p[0], q[1] - p[1]); const [ux, uy] = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; return line(...many(9, (i): Point => { const [vx, vy] = between(side ? [Math.sign(ux), 0] : [0, Math.sign(uy)], [ux, uy], i / 8); const k = 19 / Math.hypot(vx, vy); return [p[0] + vx * k, p[1] + vy * k] })) }
  const [start, end] = [way[0]!, way[4]!]
  return (
    <>
      <B x={34} y={14} w={268} h={162} r={16} c="bd" /><B x={left} y={top} w={right - left} h={foot - top} r={2} c="md" />
      {([[left, top], [168, top - 3], [right, top], [left, foot], [168, foot + 3], [right, foot]] as Point[]).map(([x, y]) => <C key={`${x}/${y}`} x={x} y={y} r={8.5} />)}
      <P c="cut" d={line(...way)} /><P c="hot-line" d={way.slice(1, 4).map((p, i) => angle(p, way[i]!) + angle(p, way[i + 2]!)).join('')} />
      <P c="thick" d={line([start[0] - 15 * Math.cos(0.7), start[1] + 15 * Math.sin(0.7)], [start[0] - 82 * Math.cos(0.7), start[1] + 82 * Math.sin(0.7)])} />
      <C x={start[0]} y={start[1]} r={7.5} c="pl" /><C x={end[0]} y={end[1]} r={7.5} c="hot" />
    </>
  )
}
/** Три дома и самая короткая сеть дорог: сходятся по 120°; note: надпись между дорогами. */
export const roads: SceneShape = ({ note }) => {
  const [x, y] = [166, 94]
  const ways = [[30, 104], [150, 112], [270, 62]] as Point[]
  return (
    <>
      <P c="md" d={`${line(...ways.flatMap(([a, r]) => { const tip = polar(x, y, r, a); return [polar(...tip, 8, a - 90), polar(...tip, 8, a + 90), polar(x, y, 8 / Math.sin(Math.PI / 3), a + 60)] }))}Z`} />
      <P c="dash" d={ways.map(([a, r]) => line(polar(x, y, 8, a), polar(x, y, r, a))).join('')} />
      <P c="hot-line" d={ways.map(([a]) => line(...many(13, (i) => polar(x, y, 28, a + 24 + i * 6)))).join('')} /><C x={x} y={y} r={5} c="pl" />
      {ways.map(([a, r], i) => { const [hx, hy] = polar(x, y, r, a); return <G key={a} x={hx} y={hy + 4}><B x={-20} y={-14} w={40} h={28} c={i === 1 ? 'wm' : 'bd'} /><P c="dk" d="M-26 -14L0 -36L26 -14Z" /><B x={-13} y={-7} w={9} h={9} c="pl" /><B x={3} y={-6} w={10} h={20} c="dk" /></G> })}
      {note && <N x={x} y={40} w={96} size={26}>{note}</N>}
    </>
  )
}
/** Три вышки: расстояние до каждой известно, все три круга проходят через одну точку. */
export const radio: SceneShape = () => {
  const here: Point = [166, 84]
  const towers: Point[] = [[92, 98], [226, 66], [196, 132]]
  const far = towers.map(([x, y]) => Math.hypot(x - here[0], y - here[1]))
  return (
    <>
      {towers.map(([x, y], i) => <C key={x} x={x} y={y} r={far[i]!} c={['bd', 'md', 'wm'][i]!} o={0.3} />)}
      {towers.map(([x, y], i) => <circle key={x} class="ln" cx={x} cy={y} r={far[i]} />)}
      {towers.map(([x, y]) => <G key={x} x={x} y={y}><P d="M-9 0L0 -30L9 0M-6.6 -8H6.6M-3.6 -18H3.6M-9 0L6.6 -8M9 0L-6.6 -8" /><P c="hot-line" d="M-8 -38a11 11 0 0 0 0 14M8 -38a11 11 0 0 1 0 14" /><C x={0} y={-31} r={3} c="wm" /></G>)}
      <Light x={here[0]} y={here[1]} r={26} /><Man x={here[0]} y={here[1]} k={0.55} /><C x={here[0]} y={here[1]} r={3.4} c="hot" />
    </>
  )
}
/** Верёвка с двенадцатью узлами на трёх колышках: стороны 3, 4, 5, угол прямой. */
export const knots: SceneShape = () => {
  const u = 42
  const [a, b, c]: [Point, Point, Point] = [[84, 152], [84, 152 - 3 * u], [84 + 4 * u, 152]]
  const ties = [...many(3, (i) => between(a, b, i / 3)), ...many(5, (i) => between(b, c, i / 5)), ...many(4, (i) => between(c, a, i / 4))]
  const twist = (p: Point, q: Point, n: number) => many(n * 6, (i) => { const [x, y] = between(p, q, (i + 0.5) / n / 6); return `M${(x - 1.8).toFixed(1)} ${(y - 1.8).toFixed(1)}l3.6 3.6` }).join('')
  return (
    <>
      <P c="bd" d={`${line(a, b, c)}Z`} o={0.7} /><P d="M84 134H102V152" />
      <P c="thick" d={`${line(a, b, c)}Z`} /><P c="ink" d={twist(a, b, 3) + twist(c, a, 4)} /><P c="ink" d={many(30, (i) => { const [x, y] = between(b, c, (i + 0.5) / 30); return `M${x.toFixed(1)} ${(y - 2.4).toFixed(1)}v4.8` }).join('')} />
      {[a, b, c].map(([x, y]) => <C key={`${x}/${y}`} x={x} y={y} r={10} c="dk" />)}{ties.map(([x, y], i) => <C key={i} x={x} y={y} r={5.2} c="pl" />)}
      <N x={65} y={152 - 1.5 * u} size={24}>3</N><N x={84 + 2 * u} y={175} size={24}>4</N><N x={186} y={72} size={24}>5</N>
    </>
  )
}
/** Спираль Теодора: у каждого треугольника внешняя сторона 1, гипотенузы √2, √3 … √17; note «√5» отмечает свою, другая надпись встаёт в углу. */
export const spiral: SceneShape = ({ note }) => {
  const [u, x, y] = [28, 142, 71]
  const turns = many(17, (i) => many(i, (j) => deg(Math.atan(1 / Math.sqrt(j + 1)))).reduce((sum, a) => sum + a, 0))
  const tip = (n: number, more = 0) => polar(x, y, u * Math.sqrt(n) + more, turns[n - 1]!)
  /** Надпись встаёт за концом своей гипотенузы, дальше от неё, если та лежит боком. */
  const past = (n: number) => tip(n, 13 + Math.abs(Math.cos(turns[n - 1]! * Math.PI / 180)) * 5 * note.length)
  const n = Number(/^√(\d+)$/.exec(note)?.[1])
  const own = n > 1 && n < 18
  return (
    <>
      {many(16, (i) => <P key={i} c={i === 15 ? 'wm' : i % 2 ? 'md' : 'bd'} d={`${line([x, y], tip(i + 1), tip(i + 2))}Z`} />)}
      <P c="cut" d={line(...many(17, (i) => tip(i + 1)))} />
      {own && <P c="hot-line" d={line([x, y], tip(n))} />}{note && (own ? <N x={past(n)[0]} y={past(n)[1]} w={40} size={20}>{note}</N> : <N x={264} y={36} w={120} size={32}>{note}</N>)}
    </>
  )
}
/** Дождевая туча над городом; note: на туче, вроде «30%». */
export const weather: SceneShape = ({ note }) => (
  <>
    <P c="md" d="M176 72a24 24 0 0 1 6 -46a32 32 0 0 1 58 0a23 23 0 0 1 8 46Z" /><P c="bd" d="M94 88a26 26 0 0 1 2 -50a38 38 0 0 1 70 -12a30 30 0 0 1 50 16a24 24 0 0 1 8 46Z" />
    {note && <N x={158} y={60} w={112} size={36}>{note}</N>}
    <P c="pl-line" d={many(16, (i) => `M${92 + i * 9.6 - (i % 3) * 3} ${98 + (i % 3) * 13}l-5 12`).join('')} />
    {[[34, 26, 30], [62, 34, 18], [98, 24, 34], [124, 38, 24], [164, 26, 40], [192, 34, 22], [228, 24, 34], [254, 44, 20]].map(([x, w, h], i) => <g key={x}><B x={x!} y={172 - h!} w={w!} h={h!} c={i % 2 ? 'dk' : 'md'} />{many(Math.floor(h! / 14), (j) => <B key={j} x={x! + 6 + (i % 2) * 8} y={178 - h! + j * 12} w={5} h={5} c="wm" />)}</g>)}
    {ground(172)}
  </>
)
/** Воздушный змей: две пары равных сторон, диагонали под прямым углом. */
export const kite: SceneShape = () => (
  <>
    <P c="pl-line" d="M187 131Q140 158 76 134" /><P d="M187 131Q196 152 222 145T262 154T302 138" />
    {([[222, 145, 4], [262, 154, 8], [300, 140, -34]] as const).map(([x, y, turn]) => <G key={x} x={x} y={y} turn={turn}><P c="hot" d="M0 0L-10 -6V6ZM0 0L10 -6V6Z" /></G>)}
    <G x={214} y={62} turn={21.4}><P c="wm" d="M0 -46V0H-44Z" /><P c="bd" d="M0 -46V0H44Z" /><P c="bd" d="M-44 0H0V74Z" /><P c="hot" d="M44 0H0V74Z" /><P d="M0 -46L44 0L0 74L-44 0Z" /><P c="cut" d="M0 -46V74M-44 0H44" /><P d="M0 9H9V0" /></G>
    <Man x={62} y={170} k={1.1} /><P d="M66 132L76 134" />{ground(170)}
  </>
)
