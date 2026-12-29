import { holds, read } from '../math'
import { num, range, type Shown } from './tools'

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))
const only = (found: number[], value: number) => found.length === 1 && near(found[0]!, value)
const ints = (text: string) => (text.match(/−?\d+/g) ?? []).map(num)
/** Числа через половину: на них попадают все ответы уравнений с палочками. */
const halves = (far: number) => range(-2 * far, 2 * far).map((i) => i / 2)
const sides = (line: string) => line.split(' = ') as [string, string]
/** Левая часть минус правая. */
const miss = (line: string, known: Record<string, number>) => { const [left, right] = sides(line); return read(left, known) - read(right, known) }
/** Все x на сетке, при которых строка верна. */
const fits = (line: string, known: Record<string, number> = {}, far = 90) => halves(far).filter((x) => near(miss(line, { ...known, x }), 0))
/** Линейное по x: сколько ответов. */
const kind = (line: string, known: Record<string, number>) => {
  const free = miss(line, { ...known, x: 0 })
  const slope = miss(line, { ...known, x: 1 }) - free
  return !near(slope, 0) ? 'one' : near(free, 0) ? 'any' : 'none'
}
/** Ответы квадратного уравнения из строки: коэффициенты по трём значениям, меньший первым. */
const roots = (line: string, known: Record<string, number> = {}) => {
  const [y0, y1, y2] = [0, 1, -1].map((x) => miss(line, { ...known, x })) as [number, number, number]
  const [a, b] = [(y1 + y2) / 2 - y0, (y1 - y2) / 2]
  const d = b * b - 4 * a * y0
  return d < -1e-9 ? [] : near(d, 0) ? [-b / (2 * a)] : [-1, 1].map((sign) => (-b + sign * Math.sqrt(d)) / (2 * a)).sort((p, q) => p - q)
}
const equation = (text: string) => text.match(/x\^2 .+ = 0/)![0]
/** Последняя строка без « = □», посчитанная для найденных ответов. */
const asked = (line: string, known: Record<string, number>) => read(line.replace(/ = □$/, ''), known)
const whole = (line: string, far = 400) => range(-far, far).filter((x) => holds(line, { x }))

