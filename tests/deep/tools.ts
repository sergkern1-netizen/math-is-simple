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
