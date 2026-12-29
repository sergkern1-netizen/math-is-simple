import { read } from '../math'
import { num, range, same, type Shown } from './tools'

const ints = (text: string) => (text.match(/−?\d+/g) ?? []).map(num)
/** Правая часть записи «y = …», где бы в строке она ни стояла. */
const rightOf = (text: string) => text.match(/y = (.+?)[.,]?$/)![1]!
const only = (all: number[], value: number) => new Set(all).size === 1 && all[0] === value
/** Самое маленькое значение кривой и место, где оно достигается, перебором с мелким шагом. */
const lowest = (curve: (x: number) => number) => {
  const all = range(-240, 240).map((i) => ({ x: i / 4, y: curve(i / 4) }))
  const y = Math.min(...all.map((p) => p.y))
  return { y, x: all.filter((p) => same(p.y, y)).map((p) => p.x) }
}

export const checks: Record<string, (shown: Shown) => boolean> = {
  'inequality+/pass': ({ n: [pass, cheap, full], value }) =>
    range(1, 400).every((times) => (pass! + cheap! * times < full! * times) === (times >= value)),
  'inequality+/border': ({ lines, value }) => {
    const left = lines[0]!.match(/Неравенству (.+) < a подходят/)![1]!
    const heights = range(1, 60).map((x) => read(left, { x }))
    const amount = num(lines[1]!.match(/\d+/)![0])
    return value === Math.max(...range(1, 200).filter((a) => heights.filter((h) => h < a).length === amount))
  },
  'inequality+/third-stick': ({ n: [a, b], value }) =>
    range(1, 200).filter((c) => a! + b! > c && a! + c > b! && b! + c > a!).length === value,
  'inequality+/catch': ({ n: [people, all], value }) => {
    // sums[i]: какие суммы дают i разных чисел, меньших, чем очередное самое большое.
    const sums = range(0, people!).map((i) => new Set(i ? [] : [0]))
    for (let most = 0; ; most++) {
      if (sums[people! - 1]!.has(all! - most)) return most === value
      for (let i = people! - 1; i > 0; i--) for (const sum of sums[i - 1]!) sums[i]!.add(sum + most)
    }
  },

  'system+/give': ({ n: [toMe, toYou, times], value }) =>
    only(range(1, 900).filter((me) => { const you = me + toMe! + toMe!; return you + toYou! === times! * (me - toYou!) }), value),
  'system+/train': ({ n: [pole, bridge, whole], value }) => {
    // Поезд длиной x: хвост уходит с моста, когда голова проехала мост и ещё x.
    const fits = range(1, 1500).filter((x) => same(x / pole! * whole!, bridge! + x))
    return only(fits, value)
  },
  'system+/weigh': ({ n: [ab, bv, va], value }) =>
    only(range(1, 200).filter((a) => { const b = ab! - a; const v = bv! - b; return b > 0 && v > 0 && v + a === va }).map((a) => bv! - (ab! - a)), value),
  'system+/two-orders': ({ lines, value }) => {
    const [first, second] = lines.slice(0, 2).map(ints) as [number[], number[]]
    const totals: number[] = []
    for (const bun of range(1, 60)) {
      for (const cookie of range(1, 60)) {
        const coffee = first[2]! - first[0]! * bun * 5 - first[1]! * cookie * 5
        if (coffee > 0 && coffee + second[0]! * bun * 5 + second[1]! * cookie * 5 === second[2]) totals.push(coffee + bun * 5 + cookie * 5)
      }
    }
    return only(totals, value)
  },

  'line+/on-axis': ({ lines, value }) => {
    const [first, second] = lines[0]!.match(/y = (.+) и y = (.+)$/)!.slice(1) as [string, string]
    return range(-40, 40).filter((x) => same(read(first, { x }), 0) && same(read(second, { x, a: value }), 0)).length === 1
  },
  'line+/candle': ({ n: [t1, h1, t2, h2], value }) => {
    // Идём по часу назад и вперёд от двух замеров.
    const hour = (h1! - h2!) / (t2! - t1!)
    let [t, h] = [t2!, h2!]
    while (h > 1e-9) { t++; h -= hour }
    return same(h, 0) && t === value
  },
  'line+/fixed-point': ({ lines, value }) => {
    const y = (a: number, x: number) => read(rightOf(lines[1]!), { a, x })
    const common = range(-40, 40).filter((x) => [-3, -1, 0, 2, 5].every((a) => same(y(a, x), y(1, x))))
    return common.length === 1 && same(y(1, common[0]!), value)
  },
  'line+/whole-points': ({ lines, value }) => {
    const [x1, y1, x2, y2] = ints(lines.slice(0, 2).join(' ')) as [number, number, number, number]
    return range(x1, x2).filter((x) => Number.isInteger(Number((y1 + (y2 - y1) * (x - x1) / (x2 - x1)).toFixed(9)))).length === value
  },

  'vertex+/river': ({ n: [fence], value }) => same(value, Math.max(...range(0, 2 * fence!).map((i) => i / 4 * (fence! - i / 2)))),
  'vertex+/sits-on-line': ({ lines, value }) => {
    const curve = (c: number) => lowest((x) => read(rightOf(lines[1]!), { x, c }))
    const { x: [x, ...more], y } = curve(value)
    return !more.length && same(y, read(rightOf(lines[2]!), { x: x! })) && !same(curve(value + 1).y, y)
  },
  'vertex+/same-height': ({ lines, value }) => {
    const [r, s, h] = [ints(lines[1]!)[0]!, ints(lines[1]!)[1]!, ints(lines[2]!)[0]!]
    const curve = (b: number, c: number) => (x: number) => read(rightOf(lines[0]!), { x, b, c })
    const lows = range(-60, 60).filter((b) => same(curve(b, 0)(r), curve(b, 0)(s))).map((b) => lowest(curve(b, h - curve(b, 0)(r))).y)
    return lows.length === 1 && same(lows[0]!, value)
  },
  'vertex+/three-squares': ({ lines, value }) => {
    const { x } = lowest((at) => read(`${rightOf(lines[0]!)} ${lines[1]}`, { x: at }))
    return x.length === 1 && x[0] === value
  },
}
