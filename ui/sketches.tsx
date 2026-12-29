import type { VNode } from 'preact'
import { count, MID, Text } from './grip'
import { path, toward, wedge, type Point } from './shapes'

/** Рисунки к приёмам про графики, ряды, круги и углы. Поле и правила те же, что в drawings.tsx. */

const Dot = ({ at: [x, y], r = 5, class: name = 'start' }: { at: Point; r?: number; class?: string }) => <circle class={name} cx={x} cy={y} r={r} />
/** Линия со стрелкой на конце. */
const Arrow = ({ from, to, class: name = 'jump', head = 9 }: { from: Point; to: Point; class?: string; head?: number }) => {
  const back = Math.atan2(from[1] - to[1], from[0] - to[0])
  const wing = (turn: number): Point => [to[0] + head * Math.cos(back + turn), to[1] + head * Math.sin(back + turn)]
  return <path class={name} d={path(from, to) + path(wing(0.45), to, wing(-0.45))} fill="none" />
}
const steps = (from: number, to: number, n: number) => count(n + 1).map((i) => from + (to - from) * i / n)

/** Три участка с одной и той же границей в 40 метров, в одном масштабе. */
const Fences = () => (
  <>
    {([[5, 15, 58, 'b'], [8, 12, 150, 'a'], [10, 10, 262, 'c']] as const).map(([w, h, x, name]) => (
      <g key={w}><rect class={`share ${name} cell`} x={x - w * 4.4} y={172 - h * 8.8} width={w * 8.8} height={h * 8.8} />
        <Text x={x} y={172 - h * 4.4 + 7} class="tag">{w * h}</Text><Text x={x} y={200}>{`${w} × ${h}`}</Text></g>
    ))}
  </>
)

/** Что разрешают условия x + 3y ≤ 12 и 3x + 2y ≤ 15; лучший план в углу. */
const Plan = () => {
  const at = (x: number, y: number): Point => [62 + x * 38, 202 - y * 38]
  return (
    <>
      <path class="share a" d={`${path(at(0, 0), at(0, 4), at(3, 3), at(5, 0))}Z`} />
      <path class="axis" d={path(at(0, 4.9), at(0, 0), at(6.6, 0))} />
      <path class="hole" d={path(at(-0.4, 4.133), at(6.4, 1.867)) + path(at(1.8, 4.8), at(5.3, -0.45))} />
      <Dot at={at(3, 3)} r={8} /><Text x={at(3, 3)[0] + 16} y={at(3, 3)[1] - 12} anchor="start" class="hot">лучший план</Text>
    </>
  )
}

/** Ты в трёх клетках от реки, дом в одной, вдоль берега между вами три. */
const River = () => {
  const [you, home, twin, drink]: Point[] = [[95, 22], [215, 102], [215, 182], [185, 142]]
  return (
    <>
      <rect class="share b" x="14" y="142" width="307" height="76" opacity=".45" /><path class="axis" d="M14 142H321" />
      <path class="hole" d={path(you!, [95, 142]) + path(home!, twin!) + path(drink!, twin!)} />
      <path class="cut" d={path(you!, drink!, home!)} />
      <Dot at={you!} r={7} /><Dot at={home!} r={7} /><Dot at={drink!} /><circle class="hole" cx={twin![0]} cy={twin![1]} r="7" />
      <Text x={78} y={28} anchor="end" class="tag">ты</Text><Text x={230} y={108} anchor="start" class="tag">дом</Text><Text x={230} y={188} anchor="start">отражение</Text>
      <Text x={82} y={92} anchor="end">3</Text><Text x={228} y={130} anchor="start">1</Text>
    </>
  )
}

/** Четыре клетки 3, 1, 2, 5 и пять лучей: видно только суммы. */
const Rays = () => (
  <>
    {count(4).map((i) => <g key={i}><rect class={`share ${i % 3 ? 'b' : 'a'} cell`} x={94 + (i % 2) * 66} y={34 + (i > 1 ? 66 : 0)} width="66" height="66" /><Text x={110 + (i % 2) * 66} y={92 + (i > 1 ? 66 : 0)} class="tag">?</Text></g>)}
    <Arrow from={[70, 67]} to={[246, 67]} /><Arrow from={[70, 133]} to={[246, 133]} /><Arrow from={[127, 12]} to={[127, 188]} /><Arrow from={[193, 12]} to={[193, 188]} /><Arrow from={[74, 14]} to={[246, 186]} class="jump two" />
    <Text x={262} y={73} class="hot">4</Text><Text x={262} y={139} class="hot">7</Text><Text x={127} y={212} class="hot">5</Text><Text x={193} y={212} class="hot">6</Text><Text x={262} y={206} class="hot">8</Text>
  </>
)

