import { read } from '../math'
import { num, range, same, type Shown } from './tools'

/** Все дроби, которые человек мог бы перебрать: верх и низ до limit. */
const fractions = (limit: number) => range(2, limit).flatMap((low) => range(1, low - 1).map((up) => [up, low] as const))
const reducible = (up: number, low: number) => range(2, up).some((k) => up % k === 0 && low % k === 0)
/** Записи вида 3/4 в тексте. */
const slashes = (text: string) => text.match(/\d+\/\d+/g)!.map((t) => t.split('/').map(Number) as [number, number])
/** Число с запятой, на которое кончается строка. */
const last = (line: string) => read(line.match(/\d+(?:,\d+)?(?=\D*$)/)![0])
const grams = (line: string) => Math.round(last(line) * 1000)
const percents = (text: string) => text.match(/\d+(?=%)/g)!.map(Number)

export const checks: Record<string, (shown: Shown) => boolean> = {
  // Вес подставлен обратно в рассказ.
  'frac+/fish': ({ lines, n: [kg], value }) => same(kg! + read(lines[1]!.match(/\d+\/\d+/)![0]) * value, value) && value > kg!,
  'frac+/equal': ({ n: [a, b], value }) => {
    let found = 0
    for (const up of range(10, 99)) for (const low of range(10, 99)) if (up * b! === low * a!) found++
    return found === value
  },
  'frac+/added': ({ n: [a, b, c, d], value }) => {
    const fit = range(1, 500).filter((x) => (a! + x) * d! === (b! + x) * c!)
    return fit.length === 1 && fit[0] === value
  },
  'frac+/irreducible': ({ n: [low, from, to], value }) => to === low! - 1 && range(from!, to).filter((up) => !reducible(up, low!)).length === value,

  // Глоток за глотком: сколько в чашке кофе и сколько молока, пока чашка не опустеет.
  'frac-add+/coffee': ({ lines, value }) => {
    const sips = slashes(lines.slice(0, 3).join(' ')).map(([up, low]) => up / low)
    let [milk, drunk] = [0, 0]
    for (const sip of sips) {
      drunk += milk * sip
      milk += sip - milk * sip
    }
    return sips.length === 2 && /выпили всё/.test(lines[2]!) && same(drunk + milk, value)
  },
  'frac-add+/middle': ({ lines, value }) => {
    const [from, to] = slashes(lines[1]!).map(([up, low]) => up / low) as [number, number]
    return from < to && same(value - from, to - value)
  },
  'frac-add+/chain': ({ lines, value }) => {
    const parts = [...lines.join(' ').matchAll(/(\d+)\/\((\d+) × (\d+)\)/g)].map((m) => m.slice(1).map(Number) as [number, number, number])
    const [[top, a, b], second, end] = parts as [[number, number, number], [number, number, number], [number, number, number]]
    let sum = 0
    let from = a
    for (; from <= end[1]; from += b - a) sum += top / (from * (from + b - a))
    return parts.length === 3 && second.join() === [top, b, 2 * b - a].join() && end[0] === top && from === end[2] && same(sum, value)
  },
  'frac-add+/between': ({ lines, value }) => {
    const [[a, b], [c, d]] = slashes(lines[1]!) as [[number, number], [number, number]]
    for (const low of range(2, 60)) {
      const inside = range(1, low - 1).filter((up) => up * b > a * low && up * d < c * low)
      if (inside.length) return inside.length === 1 && same(inside[0]! / low, value)
    }
    return false
  },

  // Кошелёк, который делится на обе доли нацело.
  'frac-mul+/rest': ({ lines, value }) => {
    const [[a, b], [c, d]] = [slashes(lines[0]!)[0]!, slashes(lines[1]!)[0]!]
    const purse = b * d * 10
    let left = purse
    left -= left / b * a
    left -= left / d * c
    return same(left, value * purse)
  },
  // Весь бак на всю дорогу: сколько пройдено на единицу бака, столько же пройдут и дальше.
  'frac-mul+/fuel': ({ lines, value }) => {
    const [[a, b], [c, d]] = [slashes(lines[0]!)[0]!, slashes(lines[1]!)[0]!]
    const parts = 1000
    let road = 0
    for (let i = 0; i < parts; i++) road += c / d / (a / b) * (1 - a / b) / parts
    return Math.abs(road - value) < 1e-9 && c / d + value < 1
  },
  'frac-mul+/two-purses': ({ lines, value }) => {
    const both = Number(lines[0]!.match(/\d+/)![0])
    const [[a, b], [c, d]] = [slashes(lines[1]!)[0]!, slashes(lines[2]!)[0]!]
    const fit = range(1, both - 1).filter((hers) => hers * a * d === (both - hers) * c * b)
    return /Ани/.test(lines[1]!) && /Бори/.test(lines[2]!) && fit.length === 1 && fit[0] === value
  },
  'frac-mul+/both': ({ lines, value }) => {
    const [product, quotient] = lines.slice(0, 2).map((line) => read(line.split(': ')[1]!)) as [number, number]
    const fit = fractions(12).map(([up, low]) => up / low).filter((first) => same(first / (product / first), quotient))
    return fit.length > 0 && fit.every((first) => same(first, value)) && product / value < 1
  },

  // Крышка перебирается по пять граммов.
  'decimals+/lid': ({ lines, value }) => {
    const [both, more] = [grams(lines[0]!), grams(lines[1]!)]
    const fit = range(1, 1000).map((i) => i * 5).filter((lid) => lid + (lid + more) === both)
    return fit.length === 1 && same(fit[0]! / 1000, value)
  },
  'decimals+/known': ({ lines, value }) => {
    const [left, right] = lines[1]!.split(' = ') as [string, string]
    return same(read(lines[0]!.split(' = ')[0]!), read(lines[0]!.split(' = ')[1]!)) && same(read(left.split(' × ')[0]!) * value, read(right))
  },
  'decimals+/endless': ({ lines, value }) => {
    const [, one, two, three] = lines[2]!.match(/^0,(\d\d)(\d\d)(\d\d)…/)!
    return one === two && two === three && Math.abs(Number(`0.${one!.repeat(9)}`) - value) < 1e-15
  },
  'decimals+/receipt': ({ lines, n: [end], value }) => {
    const paid = Math.round(last(lines[2]!) * 100)
    // Каждая цена не меньше одного такого окончания, остальное в чеке набирается целыми рублями.
    const fit = range(1, 49).filter((things) => paid >= things * end! && (paid - things * end!) % 100 === 0)
    return /меньше 50/.test(lines[1]!) && fit.length === 1 && fit[0] === value
  },

  'percent+/swing': ({ lines, value }) => {
    let price = 100
    for (const line of lines.slice(0, 2)) price *= 1 + (/выросла/.test(line) ? 1 : -1) * percents(line)[0]! / 100
    return /ниже/.test(lines[2]!) && Math.abs(100 - price - value) < 1e-9
  },
  'percent+/swap': ({ lines, value }) => {
    const [p, a, q, b] = lines[1]!.match(/\d+/g)!.map(Number) as [number, number, number, number]
    return p * a + q * b === value * 100
  },
  'percent+/dry': ({ lines, value }) => {
    const [before, after] = percents(lines.join(' ')) as [number, number]
    const fresh = num(lines[0]!.match(/\d+/)![0])
    // Вода уходит понемногу, пока её доля не станет такой, как в условии.
    const water = fresh * before / 100
    const left = (gone: number) => (water - gone) / (fresh - gone)
    let [low, high] = [0, water]
    for (let i = 0; i < 100; i++) { const middle = (low + high) / 2; if (left(middle) * 100 > after) low = middle; else high = middle }
    return Math.abs(fresh - low - value) < 1e-6
  },
  // Сто человек по кругу, каждую вещь взяли соседи подряд. Сдвигаем и ищем, когда всё сразу взяли меньше всего.
  'percent+/all-three': ({ lines, value }) => {
    const [a, b, c] = percents(lines.join(' ')) as [number, number, number]
    const has = (person: number, shift: number, share: number) => (person - shift + 100) % 100 < share
    let least = 100
    for (let s = 0; s < 100; s += 5) for (let t = 0; t < 100; t += 5) {
      let all = 0
      for (let person = 0; person < 100; person += 5) if (has(person, 0, a) && has(person, s, b) && has(person, t, c)) all += 5
      least = Math.min(least, all)
    }
    return least === value
  },
}