export const checks: Record<string, (shown: Shown) => boolean> = {
  'abs-eq/plus': ({ lines, value }) => { const all = fits(lines[0]!); return all.length === 2 && value === Math.max(...all) },
  'abs-eq/how-many': ({ lines, value }) => fits(lines[0]!).length === value,
  'abs-eq/times': ({ lines, value }) => { const all = fits(lines[0]!); return all.length === 2 && value === Math.min(...all) },
  'abs-eq/reverse': ({ lines, value }) => {
    const [r, s] = ints(lines[1]!) as [number, number]
    const found = range(-30, 30).flatMap((a) => range(0, 30).filter((b) => near(miss('|x − a| = b', { x: r, a, b }), 0) && near(miss('|x − a| = b', { x: s, a, b }), 0)))
    return lines[0]!.startsWith('|x − a| = b') && only(found, value)
  },
  'abs-eq/band': ({ lines, value }) => whole(lines[0]!).length === value,
  'abs-eq/cafe': ({ lines, value }) => {
    const [cafe, fuel, times] = lines.slice(0, 3).map((line) => num(line.match(/\d+/)![0])) as [number, number, number]
    const spots = range(0, 400).filter((x) => near(Math.abs(fuel - x), times * Math.abs(cafe - x)))
    return spots.length === 2 && spots[0] === value && value > 0
  },
  'abs-eq/two-sides': ({ lines, value }) => { const all = fits(lines[0]!); return all.length === 2 && value === Math.max(...all) },
  'abs-eq/sum-count': ({ lines, value }) => fits(lines[0]!).filter(Number.isInteger).length === value,
  'abs-eq+/extra': ({ lines, value }) => only(fits(lines[0]!), value),
  'abs-eq+/blocks': ({ n: [far], value }) => {
    // Идём от себя по сетке улиц шаг за шагом и смотрим, куда впервые попали на последнем шаге.
    const seen = new Set(['0 0'])
    let edge = [[0, 0]]
    for (let step = 0; step < far!; step++) {
      edge = edge.flatMap(([x, y]) => [[x! + 1, y!], [x! - 1, y!], [x!, y! + 1], [x!, y! - 1]]).filter((p) => { const key = p.join(' '); return !seen.has(key) && seen.add(key) })
    }
    return edge.length === value
  },
  'abs-eq+/odd': ({ lines, value }) => {
    // Что выходит слева при каждом x. Нужно число, которое встретилось ровно трижды.
    const left = halves(60).map((x) => read(sides(lines[0]!)[0], { x }))
    return only([...new Set(left)].filter((a) => a <= 50 && left.filter((v) => v === a).length === 3), value)
  },
  'abs-eq+/gap': ({ lines, value }) => new Set(halves(60).map((x) => read(sides(lines[0]!)[0], { x })).filter(Number.isInteger)).size === value,

  'parameter/fit': ({ lines, value }) => { const x = ints(lines[1]!)[0]!; return only(halves(120).filter((a) => near(miss(lines[0]!, { a, x }), 0)), value) },
  'parameter/none': ({ lines, value }) => only(halves(60).filter((a) => kind(lines[0]!, { a }) === 'none'), value),
  'parameter/any': ({ lines, value }) => only(halves(60).filter((a) => kind(lines[0]!, { a }) === 'any'), value),
  'parameter/single': ({ lines, value }) => only(range(-300, 300).filter((c) => roots(lines[0]!, { c }).length === 1), value),
  'parameter/same': ({ lines, value }) => { const all = fits(lines[0]!); return all.length === 1 && only(halves(60).filter((a) => near(miss(lines[1]!, { a, x: all[0]! }), 0)), value) },
  'parameter/tariff': ({ lines, value }) => {
    const [start, [other, each], [way]] = [ints(lines[0]!)[0]!, ints(lines[1]!) as [number, number], ints(lines[2]!) as [number]]
    let [first, second] = [start, other]
    for (let km = 0; km < way; km++) { first += value; second += each }
    return first === second && value > 0
  },
  'parameter/trap': ({ lines, value }) => only(halves(40).filter((a) => kind(lines[0]!, { a }) === 'none'), value),
  'parameter+/clash': ({ lines, value }) => {
    // При каждом a ищем y из двух строк: если при нём x сокращается и остаётся неправда, пары нет.
    const row = (line: string, a: number) => { const at = (x: number, y: number) => miss(line, { a, x, y }); return [at(1, 0) - at(0, 0), at(0, 1) - at(0, 0), -at(0, 0)] as const }
    return only(halves(40).filter((a) => { const [[p, q, c], [r, s, d]] = [row(lines[0]!, a), row(lines[1]!, a)]; return near(p * s, r * q) && !(near(p * d, r * c) && near(q * d, s * c)) }), value)
  },
  'parameter+/even-steps': ({ lines, value }) => {
    // Два ответа от a не зависят, третий это само a.
    const fixed = fits(lines[0]!, { a: 0.3 }, 60)
    const found = halves(60).filter((a) => { const all = [...fixed, a].sort((p, q) => p - q); return near(miss(lines[0]!, { a, x: a }), 0) && all.length === 3 && all[0]! < all[1]! && all[1]! < all[2]! && near(all[1]! - all[0]!, all[2]! - all[1]!) })
    return found.length === 3 && found.reduce((p, q) => p + q) === value
  },
  'parameter+/whole': ({ lines, value }) => range(-90, 90).filter((a) => {
    if (kind(lines[0]!, { a }) !== 'one') return false
    const free = miss(lines[0]!, { a, x: 0 })
    const x = -free / (miss(lines[0]!, { a, x: 1 }) - free)
    return near(x, Math.round(x))
  }).length === value,
  'parameter+/common': ({ lines, value }) => {
    const banned = ints(lines[2]!)[0]!
    return only(range(-60, 60).filter((a) => a !== banned && roots(lines[0]!, { a }).some((p) => roots(lines[1]!, { a }).some((q) => near(p, q)))), value)
  },

  'vieta/sum': ({ lines, value }) => { const [m, n] = roots(lines[0]!) as [number, number]; return near(asked(lines[2]!, { m, n }), value) },
  'vieta/other': ({ lines, value }) => {
    const [line, r] = [equation(lines[0]!), ints(lines[1]!)[0]!]
    const b = halves(120).filter((b) => near(miss(line, { b, x: r }), 0))
    return b.length === 1 && only(roots(line, { b: b[0]! }).filter((x) => !near(x, r)), value)
  },
  'vieta/one': ({ lines, value }) => { const all = roots(lines[0]!); return all.some((x) => near(x, 1)) && only(all.filter((x) => !near(x, 1)), value) },
  'vieta/build': ({ lines, value }) => {
    const [r, s] = ints(lines[1]!) as [number, number]
    // Для каждого c первый ответ сам называет b, второй это b проверяет.
    const found = range(-90, 90).map((c) => ({ c, b: -miss(lines[0]!, { x: r, b: 0, c }) / r })).filter(({ b, c }) => near(miss(lines[0]!, { x: s, b, c }), 0))
    return only(found.map(({ b }) => b), value)
  },
  ...Object.fromEntries(['vieta/squares', 'vieta/upside', 'vieta+/cubes'].map((name) => [name, ({ lines, value }: Shown) => {
    const [m, n] = roots(lines[0]!)
    return m !== undefined && n !== undefined && near(asked(lines[2]!, { m, n }), value)
  }])),
  'vieta/biquad': ({ lines, value }) => { const all = fits(lines[0]!, {}, 20); return all.length === 4 && value === Math.max(...all) },
  'vieta/fence': ({ lines, value }) => {
    const [area, fence] = [ints(lines[0]!)[0]!, ints(lines[1]!)[0]!]
    return only(halves(60).filter((long) => long > 0 && near(long * (fence - 2 * long) / 2, area) && long > (fence - 2 * long) / 2), value)
  },
  'vieta+/times': ({ lines, value }) => {
    const times = ints(lines[1]!)[0]!
    return only(range(-1000, 1000).filter((c) => { const [m, n] = roots(lines[0]!, { c }); return m !== undefined && n !== undefined && (near(n, times * m) || near(m, times * n)) }), value)
  },
  'vieta+/layers': ({ lines, value }) => {
    const found = halves(20).flatMap((x) => halves(20).filter((y) => x > y && x * y > x + y && near(miss(lines[0]!, { x, y }), 0) && near(miss(lines[1]!, { x, y }), 0)).map(() => x))
    return only(found, value)
  },
  'vieta+/cross': ({ lines, value }) => {
    const [[m, n], [a, b]] = [roots(equation(lines[0]!)), roots(equation(lines[1]!))] as [[number, number], [number, number]]
    return n !== undefined && b !== undefined && near(read(`${lines[2]!.replace(/ ×$/, '')} ${lines[3]!.replace(/ = □$/, '')}`, { m, n, a, b }), value)
  },

  'quad-ineq/less': ({ lines, value }) => whole(lines[0]!).length === value,
  'quad-ineq/between': ({ lines, value }) => whole(lines[0]!).length === value,
  'quad-ineq/outside': ({ lines, value }) => 801 - whole(lines[0]!).length === value,
  'quad-ineq/minus': ({ lines, value }) => value === Math.max(...whole(lines[0]!)),
  'quad-ineq/fraction': ({ lines, value }) => whole(lines[0]!).filter((x) => Number.isFinite(read(lines[0]!.split(' ≤ ')[0]!, { x }))).length === value,
  'quad-ineq/build': ({ lines, value }) => {
    const [r, s] = ints(lines[1]!) as [number, number]
    // Края дают ноль: по одному находится b, другой проверяет c. Потом смотрим все x.
    const found = range(-90, 90).filter((c) => { const b = -read('x^2 + c', { x: r, c }) / r; return near(read('x^2 + bx + c', { x: s, b, c }), 0) && halves(20).every((x) => holds(lines[0]!, { x, b, c }) === (x > r && x < s)) })
    return only(found, value)
  },
  'quad-ineq/three': ({ lines, value }) => whole(lines[0]!).filter((x) => x > 0).length === value,
  'quad-ineq/ball': ({ lines, value }) => {
    const [height, level] = [lines[1]!.split(' = ')[1]!, ints(lines[2]!)[0]!]
    const [step, moments] = [1 / 20, range(0, 200)]
    const above = moments.filter((i) => read(height, { t: i * step }) > level + 1e-9)
    // Выше мяч строго между двумя соседними с отрезком отметками.
    return near((above.at(-1)! - above[0]! + 2) * step, value) && above.every((i, at) => !at || i === above[at - 1]! + 1)
  },
  'quad-ineq+/both': ({ lines, value }) => whole(lines[0]!).filter((x) => holds(lines[1]!, { x })).length === value,
  'quad-ineq+/always': ({ lines, value }) => range(-40, 40).filter((a) => halves(25).every((x) => holds(lines[0]!, { a, x }))).length === value,
  'quad-ineq+/lonely': ({ lines, value }) => whole(`${lines[0]!.replace(/ ×$/, '')} ${lines[1]}`).length === value,
  'quad-ineq+/squares': ({ lines, value }) => {
    const [first, last] = [ints(lines[0]!.replaceAll('− ', '')), ints(lines[1]!.replaceAll('− ', ''))]
    const all = range(1, 40).map((i) => i * i).filter((n) => n >= first[0]! && n <= last[0]!)
    return first.every((n, i) => all[i] === n) && all.at(-1) === last[0] && range(-5, 1700).filter((x) => all.reduce((sign, n) => sign * Math.sign(x - n), 1) < 0).length === value && all.length % 2 === 0
  },
}