/** Три страницы: 2 раздаёт поровну 1 и 1, 1 отдаёт всё, 2 отдаёт всё. Что пришло, то и вес. */
const Web = () => (
  <>
    <Arrow from={[116, 58]} to={[218, 58]} /><Arrow from={[218, 82]} to={[116, 82]} /><Arrow from={[98, 102]} to={[146, 162]} /><Arrow from={[190, 162]} to={[238, 102]} />
    <circle class="share a" cx="78" cy="70" r="36" /><circle class="share a" cx="258" cy="70" r="36" /><circle class="share c" cx="168" cy="184" r="25" />
    <Text x={78} y={77} class="tag">2</Text><Text x={258} y={77} class="tag">2</Text><Text x={168} y={191} class="tag">1</Text>
    <Text x={168} y={48}>1</Text><Text x={168} y={106}>2</Text><Text x={104} y={144}>1</Text><Text x={232} y={144}>1</Text>
  </>
)

/** Точки (1; 1), (2; 3), (3; 2) и прямая y = x/2 + 1. */
const Misses = () => {
  const at = (x: number, y: number): Point => [70 + x * 56, 206 - y * 56]
  return (
    <>
      <path class="axis" d={path([70, 16], [70, 206], [316, 206])} />
      <path class="curve" d={path(at(0, 1), at(4.2, 3.1))} />
      {([[1, 1], [2, 3], [3, 2]] as const).map(([x, y]) => <g key={x}><path class="cut" d={path(at(x, y), at(x, x / 2 + 1))} /><Dot at={at(x, y)} r={7} /></g>)}
    </>
  )
}

/** Отрезок от (0; 0) до (5; 2) клетками: высоты 0, 0, 1, 1, 2, 2. */
const Pixels = () => {
  const S = 44
  const at = (c: number, r: number): Point => [36 + c * S, 160 - r * S]
  return (
    <>
      {count(18).map((i) => { const [c, r] = [i % 6, Math.floor(i / 6)]; const [x, y] = at(c, r); return <rect key={i} class={r === Math.round(c * 0.4) ? 'share a cell' : 'empty cell'} x={x} y={y - S} width={S} height={S} /> })}
      <path class="cut" d={path([at(0, 0)[0] + S / 2, at(0, 0)[1] - S / 2], [at(5, 2)[0] + S / 2, at(5, 2)[1] - S / 2])} />
      {count(6).map((c) => <Text key={c} x={at(c, 0)[0] + S / 2} y={186}>{Math.round(c * 0.4)}</Text>)}
    </>
  )
}

/** Клинья с площадями 2761 и 83. */
const Rose = () => {
  const [tip, r]: [Point, number] = [[MID, 216], 196]
  return (
    <>
      <path class="share b" d={wedge(tip, 60, 120, r)} /><path class="share c" d={wedge(tip, 60, 120, r * Math.sqrt(83 / 2761))} />
      <Text x={MID} y={88} class="tag">болезни</Text><Text x={MID} y={112} class="tag">2761</Text>
      <Text x={MID + 34} y={206} anchor="start" class="hot">раны 83</Text>
    </>
  )
}

/** Подъём 12 на 100 в настоящем масштабе и рядом 100 на 100. */
const Road = () => {
  const at = (x: number, y: number): Point => [36 + x * 1.6, 196 - y * 1.6]
  return (
    <>
      <path class="share a" d={`${path(at(0, 0), at(100, 0), at(100, 12))}Z`} />
      <path class="axis" d={path(at(0, 0), at(172, 0))} /><path class="hole" d={path(at(0, 0), at(100, 100), at(100, 0))} /><path class="cut" d={path(at(0, 0), at(172, 20.64))} />
      <Text x={at(50, 0)[0]} y={220}>100 метров</Text><Text x={at(100, 0)[0] + 10} y={at(0, 24)[1]} anchor="start" class="hot">12%</Text><Text x={at(100, 100)[0] + 10} y={at(0, 92)[1]} anchor="start" class="tag">100%</Text>
    </>
  )
}

