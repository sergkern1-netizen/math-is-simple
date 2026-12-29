import { range, same, type Shown } from './tools'

const sum = (all: number[]) => all.reduce((a, b) => a + b, 0)
const bars = (size: Record<string, number>) => [size.a!, size.b!, size.c!, size.d!]
const abs = (n: number[]) => n.map(Math.abs)

export const checks: Record<string, (shown: Shown) => boolean> = {
  'motion/towards': ({ n: [gap, u, v], value }) => same(u! * value + v! * value, gap!),
  'motion/chase': ({ n: [ahead, slow, fast], value }) => same(ahead! + slow! * value, fast! * value),
  'motion/river': ({ n: [down, up], value }) => same(down! - value, up! + value),
  'motion/together': ({ n: [a, b], value }) => same(value / a! + value / b!, 1),
  'motion/mix': ({ n: [w1, p1, w2, p2], value }) => same((w1! * p1! + w2! * p2!) / (w1! + w2!), value),
  'motion/train': ({ n: [train, bridge, seconds], value }) => same(value * seconds!, train! + bridge!),
  'motion+/there-back': ({ n: [u, v], value }) => { const road = 777; return same(2 * road / (road / u! + road / v!), value) },
  'motion+/leak': ({ n: [fills, empties], value }) => same(value / fills! - value / empties!, 1),
  'motion+/fly': ({ n: [road, u, v, fly], value }) => {
    // Муха летает по-настоящему: от одного велосипеда к другому, пока они не съехались.
    let [a, b, at, flown] = [0, road!, 0, 0]
    for (let i = 0; i < 400 && b - a > 1e-12; i++) { const to = i % 2 ? a : b; const t = Math.abs(to - at) / (fly! + (i % 2 ? u! : v!)); flown += fly! * t; at = i % 2 ? at - fly! * t : at + fly! * t; a += u! * t; b -= v! * t }
    return Math.abs(flown - value) < 1e-6
  },
  'motion+/hat': ({ n: [away, found], value }) => {
    // Скорость гребца не названа: ответ обязан быть одним и тем же для любой.
    return [150, 400].every((row) => { const [hat, boat] = [value * away!, (value - row) * away!]; const back = (hat - boat) / row; return same(hat + value * back, found!) })
  },

  'average/mean': ({ n, value }) => n.length === 3 && same(sum(abs(n)) / 3, value),
  'average/gap': ({ size, value }) => value === Math.max(...bars(size)) - Math.min(...bars(size)),
  'average/chart-mean': ({ size, value }) => same(sum(bars(size)) / 4, value) && Math.max(...bars(size)) <= 10,
  'average/third': ({ n: [mean, a, b], value }) => same((a! + b! + value) / 3, mean!),
  'average/one-more': ({ n: [count, mean, extra], value }) => same((count! * mean! + extra!) / (count! + 1), value),
  'average/middle': ({ n, value }) => n.length === 5 && [...n].sort((a, b) => a - b)[2] === value,
  'average+/removed': ({ n: [count, mean, after], value }) => same((count! * mean! - value) / (count! - 1), after!),
  'average+/two-groups': ({ n: [a, p, b, q], value }) => same(sum([...range(1, a!).map(() => p!), ...range(1, b!).map(() => q!)]) / (a! + b!), value),
  'average+/greatest': ({ n: [count, mean], value }) => { const small = range(1, count! - 1); return same((sum(small) + value) / count!, mean!) && value > count! - 1 },
  'average+/streak': ({ lines, n: [hit, thrown], value }) => { const [top, low] = lines[2]!.match(/(\d+)\/(\d+)/)!.slice(1).map(Number) as [number, number]; let more = 0; while ((hit! + more) * low < top * (thrown! + more)) more++; return more === value },
}
