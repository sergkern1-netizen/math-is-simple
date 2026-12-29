import { read } from '../math'
import { range, same, type Shown } from './tools'

/** Показатель, который из base делает aim, найденный половинным делением. */
function power(base: number, aim: number): number {
  let [low, high] = [0, 64]
  for (let i = 0; i < 100; i++) { const middle = (low + high) / 2; if (base ** middle < aim) low = middle; else high = middle }
  return low
}

export const checks: Record<string, (shown: Shown) => boolean> = {
  // Час за часом, пока справа не станет столько же, сколько слева.
  'sequence+/race': ({ lines, value }) => {
    let [left, right] = lines[0]!.match(/\d+/g)!.map(Number) as [number, number]
    const [slow, fast] = [lines[1]!, lines[2]!].map((line) => Number(line.match(/\d+/)![0])) as [number, number]
    let hours = 0
    for (; right < left; hours++) { left *= slow; right *= fast }
    return /Слева за час/.test(lines[1]!) && /справа/.test(lines[2]!) && left === right && hours === value
  },
  // Подбираем шаг, при котором от одного известного числа попадаешь ровно в другое, и идём дальше по одному.
  'sequence+/two-known': ({ lines, value }) => {
    const [i, u, j, v] = lines[1]!.match(/\d+/g)!.map(Number) as [number, number, number, number]
    const k = Number(lines[2]!.match(/\d+/)![0])
    const walk = (from: number, to: number, start: number, step: number) => { let x = start; for (let place = from; place < to; place++) x += step; return x }
    const steps = range(-60, 60).filter((step) => walk(i, j, u, step) === v)
    return steps.length === 1 && i < j && j < k && walk(j, k, v, steps[0]!) === value
  },
  // Все длины и все пропуски подряд. Пропуск последнего числа от полной суммы не отличить, такого вопроса быть не должно.
  'sequence+/missed': ({ lines, value }) => {
    const total = Number(lines[2]!.match(/\d+/)![0])
    const fit = range(2, 80).flatMap((n) => { const sum = range(1, n).reduce((a, b) => a + b); return range(1, n).filter((x) => sum - x === total) })
    return fit.length === 1 && fit[0] === value
  },
  'sequence+/doubling': ({ lines, value }) => {
    const [a, b, c, end] = lines[1]!.match(/\d+/g)!.map(Number) as [number, number, number, number]
    let sum = 0
    let x = a
    for (; x < end; x *= 2) sum += x
    return b === 2 * a && c === 2 * b && x === end && sum + end === value
  },

  'logarithm+/nested': ({ lines, value }) => {
    const [, outer, inner, right] = lines[0]!.match(/^log_(\d+) \(log_(\d+) x\) = (\d+)$/)!.map(Number) as [number, number, number, number]
    return Math.abs(power(outer, power(inner, value)) - right) < 1e-6
  },
  'logarithm+/two-bases': ({ lines, value }) => {
    const [left, right] = lines[0]!.split(' = ') as [string, string]
    const fit = range(2, 9999).filter((x) => Math.abs(read(left, { x }) - read(right)) < 1e-9)
    return fit.length === 1 && fit[0] === value
  },
  'logarithm+/chain': ({ lines, value }) => {
    const logs = [...lines.join(' ').matchAll(/log_(\d+) (\d+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const)
    const [first, second, end] = logs as [readonly [number, number], readonly [number, number], readonly [number, number]]
    let product = 1
    for (let base = first[0]; base < end[1]; base++) product *= Math.log(base + 1) / Math.log(base)
    return logs.length === 3 && first[1] === first[0] + 1 && second[0] === first[1] && second[1] === second[0] + 1 && end[1] === end[0] + 1 && Math.abs(product - value) < 1e-9
  },
  // Число выписано целиком, цифры сосчитаны. Подсказка про логарифм проверена отдельно.
  'logarithm+/digits': ({ lines, value }) => {
    const [, hinted, hint] = lines[0]!.match(/log_10 (\d+) — это почти (0,\d+)/)!
    const [base, times] = lines[1]!.match(/(\d+)\^(\d+)/)!.slice(1) as [string, string]
    return hinted === base && Math.abs(Math.log10(Number(base)) - read(hint!)) < 0.0005 && String(BigInt(base) ** BigInt(times)).length === value && same(Math.floor(Number(times) * read(hint!)) + 1, value)
  },
}