/** Все способы набрать четыре доли из слогов в одну и в две. */
const Rhythm = () => (
  <>
    {[[1, 1, 1, 1], [1, 1, 2], [1, 2, 1], [2, 1, 1], [2, 2]].map((row, r) => {
      let x = 68
      return row.map((long, i) => { const at = x; x += long * 50; return <rect key={`${r}/${i}`} class={`share ${long === 2 ? 'c' : 'a'}`} x={at + 2} y={16 + r * 42} width={long * 50 - 4} height="28" rx="8" /> })
    })}
  </>
)

/** Квадраты, их разности и разности разностей. */
const Differences = () => {
  const rows = [[1, 4, 9, 16, 25], [3, 5, 7, 9], [2, 2, 2]]
  const at = (r: number, i: number): Point => [52 + i * 58 + r * 29, 52 + r * 66]
  return (
    <>
      {rows.slice(1).flatMap((row, r) => row.map((_, i) => <path key={`${r}/${i}`} class="axis" opacity=".5" d={path([at(r, i)[0] + 5, at(r, i)[1] + 12], [at(r + 1, i)[0] - 4, at(r + 1, i)[1] - 22]) + path([at(r, i + 1)[0] - 5, at(r, i)[1] + 12], [at(r + 1, i)[0] + 4, at(r + 1, i)[1] - 22])} />))}
      {rows.flatMap((row, r) => row.map((n, i) => <Text key={`${r}/${i}`} x={at(r, i)[0]} y={at(r, i)[1]} class={r === 2 ? 'hot' : 'tag'}>{n}</Text>))}
    </>
  )
}

/** Как часто числа начинаются с каждой цифры. */
const Benford = () => (
  <>
    {count(9).map((i) => { const share = Math.log10(1 + 1 / (i + 1)); return (
      <g key={i}><rect class={`share ${i ? 'a' : 'c'}`} x={24 + i * 33} y={196 - share * 540} width="25" height={share * 540} rx="3" /><Text x={36.5 + i * 33} y={218} class="tag">{i + 1}</Text></g>
    ) })}
    <Text x={58} y={46} anchor="start" class="hot">30%</Text><Text x={300} y={160} class="hot">4,6%</Text>
  </>
)

/** Восьмая часть глобуса: от полюса к экватору, четверть экватора, обратно. */
const Globe = () => {
  const [r, tilt] = [104, 22 * Math.PI / 180]
  const at = (lat: number, lon: number): Point => {
    const [f, l] = [lat * Math.PI / 180, lon * Math.PI / 180]
    return [MID + r * Math.cos(f) * Math.sin(l), 118 - r * (Math.cos(tilt) * Math.sin(f) - Math.sin(tilt) * Math.cos(f) * Math.cos(l))]
  }
  const side = (lon: number) => steps(90, 0, 24).map((lat) => at(lat, lon))
  const floor = steps(-45, 45, 24).map((lon) => at(0, lon))
  return (
    <>
      <circle class="share b" cx={MID} cy="118" r={r} opacity=".4" /><circle class="axis" cx={MID} cy="118" r={r} fill="none" />
      <path class="axis" d={path(...steps(-90, 90, 40).map((lon) => at(0, lon)))} fill="none" />
      <path class="share a" d={`${path(...side(-45), ...floor, ...side(45).reverse())}Z`} /><path class="cut" d={path(...side(-45), ...floor, ...side(45).reverse())} fill="none" />
      <Text x={MID} y={58} class="tag">90°</Text><Text x={MID - 42} y={134} class="tag">90°</Text><Text x={MID + 42} y={134} class="tag">90°</Text>
    </>
  )
}

