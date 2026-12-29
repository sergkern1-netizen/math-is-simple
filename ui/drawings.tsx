import type { ComponentChildren, VNode } from 'preact'
import { sketches } from './sketches'

/** Неподвижные рисунки к приёмам «Не из учебника», поле то же, что у живых картинок: 335 на 236. Числа нарисованы ровно те, что названы в тексте рядом. */

const count = (n: number) => Array.from({ length: n }, (_, i) => i)
const T = ({ x, y, class: name = '', anchor = 'middle', children }: { x: number; y: number; class?: string; anchor?: string; children: ComponentChildren }) =>
  <text x={x} y={y} text-anchor={anchor} class={name}>{children}</text>
const Dot = ({ x, y, r = 4.5, class: name = 'start' }: { x: number; y: number; r?: number; class?: string }) => <circle class={name} cx={x} cy={y} r={r} />
const Frac = ({ x, y, top, low, class: name = 'tag' }: { x: number; y: number; top: number; low: number; class?: string }) => (
  <><T x={x} y={y - 5} class={name}>{top}</T><path d={`M${x - 9} ${y}h18`} style={{ stroke: 'var(--text)', strokeWidth: 1.6 }} /><T x={x} y={y + 17} class={name}>{low}</T></>
)

/** От квадрата 5 на 5 отрезан ряд и приставлен сбоку: одна клетка лишняя. */
const Neighbours = () => {
  const cell = (c: number, r: number, name: string) => <rect key={`${c}/${r}`} class={name} x={92 + c * 32} y={22 + r * 32} width="32" height="32" />
  return (
    <>
      {count(4).flatMap((r) => count(5).map((c) => cell(c, r, 'share a cell')))}
      {count(5).map((c) => cell(c, 4.25, 'hole cell'))}
      {count(4).map((r) => cell(5, r, 'share c cell'))}
      <T x={76} y={91}>4</T><T x={188} y={14}>6</T><T x={268} y={183} class="hot">1</T><T x={268} y={203}>лишняя</T>
    </>
  )
}

/** Три палочки поперёк четырёх. */
const Sticks = () => {
  const cross = (i: number, j: number) => ({ x: 116 + i * 26 + j * 26, y: 92 + i * 26 - j * 26 + 26 })
  return (
    <>
      {count(3).map((i) => { const [a, b] = [cross(i, -1.2), cross(i, 4.2)]; return <path key={i} class="jump" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} /> })}
      {count(4).map((j) => { const [a, b] = [cross(-1.4, j), cross(3.4, j)]; return <path key={j} class="axis" d={`M${a.x} ${a.y}L${b.x} ${b.y}`} /> })}
      {count(3).flatMap((i) => count(4).map((j) => { const p = cross(i, j); return <Dot key={`${i}/${j}`} x={p.x} y={p.y} r={5} /> }))}
    </>
  )
}

/** 24 × 13 решёткой. */
const Lattice = () => {
  const S = 74
  const [left, top] = [82, 34]
  const cells = [[0, 0, 0, 2], [1, 0, 0, 4], [0, 1, 0, 6], [1, 1, 1, 2]] as const
  return (
    <>
      {cells.map(([c, r, tens, ones]) => {
        const [x, y] = [left + c * S, top + r * S]
        return (
          <g key={`${c}/${r}`}>
            <rect class="empty" x={x} y={y} width={S} height={S} /><rect class="hole" x={x} y={y} width={S} height={S} style={{ strokeDasharray: 'none' }} />
            <path class="jump" d={`M${x + S} ${y}L${x} ${y + S}`} style={{ strokeWidth: 1.6 }} />
            <T x={x + 22} y={y + 30} class="tag">{tens}</T><T x={x + 52} y={y + 60} class="tag">{ones}</T>
          </g>
        )
      })}
      <T x={left + S / 2} y={24}>2</T><T x={left + S * 1.5} y={24}>4</T>
      <T x={left + S * 2 + 16} y={top + S / 2 + 6}>1</T><T x={left + S * 2 + 16} y={top + S * 1.5 + 6}>3</T>
      <T x={left - 18} y={top + S * 1.5 + 12} class="hot">3</T>
      <T x={left + 26} y={top + S * 2 + 26} class="hot">1</T><T x={left + S + 34} y={top + S * 2 + 26} class="hot">2</T>
    </>
  )
}

