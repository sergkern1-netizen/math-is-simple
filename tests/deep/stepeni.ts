import { read } from '../math'
import { range, same, type Shown } from './tools'

/** Числа с экрана без округления: степени здесь длиннее, чем помещается в обычное число. */
const whole = (text: string) => text.match(/\d+/g)!.map(BigInt)

export const checks: Record<string, (shown: Shown) => boolean> = {
  'powers+/fillings': ({ n: [doughs, fillings], value }) => {
    let pancakes = range(1, doughs!).map((dough) => `тесто ${dough}`)
    for (const filling of range(1, fillings!)) pancakes = pancakes.flatMap((pancake) => [pancake, `${pancake} + ${filling}`])
    return new Set(pancakes).size === value
  },
  'powers+/with-digit': ({ n: [length, from, to, wanted], value }) => {
    let codes = ['']
    for (let place = 0; place < length!; place++) codes = codes.flatMap((code) => range(from!, to!).map((digit) => code + digit))
    return codes.filter((code) => code.includes(String(wanted))).length === value
  },
  'powers+/last-digit': ({ lines, value }) => { const [a, n] = whole(lines[0]!) as [bigint, bigint]; return String(a ** n).at(-1) === String(value) },
  'powers+/lilies': ({ n: [days, start], value }) => {
    let pond = 1
    for (let day = 0; day < days!; day++) pond *= 2
    let day = 0
    for (let now = start!; now < pond; now *= 2) day++
    return day === value
  },

  'roots+/between': ({ n: [low, high], value }) => range(1, 400).filter((x) => Math.sqrt(x) > low! && Math.sqrt(x) < high!).length === value,
  'roots+/two-clues': ({ n: [square], value }) => range(0, 200).find((x) => x * x === square) === value,
  'roots+/hidden-pairs': ({ lines, value }) => same(read(lines[0]!.split(' = ')[0]!), value),
  'roots+/corners': ({ n, value }) => {
    let sum = n[0]!
    for (let odd = n[1]!; odd <= n.at(-1)!; odd += n[2]! - n[1]!) sum += odd
    return n[3]! - n[2]! === n[2]! - n[1]! && value * value === sum
  },

  'power-rules+/one-base': ({ lines, value }) => { const [a, m, b, n, base] = whole(lines[0]!) as [bigint, bigint, bigint, bigint, bigint]; return a ** m * b ** n === base ** BigInt(value) },
  'power-rules+/copies': ({ lines, value }) => {
    const [count, a, n, base] = whole(lines.join(' ')) as [bigint, bigint, bigint, bigint]
    return range(1, Number(count)).reduce((sum) => sum + a ** n, 0n) === base ** BigInt(value)
  },
  'power-rules+/biggest': ({ lines, value }) => {
    const [n, a, m] = whole(lines[2]!) as [bigint, bigint, bigint]
    return range(1, 400).filter((x) => BigInt(x) ** n < a ** m).at(-1) === value
  },
  'power-rules+/length': ({ lines, value }) => { const [a, m, b, n] = whole(lines[1]!) as [bigint, bigint, bigint, bigint]; return String(a ** m * b ** n).length === value },
}