/** Лучи солнца параллельны, поэтому угол у палки такой же, как в центре Земли. Угол нарисован больше, чем был. */
const Shadows = () => {
  const [centre, r, tilt]: [Point, number, number] = [[126, 226], 120, 26]
  const [syene, alex] = [toward(centre, 90, r), toward(centre, 90 - tilt, r)]
  const [low, tall] = [toward(centre, 90, r + 44), toward(centre, 90 - tilt, r + 44)]
  const arc = steps(20, 128, 30).map((a) => toward(centre, a, r))
  return (
    <>
      <path class="share b" d={`${path(...arc, centre)}Z`} opacity=".5" /><path class="axis" d={path(...arc)} fill="none" />
      <path class="hole" d={path(centre, syene) + path(centre, alex)} />
      <path class="share c" d={wedge(centre, 90 - tilt, 90, 46)} /><path class="share c" d={wedge(tall, 270 - tilt, 270, 34)} />
      <Arrow from={[low[0], 8]} to={[low[0], low[1] - 3]} class="jump two" /><Arrow from={[tall[0], 8]} to={[tall[0], syene[1] + 22]} class="jump two" />
      <path class="cut" d={path(syene, low) + path(alex, tall)} />
      <Text x={106} y={90} anchor="end" class="tag">Сиена</Text><Text x={208} y={96} anchor="start" class="tag">Александрия</Text>
    </>
  )
}

/** Плитки вокруг одной точки: углы 60, 90, 120 и 108 градусов. */
const Tiles = () => (
  <>
    {([[3, 6, 60, 36], [4, 4, 90, 31], [6, 3, 120, 21], [5, 3, 108, 24]] as const).map(([sides, tiles, angle, side], k) => {
      const at: Point = [44 + k * 82, 96]
      return (
        <g key={sides}>
          {count(tiles).map((t) => {
            const points: Point[] = [at]
            let turn = 90 + (sides === 5 ? 18 : 0) + t * angle
            for (let i = 0; i < sides - 1; i++) { points.push(toward(points[i]!, turn, side)); turn += 360 / sides }
            return <path key={t} class={`cell share ${'abc'[sides === 6 || sides === 5 ? t : t % 2]}`} d={`${path(...points)}Z`} />
          })}
          <Text x={at[0]} y={k % 2 ? 176 : 196} class={sides === 5 ? 'hot' : 'tag'}>{`${tiles} × ${angle}°`}</Text>
        </g>
      )
    })}
    <Text x={44 + 3 * 82} y={200}>щель</Text>
  </>
)

/** Край Земли и верёвка над ним. */
const Rope = () => {
  const centre: Point = [MID, 392]
  const arc = (r: number) => steps(56, 124, 40).map((a) => toward(centre, a, r))
  return (
    <>
      <path class="share b" d={`${path(...arc(262), [0, 236], [335, 236])}Z`} opacity=".6" /><path class="axis" d={path(...arc(262))} fill="none" />
      <path class="curve" d={path(...arc(312))} />
      <Arrow from={[MID, 108]} to={[MID, 83]} class="cut" head={7} /><Arrow from={[MID, 104]} to={[MID, 128]} class="cut" head={7} />
      <Text x={MID + 16} y={112} anchor="start" class="hot">16 см</Text><Text x={MID} y={196} class="tag">Земля</Text><Text x={MID} y={58}>на метр длиннее</Text>
    </>
  )
}

/** 22 иголки вдвое короче полосы, поперёк линий легли 7. */
const NEEDLES = [
  [30, 40, 20], [70, 22, 70], [112, 38, 80], [150, 34, 150], [196, 44, 45], [238, 57, 120], [286, 30, 10], [310, 63, 60],
  [36, 92, 130], [78, 112, 75], [120, 95, 35], [164, 88, 165], [205, 124, 95], [246, 96, 25], [292, 103, 110],
  [28, 150, 55], [66, 178, 100], [108, 156, 15], [152, 183, 65], [198, 160, 140], [242, 186, 50], [298, 152, 85],
] as const
const Needles = () => (
  <>
    {[4, 64, 124, 184].map((y) => <path key={y} class="axis" d={`M12 ${y + 0.5}H323`} opacity=".7" />)}
    {NEEDLES.map(([x, y, angle], i) => {
      const [a, b] = [toward([x, y], angle, 15), toward([x, y], angle + 180, 15)]
      const across = [4, 64, 124, 184].some((line) => (a[1] - line) * (b[1] - line) < 0)
      return <path key={i} class={across ? 'cut' : 'jump'} d={path(a, b)} style={across ? { strokeWidth: 3.4 } : undefined} />
    })}
  </>
)