/** 2 + 3 × 4 деревом. */
const Tree = () => (
  <>
    <path class="axis" d="M168 44L108 108M168 44L226 108M226 108L182 178M226 108L270 178" />
    {([[168, 44, '+', 'share a'], [108, 108, '2', 'share b'], [226, 108, '×', 'share a'], [182, 178, '3', 'share b'], [270, 178, '4', 'share b']] as const).map(([x, y, sign, name]) => (
      <g key={sign}><circle class={name} cx={x} cy={y} r="23" /><T x={x} y={y + 6} class="tag">{sign}</T></g>
    ))}
    <T x={264} y={98} anchor="start" class="hot">12</T><T x={206} y={36} anchor="start" class="hot">14</T>
  </>
)

/** Умножить на −1 значит повернуть на пол-оборота, четверть оборота это i. */
const Turn = () => (
  <>
    <path class="axis" d="M22 176H313M168 30V214" />
    {[-3, -2, -1, 1, 2, 3].map((n) => <g key={n}><path class="tick big" d={`M${168 + n * 40} 170v12`} /><T x={168 + n * 40} y={202} class={Math.abs(n) === 3 ? 'hot' : ''}>{n < 0 ? `−${-n}` : n}</T></g>)}
    <path class="jump" d="M288 176A120 120 0 0 0 168 56" /><path class="jump two" d="M168 56A120 120 0 0 0 48 176" />
    <Dot x={288} y={176} r={7} /><Dot x={168} y={56} r={7} /><Dot x={48} y={176} r={7} />
    <T x={182} y={50} anchor="start" class="hot">3i</T>
  </>
)

/** Дерево дробей: между двумя соседними встаёт сумма верхов над суммой низов. */
const Fractions = () => {
  const nodes = [[168, 28, 1, 1], [88, 100, 1, 2], [248, 100, 2, 1], [48, 180, 1, 3], [128, 180, 2, 3], [208, 180, 3, 2], [288, 180, 3, 1]] as const
  return (
    <>
      <path class="axis" style={{ opacity: 0.6 }} d="M156 40L100 84M180 40L236 84M80 122L54 160M96 122L122 160M240 122L214 160M256 122L282 160" />
      {nodes.map(([x, y, top, low]) => <Frac key={x} x={x} y={y} top={top} low={low} class={top === 2 && low === 3 ? 'tag hot' : 'tag'} />)}
    </>
  )
}

/** Квадрат из четвертей: в каждом шаге три одинаковых, закрашен один. */
const Quarters = () => {
  const S = 208
  const steps = count(5).map((i) => { const s = S / 2 ** (i + 1); return { s, x: 64 + S - 2 * s, y: 14 } })
  return (
    <>
      {steps.map(({ s, x, y }, i) => (
        <g key={i}>
          <rect class="share c cell" x={x} y={y} width={s} height={s} />
          <rect class="empty cell" x={x} y={y + s} width={s} height={s} /><rect class="empty cell" x={x + s} y={y + s} width={s} height={s} />
        </g>
      ))}
      <Frac x={116} y={66} top={1} low={4} /><Frac x={194} y={38} top={1} low={16} />
    </>
  )
}

/** 1 + 3 + 5 + 7 = 16: каждое нечётное число ложится уголком. */
const Corners = () => (
  <>
    {count(4).flatMap((r) => count(4).map((c) => { const k = Math.max(r, c); return <circle key={`${r}/${c}`} class={['share c', 'share a', 'weight', 'share b'][k]} cx={90 + c * 46} cy={36 + r * 46} r="15" /> }))}
    {count(4).map((k) => <T key={k} x={90 + k * 46} y={220} class="tag">{2 * k + 1}</T>)}
  </>
)

/** Полуокружность на отрезке 1 + 9: высота 3. */
const HalfCircle = () => {
  const [left, unit, y] = [28, 28, 186]
  const at = left + unit
  return (
    <>
      <path class="curve" d={`M${left} ${y}A${unit * 5} ${unit * 5} 0 0 1 ${left + unit * 10} ${y}`} />
      <path class="axis" d={`M${left} ${y}h${unit * 10}`} /><path class="cut" d={`M${at} ${y}v${-3 * unit}`} />
      <Dot x={left} y={y} /><Dot x={at} y={y} /><Dot x={left + unit * 10} y={y} /><Dot x={at} y={y - 3 * unit} r={6} />
      <T x={left + unit / 2} y={y + 24}>1</T><T x={at + unit * 4.5} y={y + 24}>9</T><T x={at + 14} y={y - 34} class="hot" anchor="start">3</T>
    </>
  )
}

