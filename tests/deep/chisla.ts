import { read } from '../math'
import { num, range, same, type Shown } from './tools'

/** «300 000 000» или «0,0003» с экрана. */
const whole = (text: string) => num(text.replaceAll(' ', ''))
/** Запись вида «4 × 10^□», в которую поставлен ответ. */
const put = (text: string, value: number) => read(text.replace('□', String(value).replace('-', '−').replace('.', ',')))
const close = (a: number, b: number) => Math.abs(a / b - 1) < 1e-9
const only = (found: number[], value: number) => found.length === 1 && found[0] === value
/** Наименьшее число, начиная с from, для которого условие верно. */
const first = (from: number, good: (n: number) => boolean) => { let n = from; while (!good(n)) if (++n > 100_000) return NaN; return n }
const digits = (n: bigint | number) => [...String(n)].reduce((s, d) => s + Number(d), 0)
/** Шагает по кругу из m мест с номерами от 1, в любую сторону. */
const walk = (from: number, steps: number, m: number) => { let at = from; for (let i = 0; i < Math.abs(steps); i++) at = steps > 0 ? (at === m ? 1 : at + 1) : (at === 1 ? m : at - 1); return at }
/** Степень по модулю честным умножением: каждый шаг оставляет только остаток. */
const powerRest = (base: number, n: number, m: number) => range(1, n).reduce((at) => at * base % m, 1)
/** Все пары x, y от нуля, при которых ax + by равно сумме. */
const pairs = (a: number, b: number, sum: number) => range(0, Math.floor(sum / a)).flatMap((x) => range(0, Math.floor(sum / b)).filter((y) => a * x + b * y === sum).map((y) => ({ x, y })))

/** Равенство, где слева обычное число, а справа запись со степенью. */
const written = ({ lines, value }: Shown) => { const [left, right] = lines[0]!.split(' = ') as [string, string]; return close(whole(left), put(right, value)) }