/** Два треугольника с выпуклыми сторонами, повёрнутые по-разному, между полом и доской. */
const Rollers = () => {
  const w = 116
  const roller = (x: number, turn: number, name: string) => {
    const corners = count(3).map((i) => toward([0, 0], 90 + turn + i * 120, w / Math.sqrt(3)))
    const edge = corners.flatMap((c, i) => { const [p, q] = [corners[(i + 1) % 3]!, corners[(i + 2) % 3]!]; const from = Math.atan2(c[1] - p[1], p[0] - c[0]) * 180 / Math.PI; let to = Math.atan2(c[1] - q[1], q[0] - c[0]) * 180 / Math.PI; if (to < from) to += 360; return steps(from, to, 20).map((a) => toward(c, a, w)) })
    const drop = 176 - Math.max(...edge.map((p) => p[1]))
    return <path class={`cell share ${name}`} d={`${path(...edge.map(([ex, ey]): Point => [x + ex, ey + drop]))}Z`} />
  }
  return (
    <>
      <path class="axis" d="M14 176H321" /><rect class="share c" x="30" y={176 - w - 16} width="276" height="16" rx="4" />
      {roller(96, 0, 'a')}{roller(238, 24, 'b')}
      <Arrow from={[130, 26]} to={[206, 26]} />
    </>
  )
}

/** Треугольник 3, 4, 5 и два серпика над его короткими сторонами. */
const Lunes = () => {
  const [a, b, c] = ['68 176', '268 176', '140 80']
  return (
    <>
      <path class="share a" d={`M${a}L${c}L${b}Z`} />
      <path class="share c" d={`M${a}A60 60 0 0 1 ${c}A100 100 0 0 0 ${a}Z`} /><path class="share c" d={`M${c}A80 80 0 0 1 ${b}A100 100 0 0 0 ${c}Z`} />
      <path class="hole" d={`M${a}A100 100 0 0 1 ${b}`} />
      <Text x={116} y={142} anchor="start" class="tag">3</Text><Text x={194} y={138} anchor="end" class="tag">4</Text><Text x={168} y={200}>5</Text>
    </>
  )
}

/** Снежинка после трёх замен, внутри первый треугольник. */
const Snowflake = () => {
  const start = count(3).map((i) => toward([MID, 122], 90 - i * 120, 106))
  let edge: Point[] = start
  for (let turn = 0; turn < 3; turn++) {
    edge = edge.flatMap((p, i) => {
      const q = edge[(i + 1) % edge.length]!
      const [dx, dy] = [(q[0] - p[0]) / 3, (q[1] - p[1]) / 3]
      const [s, t]: Point[] = [[p[0] + dx, p[1] + dy], [p[0] + 2 * dx, p[1] + 2 * dy]]
      const [cos, sin] = [0.5, -Math.sqrt(3) / 2]
      return [p, s!, [s![0] + dx * cos - dy * sin, s![1] + dx * sin + dy * cos], t!]
    })
  }
  return <><path class="share c" d={`${path(...edge)}Z`} /><path class="share a" d={`${path(...start)}Z`} /></>
}

/** Одинаковые столбы вдвое ближе и вдвое дальше, на стекле первый вдвое выше. */
const Window = () => {
  const [eye, floor]: [number, number] = [26, 186]
  const post = (x: number) => <path class="cut" d={`M${x} ${floor}V${floor - 128}`} style={{ strokeWidth: 5 }} />
  return (
    <>
      <path class="axis" d={`M14 ${floor}H321`} />
      <path class="hole" d={`M${eye} ${floor}L166 ${floor - 128}M${eye} ${floor}L306 ${floor - 128}`} />
      <rect class="share b" x="92" y="104" width="8" height="82" />
      {post(166)}{post(306)}
      <Dot at={[eye, floor]} r={7} /><Dot at={[96, floor - 64]} /><Dot at={[96, floor - 32]} />
      <Text x={96} y={94} class="tag">стекло</Text><Text x={eye} y={214}>глаз</Text><Text x={166} y={44}>столб</Text><Text x={304} y={44}>такой же</Text>
    </>
  )
}

