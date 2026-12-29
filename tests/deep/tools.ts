import { close, read } from '../math'

/** То, что видит человек: строки примера, числа в них, чертёж и ответ приложения. */
export interface Shown { lines: string[]; n: number[]; value: number; labels: Record<string, string>; size: Record<string, number> }

export const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
export const num = (text = '') => Number(text.replace('−', '-').replace('°', '').replace(',', '.'))
export const same = (a: number, b: number) => close(a, b)

/** Решает систему перебором по прямой: из каждой строки «левая = правая» получается линейное уравнение. */
export function solve(rows: string[]): { x: number; y: number } {
  const [first, second] = rows.map((row) => {
    const [left, right] = row.split(' = ') as [string, string]
    const at = (x: number, y: number) => read(left, { x, y }) - read(right, { x, y })
    const c = at(0, 0)
    return { a: at(1, 0) - c, b: at(0, 1) - c, c }
  }) as [{ a: number; b: number; c: number }, { a: number; b: number; c: number }]
  const d = first.a * second.b - second.a * first.b
  return { x: (first.b * second.c - second.b * first.c) / d, y: (second.a * first.c - first.a * second.c) / d }
}

/** Меры по самому чертежу scheme: место точки A стоит в size под именами Ax и Ay. */
export const far = (size: Record<string, number>, [a, b]: string) => Math.hypot(size[`${a}x`]! - size[`${b}x`]!, size[`${a}y`]! - size[`${b}y`]!)
/** Угол при средней точке, в градусах. */
export const turn = (size: Record<string, number>, [a, b, c]: string) => {
  const [p, q] = [a, c].map((end) => [size[`${end}x`]! - size[`${b}x`]!, size[`${end}y`]! - size[`${b}y`]!] as const) as [readonly [number, number], readonly [number, number]]
  return Math.acos(Math.min(1, Math.max(-1, (p[0] * q[0] + p[1] * q[1]) / Math.hypot(...p) / Math.hypot(...q)))) * 180 / Math.PI
}

/** Что на чертеже scheme неправда: подписанные длины не в одном масштабе, угол не тот, в draw неизвестная команда или точка. */
export function wrongScheme(size: Record<string, number>, labels: Record<string, string>, draw: string, known: string[], value?: number): string[] {
  const bad: string[] = []
  const points = new Set(Object.keys(size).filter((key) => /^[A-Z]x$/.test(key)).map((key) => key[0]!))
  for (const text of draw.split(';').map((one) => one.trim()).filter(Boolean)) {
    const [what = '', ...args] = text.replace(/\s*\?\w+$/, '').split(/\s+/)
    if (!known.includes(what)) bad.push(`нет команды «${what}»`)
    const names = what === 'part' || what === 'name' ? args.slice(0, 1) : args
    for (const name of names.join('')) if (!points.has(name)) bad.push(`нет точки ${name} в «${text}»`)
    if (what === 'right') for (const name of args) if (Math.abs(turn(size, name) - 90) > 0.6) bad.push(`угол ${name} не прямой: ${turn(size, name)}`)
    if (/^tick/.test(what)) for (const name of args) if (Math.abs(far(size, name) / far(size, args[0]!) - 1) > 0.015) bad.push(`${name} и ${args[0]} не равны`)
  }
  for (const key of Object.keys(labels)) for (const name of key.replace(/^in /, '')) if (!points.has(name)) bad.push(`подпись «${key}» у неизвестной точки`)
  if (size.free) return bad
  /** «5», «40°», «√8», «2√3», а под знаком вопроса стоит ответ. */
  const amount = (text: string) => {
    const [, k, root] = /^(\d+(?:,\d+)?)?(?:√(\d+))?°?$/.exec(text) ?? []
    return text === '?' || text === '?°' ? value : k || root ? (k ? num(k) : 1) * Math.sqrt(root ? Number(root) : 1) : undefined
  }
  const scales: [string, number][] = []
  for (const [key, text] of Object.entries(labels)) {
    const n = amount(text)
    if (n === undefined || key.startsWith('in ')) continue
    if (key.length === 2) scales.push([key, n / far(size, key)])
    if (key.length === 3 && Math.abs(turn(size, key) - n) > 0.7) bad.push(`угол ${key}: подписано ${n}, на чертеже ${turn(size, key).toFixed(1)}`)
  }
  for (const [key, k] of scales) if (Math.abs(k / scales[0]![1] - 1) > 0.02) bad.push(`${key} не в масштабе с ${scales[0]![0]}`)
  return bad
}