/** Линейки, где шаг умножает: сложил длины 2 и 4, вышло 8. */
const SlideRule = () => {
  const at = (n: number, from = 24) => from + Math.log2(n) * 86
  const ruler = (y: number, from: number, up: boolean) => (
    <>
      <rect class={up ? 'share b' : 'share a'} x={from - 8} y={y} width={Math.min(86 * 3.32 + 16, 331 - from)} height="46" rx="6" />
      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => at(n, from) < 322).map((n) => (
        <g key={n}><path class="axis" d={`M${at(n, from)} ${up ? y + 46 : y}v${up ? -12 : 12}`} />{(n < 5 || n === 8) && <T x={at(n, from)} y={up ? y + 26 : y + 32} class="tag">{n}</T>}</g>
      ))}
    </>
  )
  return (
    <>
      {ruler(66, at(2), true)}{ruler(112, 24, false)}
      <path class="cut" d={`M${at(2)} 58v108M${at(8)} 58v108`} />
      <T x={at(2)} y={190} class="hot">2</T><T x={at(8)} y={190} class="hot">8</T><T x={at(8)} y={48} class="hot">4</T>
    </>
  )
}

/** Три диска, семь ходов. */
const Towers = () => (
  <>
    <path class="axis" d="M20 196H315M66 196V84M168 196V84M270 196V84" />
    {[[84, 'share a', 172], [62, 'share c', 148], [40, 'share b', 124]].map(([w, name, y]) => <rect key={y} class={name as string} x={66 - Number(w) / 2} y={y as number} width={w as number} height="22" rx="8" />)}
    <path class="jump" d="M78 74Q168 4 258 66" /><path class="jump" d="M258 66l-14 -2M258 66l-5 -13" />
  </>
)

/** Все броски двух кубиков, семёрка выделена. */
const Dice = () => {
  const S = 31
  return (
    <>
      {count(6).flatMap((r) => count(6).map((c) => (
        <g key={`${r}/${c}`}><rect class={r + c === 5 ? 'share c cell' : 'empty cell'} x={86 + c * S} y={34 + r * S} width={S} height={S} />
          <text class="tag" text-anchor="middle" x={86 + (c + 0.5) * S} y={34 + (r + 0.5) * S + 5} style={{ fontSize: '14px', opacity: r + c === 5 ? 1 : 0.6 }}>{r + c + 2}</text></g>
      )))}
      {count(6).map((n) => <g key={n}><T x={86 + (n + 0.5) * S} y={24}>{n + 1}</T><T x={70} y={34 + (n + 0.5) * S + 6}>{n + 1}</T></g>)}
    </>
  )
}

/** Прямая 2x + 3 доходит до высоты 17, когда x равен 7. */
const Reach = () => {
  const [x0, y0, ux, uy] = [40, 206, 30, 10]
  const X = (x: number) => x0 + x * ux
  const Y = (y: number) => y0 - y * uy
  return (
    <>
      <path class="axis" d={`M${x0} 16V${y0}H320`} />
      <path class="hole" d={`M${x0} ${Y(17)}H${X(7)}V${y0}`} style={{ stroke: 'var(--light)' }} />
      <path class="curve" d={`M${X(0)} ${Y(3)}L${X(8)} ${Y(19)}`} />
      <Dot x={X(0)} y={Y(3)} /><Dot x={X(7)} y={Y(17)} r={7} />
      <T x={24} y={Y(3) + 6}>3</T><T x={22} y={Y(17) + 6} class="hot">17</T><T x={X(7)} y={y0 + 24} class="hot">7</T>
      {[1, 2, 3, 4, 5, 6].map((n) => <path key={n} class="tick" d={`M${X(n)} ${y0 - 5}v10`} />)}
    </>
  )
}

/** Тень пирамиды и тень палки в один и тот же час. */
const Shadow = () => (
  <>
    <path class="axis" d="M14 186H321" />
    <path class="share a" d="M36 186L96 76L156 186Z" /><path class="cut" d="M96 76V186" /><path class="jump two" d="M96 186H206" />
    <path class="hole" d="M96 76L206 186" />
    <path class="cut" d="M262 146V186" /><path class="jump two" d="M262 186H302" /><path class="hole" d="M262 146L302 186" />
    <T x={82} y={148} class="tag">?</T><T x={176} y={210}>тень</T><T x={248} y={172}>1</T><T x={282} y={210}>1</T>
  </>
)