/** Рычаги: от приколотого конца до карандаша втрое дальше, чем до острия. */
const Pantograph = () => {
  const [pin, joint, pencil]: Point[] = [[26, 186], [120, 30], [230, 150]]
  const part = (a: Point, b: Point, k: number): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
  const elbow = part(pin!, joint!, 1 / 3)
  const tip = part(pin!, pencil!, 1 / 3)
  const star = ([x, y]: Point, k: number) => `${path(...count(10).map((i) => toward([x + 10 * k, y + 4 * k], 90 + i * 36, (i % 2 ? 4.4 : 10) * k)))}Z`
  return (
    <>
      <path class="share a" d={star(tip, 1)} /><path class="share a" d={star(pencil!, 3)} />
      <path class="hole" d={path(pin!, pencil!)} />
      <path class="outline" d={path(pin!, joint!, pencil!) + path(elbow, tip, part(joint!, pencil!, 1 / 3))} />
      <Dot at={pin!} r={7} /><Dot at={joint!} r={4} class="weight" /><Dot at={elbow} r={4} class="weight" /><Dot at={part(joint!, pencil!, 1 / 3)} r={4} class="weight" /><Dot at={tip} /><Dot at={pencil!} />
      <Text x={72} y={206} class="hot">1</Text><Text x={150} y={190} class="hot">3</Text>
    </>
  )
}

/** Стрелка ищет 30°: 45, 18,43, 32,47, 25,34. */
const Needle = () => {
  const [pin, r]: [Point, number] = [[58, 206], 204]
  const stops = [45, 45 - 26.565, 45 - 26.565 + 14.036, 45 - 26.565 + 14.036 - 7.125]
  return (
    <>
      <path class="axis" d="M44 206H315" /><path class="hole" d={path(...steps(0, 58, 30).map((a) => toward(pin, a, r)))} />
      {stops.map((a, i) => <g key={a}><path class="jump two" d={path(pin, toward(pin, a, r))} opacity={0.45 + i * 0.12} /><Text x={toward(pin, a, r + 16)[0]} y={toward(pin, a, r + 16)[1] + 6} class="tag">{i + 1}</Text></g>)}
      <path class="cut" d={path(pin, toward(pin, 30, r)) + path(toward(pin, 30, r), [toward(pin, 30, r)[0], 206])} style={{ strokeWidth: 3 }} />
      <Text x={toward(pin, 30, r)[0] - 10} y={176} anchor="end" class="hot">sin 30°</Text>
    </>
  )
}

/** Две ровные волны и их сумма. */
const Waves = () => {
  const wave = (y: number, f: (t: number) => number) => path(...count(141).map((i): Point => [36 + i * 2, y - f(i / 140 * 4 * Math.PI)]))
  const [slow, fast] = [(t: number) => 22 * Math.sin(t), (t: number) => 11 * Math.sin(3 * t)]
  return (
    <>
      <path class="curve two" d={wave(36, slow)} /><path class="curve two" d={wave(96, fast)} /><path class="curve" d={wave(180, (t) => slow(t) + fast(t))} />
      <Text x={18} y={102} class="tag">+</Text><Text x={18} y={186} class="tag">=</Text>
    </>
  )
}

/** Дуга длиной в радиус. */
const Radian = () => {
  const [centre, r, one]: [Point, number, number] = [[150, 118], 102, 180 / Math.PI]
  return (
    <>
      <circle class="axis" cx={centre[0]} cy={centre[1]} r={r} fill="none" opacity=".6" />
      <path class="share a" d={wedge(centre, 0, one, r)} /><path class="cut" d={path(toward(centre, 0, r), centre) + path(...steps(0, one, 30).map((a) => toward(centre, a, r)))} style={{ strokeWidth: 3.4 }} fill="none" />
      <Text x={200} y={140} class="hot">r</Text><Text x={toward(centre, 30, r + 16)[0]} y={toward(centre, 30, r + 16)[1] + 6} class="hot">r</Text><Text x={toward(centre, 28, 56)[0]} y={toward(centre, 28, 56)[1] + 6} class="tag">57,3°</Text>
    </>
  )
}