export const checks: Record<string, (shown: Shown) => boolean> = {
  'sci/zeros': written,
  'sci/small': written,
  'sci/comma': written,
  'sci/back': ({ lines, value }) => close(read(lines[0]!.split(' = ')[0]!), value),
  'sci/product': ({ lines, value }) => { const front = num(lines[1]!.match(/= (\S+)/)![1]); return front >= 1 && front < 10 && close(read(lines[0]!), put(lines[1]!.slice(2), value)) },
  'sci/sum': ({ lines, value }) => close(read(lines[0]!.match(/\d.*\^\d+/)![0]) + read(lines[1]!.match(/\d.*\^\d+/)![0]), put(lines[2]!.slice(6), value)),
  'sci/bacteria': ({ lines, value }) => { const [long, short] = lines.slice(0, 2).map((line) => read(line.match(/\d.*\^−\d+/)![0])) as [number, number]; return long > 4e-7 && long < 1e-5 && close(long / short, value) },
  'sci/light': ({ lines, value }) => { const [speed, far] = lines.slice(0, 2).map((line) => read(line.match(/\d.*\^\d+/)![0])) as [number, number]; return speed === 3e8 && close(far, speed * put(lines[2]!.match(/\d.*\^□/)![0], value)) },
  'sci+/tuners': ({ lines, n, value }) => { const people = read(lines[0]!.match(/\d.*\^\d+/)![0]); const [share, each] = n.slice(-2) as [number, number]; return people / share === value * each },
  'sci+/zeros-after': ({ lines, value }) => {
    // Умножает целые без округления, а потом ставит запятую: 0,0003 это 3 и четыре знака после неё.
    const [, tail, p] = lines[0]!.match(/0,(\d+)\^(\d+)/) as unknown as [string, string, string]
    const after = String(BigInt(tail) ** BigInt(p)).padStart(tail.length * Number(p), '0')
    return after.length === tail.length * Number(p) && after.match(/^0*/)![0].length === value
  },
  'sci+/doubling': ({ lines, value }) => { const aim = 10n ** BigInt(lines[1]!.match(/10\^(\d+)/)![1]!); let [all, hours] = [1n, 0]; while (all <= aim) { all *= 2n; hours++ } return hours === value },
  'sci+/digit-sum': ({ lines, value }) => { const [, n, a] = lines[0]!.match(/10\^(\d+) вычли (\d+)/) as unknown as [string, string, string]; return digits(10n ** BigInt(n) - BigInt(a)) === value },

  'remainder/sum': ({ n: [m, a, b], value }) => range(0, 5).every((i) => range(0, 5).every((j) => (i * m! + a! + j * m! + b!) % m! === value)),
  'remainder/clock': ({ n: [from, hours], value }) => walk(from!, hours!, 12) === value,
  'remainder/product': ({ n: [a, b, m], value }) => a! * b! % m! === value,
  'remainder/week-back': ({ lines, value }) => walk(num(lines[1]!.match(/\d+/)![0]), -num(lines[2]!.match(/\d+/)![0]), 7) === value,
  'remainder/last-digit': ({ lines, value }) => { const [, base, n] = lines[0]!.match(/(\d+)\^(\d+)/) as unknown as [string, string, string]; return Number(BigInt(base) ** BigInt(n) % 10n) === value },
  'remainder/next-with': ({ n: [m, r, after], value }) => value === first(after! + 1, (x) => x % m! === r),
  'remainder/add-to': ({ lines, value }) => { const m = num(lines[1]!.match(/\d+/)![0]); return value === first(1, (x) => put(lines[2]!, x) % m === 0) && read(lines[2]!.split(' + ')[0]!) % m > 0 },
  'remainder/same-date': ({ lines, value }) => {
    const [today, years] = lines[1]!.match(/\d+/g)!.map(Number) as [number, number]
    const [long, longDays, days] = lines[2]!.match(/\d+/g)!.map(Number) as [number, number, number]
    // Среди стольких лет подряд столько високосных и правда бывает.
    const possible = range(0, 3).some((shift) => range(1, years).filter((y) => (y + shift) % 4 === 0).length === long)
    return possible && walk(today, long * longDays + (years - long) * days, 7) === value
  },
  'remainder+/eggs': ({ n: [m, a, k, b], value }) => value === first(1, (x) => x % m! === a && x % k! === b),
  'remainder+/big-power': ({ n: [base, n, m], value }) => powerRest(base!, n!, m!) === value,
  'remainder+/stolen': ({ lines, value }) => {
    const possible = new Set(range(10, 9999).map((x) => x - digits(x)))
    return only(range(0, 9).filter((d) => possible.has(Number(lines[2]!.replace('□', String(d))))), value)
  },
  'remainder+/squares': ({ lines, value }) => { const to = num(lines[0]!.match(/до (\d+)/)![1]); const c = num(lines[1]!.match(/\+ (\d+)/)![1]); const m = num(lines[2]!.match(/\d+/)![0]); return range(1, to).filter((x) => (x * x + c) % m === 0).length === value },

  'integer-eq/least': ({ n: [a, b, sum], value }) => value === Math.min(...pairs(a!, b!, sum!).map((p) => p.x)),
  'integer-eq/next': ({ lines, value }) => {
    const [left, right] = lines[0]!.replace(' в целых числах', '').split(' = ') as [string, string]
    const [x0, y0] = lines[1]!.match(/\d+/g)!.map(Number) as [number, number]
    const fits = (x: number) => range(-60, 60).some((y) => read(left, { x, y }) === num(right))
    return read(left, { x: x0, y: y0 }) === num(right) && value === first(x0 + 1, fits)
  },
  'integer-eq/ways': ({ n: [a, b, sum], value }) => pairs(a!, b!, sum!).length === value,
  'integer-eq/legs': ({ n: [beetle, spider, legs], value }) => only(pairs(beetle!, spider!, legs!).filter((p) => p.x > p.y && p.y > 0).map((p) => p.y), value),
  'integer-eq/factors': ({ lines, value }) => { const [left, right] = lines[0]!.split(' = ') as [string, string]; const all = range(1, num(right)); return all.reduce((s, x) => s + all.filter((y) => read(left, { x, y }) === num(right)).length, 0) === value },
  'integer-eq/fix': ({ lines, value }) => {
    const [a, b, sum] = lines.find((line) => line.includes('='))!.match(/\d+/g)!.map(Number) as [number, number, number]
    return value === first(1, (more) => range(-60, 60).some((x) => (sum + more - a * x) % b === 0))
  },
  'integer-eq/change': ({ n: [a, b, price], value }) => value === first(1, (x) => a! * x >= price! && (a! * x - price!) % b! === 0),
  'integer-eq/big': ({ lines, value }) => { const [a, b, sum] = lines[0]!.match(/\d+/g)!.map(Number) as [number, number, number]; return value === Math.min(...pairs(a, b, sum).filter((p) => p.x > 0 && p.y > 0).map((p) => p.x)) },
  'integer-eq+/birds': ({ n: [goose, duck, , birds, coins], value }) => {
    const found = range(1, birds!).flatMap((g) => range(1, birds! - g).filter((d) => { const chicks = birds! - g - d; return chicks > 0 && chicks % 3 === 0 && goose! * g + duck! * d + chicks / 3 === coins }).map(() => g))
    return only(found, value)
  },
  'integer-eq+/squares-gap': ({ lines, value }) => { const gap = num(lines[0]!.split(' = ')[1]); return only(range(1, gap).flatMap((x) => range(1, x).filter((y) => x * x - y * y === gap).map(() => x)), value) },
  'integer-eq+/unpayable': ({ n: [a, b], value }) => value === Math.max(...range(1, a! * b! * 2).filter((sum) => !pairs(a!, b!, sum).length)),
  'integer-eq+/unit': ({ lines, value }) => {
    const n = num(lines[0]!.match(/1\/(\d+)$/)![1])
    // Меньшее из двух чисел не больше 2n, иначе обе дроби вместе меньше 1/n.
    return range(1, 2 * n).reduce((s, x) => s + range(x, n * n + n).filter((y) => same((x + y) * n, x * y)).length, 0) === value
  },
}
