import { show } from '../engine/expr'
import { count, Grip, MID, Text, type ModelProps } from './grip'

/** Живые картинки, где числа видно поштучно: десятки, ряды, прыжки, плитка и столбики. */

/**
 * Перенос десятка: слева tens полных столбиков, справа рамка на десять клеток. В ней a своих кубиков и x приехавших,
 * рядом ждут остальные из b. Полная рамка сама становится десятком.
 */
export function Places({ v }: ModelProps) {
  const { tens = 2, a = 7, b = 5, x = 0 } = v
  const [s, top] = [15, 20]
  const full = a + x === 10
  const cube = (px: number, py: number, name: string, key: string) => <rect key={key} class={`cell ${name}`} x={px} y={py} width={s} height={s} rx="3" />
  const frame = 34 + tens * 24 + 18
  return (
    <>
      {count(tens).flatMap((t) => count(10).map((i) => cube(26 + t * 24, top + i * s, 'share a', `${t}-${i}`)))}
      {count(10).map((i) => cube(frame, top + (9 - i) * s, i < a ? (full ? 'share a' : 'share b') : i < a + x ? 'share c' : 'hole', `f${i}`))}
      {full && <path class="fits" fill="none" d={`M${frame - 4} ${top - 4}h${s + 8}v${10 * s + 8}h${-s - 8}Z`} />}
      {count(b - x).map((i) => cube(256 + (i % 2) * 20, top + 9 * s - Math.floor(i / 2) * 20, 'share c', `r${i}`))}
      <Text x={26 + (tens * 24 - 9) / 2} y={top + 10 * s + 26}>{tens * 10}</Text>
      <Text x={frame + s / 2} y={top + 10 * s + 26} class="hot">{a + x}</Text>
      {b > x && <Text x={273} y={top + 10 * s + 26}>{b - x}</Text>}
    </>
  )
}

/** n кубиков рядами по w. Полные ряды одного цвета, неполный другого, а места, которых ему не хватило, пустые. */
export function Rows({ v, hold, names, onRest }: ModelProps) {
  const { n = 12, w = 4, mw = w } = v
  const lines = Math.ceil(n / w)
  const room = names.top === undefined ? 0 : 22
  const tall = (hold.slider ? 178 : 208) - room
  const s = Math.min(30, 290 / mw, tall / lines)
  const [left, top] = [MID - w * s / 2, 8 + room + (tall - lines * s) / 2]
  const whole = Math.floor(n / w) * w
  return (
    <>
      {names.top !== undefined && <Text x={MID} y={18}>{names.top}</Text>}
      {count(lines * w).map((i) => <rect key={i} class={`cell ${i < whole ? 'share a' : i < n ? 'share c' : 'hole'}`} x={left + (i % w) * s} y={top + Math.floor(i / w) * s} width={s} height={s} rx={Math.min(5, s / 5)} />)}
      <Grip x={left + w * s} y={top + lines * s / 2} pulls={[[hold.w, (px) => (px - MID) * 2 / s]]} onRest={onRest} />
    </>
  )
}

/** Два ряда прыжков от нуля, a сверху и b снизу, до места x. Где приземлились оба, черта. */
export function Hops({ v, hold, onRest }: ModelProps) {
  const { a = 4, b = 6, x = 0, to = 30 } = v
  const at = (n: number) => 22 + n / to * 291
  const y = 112
  const arcs = (step: number, up: number, name: string) => count(Math.floor(x / step)).map((i) => (
    <path key={i} class={name} d={`M${at(i * step)} ${y - 6 * up}Q${at((i + 0.5) * step)} ${y - up * (18 + step * 291 / to * 0.7)} ${at((i + 1) * step)} ${y - 6 * up}`} />
  ))
  const both = count(Math.floor(x) + 1).filter((n) => n > 0 && n % a === 0 && n % b === 0)
  return (
    <>
      <path class="axis" d="M8 112H327" />
      {count(to + 1).map((n) => <path key={n} class={n % a === 0 || n % b === 0 ? 'tick big' : 'tick'} d={`M${at(n)} ${y - 6}v12`} />)}
      {arcs(a, 1, 'jump')}{arcs(b, -1, 'jump two')}
      {both.map((n) => <path key={n} class="fits" d={`M${at(n)} ${y - 44}v88`} />)}
      <Text x={22} y={30} anchor="start">по {a}</Text><Text x={22} y={208} anchor="start">по {b}</Text>
      <Text x={Math.min(300, Math.max(60, at(x)))} y={208} class="hot">{show(x)}</Text>
      <Grip x={at(x)} y={y} pulls={[[hold.x, (px) => (px - 22) / 291 * to]]} onRest={onRest} />
    </>
  )
}

/** Прямоугольник w × h, который выкладывают квадратной плиткой s × s. Что не закрылось, остаётся пустым. */
export function Cover({ v, hold }: ModelProps) {
  const { w = 12, h = 8, s = 1 } = v
  const u = Math.min(290 / w, (hold.slider ? 160 : 190) / h)
  const [left, top] = [MID - w * u / 2, 12]
  const [across, down] = [Math.floor(w / s), Math.floor(h / s)]
  const fits = w % s === 0 && h % s === 0
  return (
    <>
      <path class="empty" d={`M${left} ${top}h${w * u}v${h * u}h${-w * u}Z`} />
      {count(across * down).map((i) => <rect key={i} class={`cell share ${fits ? 'a' : 'b'}`} x={left + (i % across) * s * u} y={top + Math.floor(i / across) * s * u} width={s * u} height={s * u} rx="3" />)}
      <path class="outline" d={`M${left} ${top}h${w * u}v${h * u}h${-w * u}Z`} />
      <Text x={left + w * u - 2} y={top + h * u + 22} anchor="end">{w}</Text>
      <Text x={left - 8} y={top + h * u - 4} anchor="end">{h}</Text>
    </>
  )
}

/** Четыре столбика и черта на высоте x. Что выше черты, другого цвета, чего до неё не хватает, пустое. */
export function Columns({ v, hold, onRest }: ModelProps) {
  const { a = 0, b = 0, c = 0, d = 0, x = 0, to = 10 } = v
  const [bottom, wide, step] = [208, 44, 62]
  const u = 184 / to
  const at = (n: number) => bottom - n * u
  const cells = (i: number, from: number, till: number, name: string) => count(till - from).map((n) => <rect key={`${name}${n}`} class={`cell ${name}`} x={40 + i * step} y={at(from + n + 1)} width={wide} height={u} rx="3" />)
  return (
    <>
      {[a, b, c, d].map((tall, i) => (
        <g key={i}>{cells(i, 0, Math.min(tall, x), 'share a')}{cells(i, Math.min(tall, x), tall, 'share c')}{cells(i, tall, x, 'hole')}<Text x={40 + i * step + wide / 2} y={228}>{tall}</Text></g>
      ))}
      <path class="axis" d={`M28 ${bottom}H290`} />
      <path class="cut" d={`M28 ${at(x)}H300`} />
      <Grip x={302} y={at(x)} pulls={[[hold.x, (_, y) => (bottom - y) / u]]} onRest={onRest} />
    </>
  )
}