/** Лучи вдоль оси параболы сходятся в фокусе. */
const Dish = () => {
  const [low, focus] = [212, 62]
  const at = (x: number): Point => [MID + x, low - x * x / (4 * focus)]
  return (
    <>
      <path class="curve" d={path(...steps(-134, 134, 60).map(at))} />
      {[-112, -74, -38, 38, 74, 112].map((x) => <g key={x}><path class="jump two" d={path([MID + x, 12], at(x))} /><Arrow from={at(x)} to={[MID + x * 0.09, low - focus + (at(x)[1] - low + focus) * 0.09]} /></g>)}
      <Dot at={[MID, low - focus]} r={8} />
    </>
  )
}

/** Точка в четырёх сантиметрах от края и сгибы, которые кладут край на точку. */
const Creases = () => {
  const cm = 22
  const at = (x: number, y: number): Point => [MID + x * cm, 212 - y * cm]
  return (
    <>
      <clipPath id="sheet"><rect x={at(-7, 0)[0]} y={at(0, 9)[1]} width={14 * cm} height={9 * cm} /></clipPath>
      <rect class="empty" x={at(-7, 0)[0]} y={at(0, 9)[1]} width={14 * cm} height={9 * cm} />
      <g clip-path="url(#sheet)">{count(21).map((i) => { const t = (i - 10) * 0.7; const y = (x: number) => t * x / 4 - t * t / 8 + 2; return <path key={i} class="jump two" d={path(at(-7, y(-7)), at(7, y(7)))} opacity=".75" /> })}</g>
      <path class="cut" d={path(at(-7, 0), at(7, 0))} /><Dot at={at(0, 4)} r={7} />
    </>
  )
}

/** Цепь и парабола с теми же концами и тем же провисом. */
const Chain = () => {
  const [a, half, top] = [44, 104, 16]
  const hang = (x: number) => a * (Math.cosh(x / a) - 1)
  const low = top + hang(half)
  const at = (x: number, y: number): Point => [MID + x, low - y]
  return (
    <>
      <path class="hole" d={path(...steps(-half, half, 60).map((x) => at(x, hang(half) * (x / half) ** 2)))} style={{ stroke: 'var(--text)' }} />
      {count(41).map((i) => { const x = Math.sign(i - 20) * a * Math.asinh(Math.abs(i - 20) / 20 * Math.sinh(half / a)); return <Dot key={i} at={at(x, hang(x))} r={3.6} class="weight" /> })}
      <Dot at={at(-half, hang(half))} r={6} /><Dot at={at(half, hang(half))} r={6} />
      <Text x={MID} y={92}>пунктир: парабола</Text><Text x={MID} y={116} class="tag">бусины: цепь</Text>
    </>
  )
}

/** Шаги вниз по y = (x − 3)^2 + 2 из точки 7, каждый в четверть уклона. */
const Descent = () => {
  const f = (x: number) => (x - 3) ** 2 + 2
  const at = (x: number, y = f(x)): Point => [36 + x * 36, 200 - y * 9.6]
  return (
    <>
      <path class="axis" d={path(at(0, 0), at(8, 0))} /><path class="curve" d={path(...steps(-0.1, 7.2, 60).map((x) => at(x)))} />
      {[[7, 5], [5, 4], [4, 3.5]].map(([a, b]) => <path key={a} class="cut" d={path(at(a!), at(b!))} />)}
      {[7, 5, 4, 3.5, 3.25].map((x) => <g key={x}><path class="hole" d={path(at(x), at(x, 0))} opacity=".6" /><Dot at={at(x)} r={x > 3.5 ? 7 : 4.5} /></g>)}
      {[7, 5, 4, 3].map((x) => <Text key={x} x={at(x)[0]} y={222} class={x === 3 ? 'hot' : ''}>{x}</Text>)}
    </>
  )
}

export const sketches: Record<string, () => VNode> = {
  benford: Benford, chain: Chain, creases: Creases, descent: Descent, differences: Differences, dish: Dish, fences: Fences, globe: Globe, lunes: Lunes, misses: Misses, needle: Needle, needles: Needles,
  pantograph: Pantograph, pixels: Pixels, plan: Plan, radian: Radian, rays: Rays, rhythm: Rhythm, river: River, road: Road, rollers: Rollers, rope: Rope, rose: Rose, shadows: Shadows, snowflake: Snowflake,
  tiles: Tiles, waves: Waves, web: Web, window: Window,
}