/** Лист складывают пополам, а форма та же. */
const Paper = () => {
  const [w, h] = [150, 212]
  const [x, y] = [92, 12]
  return (
    <>
      <rect class="share a cell" x={x} y={y + h / 2} width={w} height={h / 2} />
      <rect class="share b cell" x={x} y={y} width={w / 2} height={h / 2} />
      <rect class="share c cell" x={x + w / 2} y={y + h / 4} width={w / 2} height={h / 4} />
      <rect class="empty cell" x={x + w / 2} y={y} width={w / 2} height={h / 4} />
      <T x={x + w / 2} y={y + h * 0.75 + 6} class="tag">A5</T><T x={x + w / 4} y={y + h / 4 + 6} class="tag">A6</T><T x={x + w * 0.75} y={y + h * 0.375 + 6} class="tag">A7</T>
      <T x={x - 20} y={y + h / 2 + 6} class="hot">A4</T>
    </>
  )
}

/** Отрежь квадрат, и останется такой же прямоугольник, только меньше. */
const Golden = () => {
  const [x, y, s] = [30, 30, 170]
  const w = s * 1.618
  return (
    <>
      <rect class="share a cell" x={x} y={y} width={s} height={s} /><rect class="share c cell" x={x + s} y={y} width={w - s} height={s} />
      <T x={x + s / 2} y={y + s / 2 + 6} class="tag">1 на 1</T><T x={x + w / 2} y={y + s + 26} class="hot">1,618</T><T x={x - 14} y={y + s / 2 + 6}>1</T>
    </>
  )
}

/** x^2 − 6x + 11: ниже двух не опускается. */
const Bottom = () => {
  const [x0, y0, ux, uy] = [60, 206, 36, 17]
  const at = (x: number, y: number) => `${x0 + x * ux} ${y0 - y * uy}`
  const path = count(61).map((i) => i / 10).map((x) => at(x, (x - 3) ** 2 + 2)).join('L')
  return (
    <>
      <path class="axis" d={`M${x0} 14V${y0}H310`} /><path class="curve" d={`M${path}`} />
      <path class="hole" d={`M${x0} ${y0 - 2 * uy}H${x0 + 3 * ux}V${y0}`} style={{ stroke: 'var(--light)' }} />
      <Dot x={x0 + 3 * ux} y={y0 - 2 * uy} r={7} /><T x={x0 + 3 * ux} y={y0 + 24} class="hot">3</T><T x={x0 - 16} y={y0 - 2 * uy + 6} class="hot">2</T>
    </>
  )
}

/** x^2 − 5x + 6 = 0 циркулем: окружность на отрезке от (0; 1) до (5; 6) пересекает прямую в 2 и 3. */
const Compass = () => {
  const [x0, y0, u] = [84, 198, 27]
  const [X, Y] = [(x: number) => x0 + x * u, (y: number) => y0 - y * u]
  return (
    <>
      <path class="axis" d={`M${X(-1.6)} ${y0}H${X(7.6)}`} />
      <circle class="curve" cx={X(2.5)} cy={Y(3.5)} r={u * Math.hypot(2.5, 2.5)} fill="none" />
      <path class="hole" d={`M${X(0)} ${Y(1)}L${X(5)} ${Y(6)}`} /><path class="tick" d={`M${X(5)} ${Y(6)}V${y0}`} />
      <Dot x={X(0)} y={Y(1)} /><Dot x={X(5)} y={Y(6)} /><Dot x={X(2)} y={y0} r={7} /><Dot x={X(3)} y={y0} r={7} />
      <T x={X(2)} y={y0 + 26} class="hot">2</T><T x={X(3)} y={y0 + 26} class="hot">3</T><T x={X(5)} y={y0 + 26}>5</T><T x={X(5) + 16} y={Y(6) + 4}>6</T><T x={X(0) - 14} y={Y(1) + 6}>1</T>
    </>
  )
}

const Lattices = ({ x, y, u, w, h }: { x: number; y: number; u: number; w: number; h: number }) => <>{count(h + 1).flatMap((r) => count(w + 1).map((c) => <Dot key={`${r}/${c}`} x={x + c * u} y={y - r * u} r={2.2} class="share b" />))}</>

/** Треугольник по координатам углов. */
const Laces = () => {
  const [x, y, u] = [70, 192, 50]
  const at = (a: number, b: number) => `${x + a * u} ${y - b * u}`
  return (
    <>
      <Lattices x={x} y={y} u={u} w={4} h={3} />
      <path class="share a" d={`M${at(0, 0)}L${at(4, 1)}L${at(1, 3)}Z`} style={{ opacity: 0.8 }} /><path class="cut" d={`M${at(0, 0)}L${at(4, 1)}L${at(1, 3)}Z`} />
      <T x={x - 6} y={y + 26}>0; 0</T><T x={x + 4 * u + 8} y={y - u + 26} class="hot">4; 1</T><T x={x + u} y={y - 3 * u - 14} class="hot">1; 3</T>
    </>
  )
}

/** Фигура на клетчатой бумаге: 5 точек внутри, 10 на краю, площадь 5 + 5 − 1 = 9. */
const Nodes = () => {
  const [x, y, u] = [68, 200, 50]
  const edge = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 1], [3, 2], [2, 3], [1, 3], [0, 2], [0, 1]] as const
  const inside = [[1, 1], [2, 1], [3, 1], [1, 2], [2, 2]] as const
  return (
    <>
      <Lattices x={x} y={y} u={u} w={4} h={3} />
      <path class="share a" d={`M${edge.map(([a, b]) => `${x + a * u} ${y - b * u}`).join('L')}Z`} style={{ opacity: 0.75 }} />
      <path class="cut" d={`M${edge.map(([a, b]) => `${x + a * u} ${y - b * u}`).join('L')}Z`} />
      {edge.map(([a, b]) => <Dot key={`${a}/${b}`} x={x + a * u} y={y - b * u} r={5.5} />)}
      {inside.map(([a, b]) => <Dot key={`${a}/${b}`} x={x + a * u} y={y - b * u} r={5.5} class="weight" />)}
    </>
  )
}

/** Сто точек наугад, внутри четверти круга оказалось 77. */
const Grains = () => {
  const [x, y, s] = [66, 220, 204]
  // Ровная случайная россыпь: точки не меняются от показа к показу.
  const spread = count(100).map((i) => [((i + 1) * 0.7548776662) % 1, ((i + 1) * 0.5698402910) % 1] as const)
  return (
    <>
      <rect class="empty" x={x} y={y - s} width={s} height={s} /><path class="share a" d={`M${x} ${y}V${y - s}A${s} ${s} 0 0 1 ${x + s} ${y}Z`} style={{ opacity: 0.7 }} />
      {spread.map(([a, b]) => <Dot key={a} x={x + a * s} y={y - b * s} r={3} class={a * a + b * b <= 1 ? 'start' : 'share b'} />)}
    </>
  )
}

/** Стороны 3 и 4 те же, а угол разный: напротив то 4, то 6. */
const Angles = () => {
  const u = 27
  const figure = (x: number, c: number) => {
    const cos = (9 + 16 - c * c) / 24
    const [px, py] = [3 * u * cos, 3 * u * Math.sqrt(1 - cos * cos)]
    const y = 170
    return (
      <>
        <path class="tri" d={`M${x} ${y}h${4 * u}L${x + px} ${y - py}Z`} /><path class="cut" d={`M${x + 4 * u} ${y}L${x + px} ${y - py}`} />
        <T x={x + 2 * u} y={y + 24}>4</T><T x={x + px / 2 - 13} y={y - py / 2 + 4}>3</T><T x={x + (4 * u + px) / 2 + 12} y={y - py / 2 - 4} class="hot">{c}</T>
      </>
    )
  }
  return <>{figure(34, 4)}{figure(204, 6)}</>
}

/** Доска 8 на 8 без двух противоположных углов и одна костяшка домино на ней. */
const Board = () => {
  const s = 25
  const [left, top] = [(335 - 8 * s) / 2, 18]
  const gone = (c: number, r: number) => (c === 7 && r === 0) || (c === 0 && r === 7)
  return (
    <>
      {count(8).flatMap((r) => count(8).map((c) => (
        <rect key={`${c}/${r}`} class={gone(c, r) ? 'hole' : (c + r) % 2 ? 'share a' : 'share c'} x={left + c * s} y={top + r * s} width={s - 1} height={s - 1} rx="2" style={{ opacity: gone(c, r) ? 1 : 0.85 }} />
      )))}
      <rect x={left + 2 * s + 2} y={top + 4 * s + 2} width={2 * s - 5} height={s - 5} rx="6" style={{ fill: '#260D15', stroke: 'var(--light)', strokeWidth: 2 }} />
      <Dot x={left + 2.5 * s} y={top + 4.5 * s} r={2.6} />{[-4.5, 4.5].map((d) => <Dot key={d} x={left + 3.5 * s + d} y={top + 4.5 * s + d} r={2.6} />)}
    </>
  )
}

export const drawings: Record<string, () => VNode> = {
  ...sketches,
  angles: Angles, board: Board, bottom: Bottom, compass: Compass, corners: Corners, dice: Dice, fractions: Fractions, golden: Golden, grains: Grains, halfCircle: HalfCircle, laces: Laces,
  lattice: Lattice, neighbours: Neighbours, nodes: Nodes, paper: Paper, quarters: Quarters, reach: Reach, shadow: Shadow, slideRule: SlideRule, sticks: Sticks, towers: Towers, tree: Tree, turn: Turn,
}
