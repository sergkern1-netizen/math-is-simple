import { read } from '../math'
import { num, range, same, type Shown } from './tools'

/** Числа одной строки, без показателей степени. */
const numbers = (text = '') => (text.replace(/\^\d+/g, '').match(/\d+/g) ?? []).map(num)
/** Единственный подходящий ответ среди целых. */
const only = (from: number, to: number, fits: (n: number) => boolean, value: number) => {
  const found = range(from, to).filter(fits)
  return found.length === 1 && found[0] === value
}
const typed = (n: number) => `(${String(n).replace('-', '−').replace('.', ',')})`
/** Левая часть минус правая. Пример может занимать две строки, на месте □ стоит число n. */
const gap = (lines: string[], x: number, n = 0) => {
  const [left, right] = lines.join(' ').replace('□', typed(n)).split(' = ') as [string, string]
  return { left: read(left, { x }), right: read(right, { x }) }
}
const balanced = (lines: string[], x: number, n?: number) => { const { left, right } = gap(lines, x, n); return same(left, right) }
/** Какое целое число на месте □ делает запись верной при любом x. */
const missing = (lines: string[], value: number) => only(-600, 700, (n) => [3.3, -2.7, 0.6].every((x) => balanced(lines, x, n)), value)
/** Все целые и половинки, которые подходят в уравнение. Где внизу ноль, там равенства нет. */
const solutions = (lines: string[]) => range(-160, 160).map((x) => x / 2).filter((x) => balanced(lines, x))
const alone = (lines: string[], value: number) => { const all = solutions(lines); return all.length === 1 && all[0] === value }
const greater = (lines: string[], value: number) => { const all = solutions(lines); return all.length === 2 && Math.max(...all) === value }
/** Низ первой дроби в строке. */
const bottom = (line = '') => line.match(/\)\/\(([^()]+)\)/)![1]!
/** Делим отрезок пополам, пока не найдём, где падающая величина проходит через ноль. */
const falling = (from: number, to: number, height: (x: number) => number) => {
  for (let i = 0; i < 200; i++) { const middle = (from + to) / 2; if (height(middle) > 0) from = middle; else to = middle }
  return from
}
const squareFree = (m: number) => range(2, 12).every((k) => m % (k * k) !== 0)
/** Кубики 1 × 1 × 1 в большом кубе: сколько из них подходит, если считать стороны, которые смотрят наружу. */
const cubelets = (n: number, fits: (outside: number) => boolean) => {
  let count = 0
  const out = (i: number) => (i === 0 ? 1 : 0) + (i === n - 1 ? 1 : 0)
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) if (fits(out(i) + out(j) + out(k))) count++
  return count
}

/** Каждая проверка решает задачу с экрана заново: перебором, прогоном истории или честным счётом. */
export const checks: Record<string, (shown: Shown) => boolean> = {
  ...Object.fromEntries(['cubes/sum', 'cubes/difference', 'cubes/sum-of-cubes', 'cubes/hidden', 'letter-frac/reduce', 'letter-frac/flip', 'letter-frac/divide', 'letter-frac/minus']
    .map((name) => [name, ({ lines, value }: Shown) => missing(lines, value)])),

  'cubes/number': ({ lines, value }) => { const n = num(lines[0]!.split('^')[0]); return lines[0]!.endsWith('^3') && value === range(1, n).reduce((all) => all + n * n, 0) },
  'cubes/foam': ({ lines, value }) => {
    const [[a, b, c], [wall]] = [numbers(lines[1]), numbers(lines[2])] as [[number, number, number], [number]]
    const wide = a + 2 * wall
    let foam = 0
    const inside = (i: number) => i >= wall && i < wide - wall
    for (let i = 0; i < wide; i++) for (let j = 0; j < wide; j++) for (let k = 0; k < wide; k++) if (!(inside(i) && inside(j) && inside(k))) foam++
    return a === b && b === c && foam === value
  },
  'cubes/fold': ({ lines, value }) => alone(lines.slice(0, 1), value),
  'cubes/sum-product': ({ lines, value }) => {
    const [[sum], [product]] = [numbers(lines[0]), numbers(lines[1])] as [[number], [number]]
    const x = falling(sum / 2, sum, (x) => x * (sum - x) - product)
    return !Number.isInteger(Math.round(x * 1e6) / 1e6) && Math.abs(x ** 3 + (sum - x) ** 3 - value) < 1e-6
  },
  'cubes+/painted': ({ lines, value }) => only(3, 16, (n) => cubelets(n, (sides) => sides === 2) === numbers(lines[1])[0], Math.round(Math.cbrt(value))) && Math.round(Math.cbrt(value)) ** 3 === value,
  'cubes+/neighbours': ({ lines, value }) => only(1, 90, (n) => (n + 1) ** 3 - n ** 3 === numbers(lines[2])[0], value),
  'cubes+/corners': ({ lines, value }) => { const all = numbers(lines[0]); return all.slice(0, 3).join() === '1,2,3' && value > 0 && range(1, all[3]!).reduce((sum, k) => sum + k ** 3, 0) === value ** 2 },
  // У кубического уравнения не больше трёх ответов, поэтому три найденных это все.
  'cubes+/three-brackets': ({ lines, value }) => { const all = solutions(lines.slice(0, 2)); return all.length === 3 && all.reduce((a, b) => a + b) === value },

  'surds/out': ({ lines, value }) => { const [all, rest] = numbers(lines[0]) as [number, number]; return value > 1 && squareFree(rest) && value * value * rest === all },
  'surds/times': ({ lines, value }) => value > 0 && Math.abs(read(lines[0]!.split(' = ')[0]!) - value) < 1e-9,
  'surds/in': ({ lines, value }) => only(1, 1200, (n) => balanced(lines, 0, n), value),
  'surds/square-inside': ({ lines, value }) => value > 0 && read(lines[1]!.split(' = ')[0]!, { x: num(lines[0]!.split(' = ')[1]) }) === value,
  'surds/flower-beds': ({ lines, value }) => {
    const [[one, two], [rest]] = [numbers(lines[1]!.replaceAll('м^2', '')), numbers(lines[3])] as [[number, number], [number]]
    return squareFree(rest) && same(Math.sqrt(one) + Math.sqrt(two), value * Math.sqrt(rest))
  },
  'surds/bottom': ({ lines, value }) => { const [left, right] = lines[0]!.split(' = ') as [string, string]; return same(read(left), value * read(right.replace('□', ''))) },
  'surds/compare': ({ lines, value }) => {
    const both = lines[0]!.match(/\d+√\d+/g)!.map((text) => read(text))
    return both.length === 2 && Math.abs(both[0]! - both[1]!) > 1e-3 && same(Math.sqrt(value), Math.max(...both))
  },
  'surds/clean': ({ lines, value }) => only(1, 200, (n) => balanced(lines, 0, n), value),
  'surds+/double-root': ({ lines, value }) => Math.abs(read(lines[0]!) - value) < 1e-9,
  'surds+/largest': ({ lines, value }) => { const [a, b] = numbers(lines[0]) as [number, number]; return value === Math.max(...range(1, 400).filter((k) => Math.sqrt(k) < Math.sqrt(a) + Math.sqrt(b))) },
  'surds+/ladder': ({ lines, value }) => {
    const [first, last] = lines.map((line) => (line.match(/√\d+/g) ?? []).map((root) => num(root.slice(1)))) as [number[], number[]]
    const [from, to] = [first[0]!, last[1]!]
    let sum = 0
    for (let k = from; k < to; k++) sum += 1 / (Math.sqrt(k) + Math.sqrt(k + 1))
    return first.join() === [from, from + 1, from + 1, from + 2].join() && last[0] === to - 1 && to > from + 3 && Math.abs(sum - value) < 1e-9
  },
  'surds+/companion': ({ lines, value }) => { const all = read(lines[0]!.split(' лежит')[0]!); return Number.isInteger(value) && all > value + 1e-6 && all < value + 1 - 1e-6 },

  'letter-frac/forbidden': ({ lines, value }) => only(-60, 60, (x) => same(read(bottom(lines[0]), { x }), 0), value),
  'letter-frac/value': ({ lines, value }) => same(read(lines[1]!.split(' = ')[0]!, { x: num(lines[0]!.split(' = ')[1]) }), value),
  'letter-frac/road': ({ lines, value }) => { const [[long], [times]] = [numbers(lines[0]), numbers(lines[1])] as [[number], [number]]; return [7, 40].every((x) => same(long / x + long / (times * x), value / x)) },
  // Дробь сокращается, если верх становится нулём там же, где низ.
  'letter-frac/missing': ({ lines, value }) => {
    const [, top, low] = lines[0]!.match(/\((.+)\)\/\((.+)\)$/)! as [string, string, string]
    const zero = range(-60, 60).filter((x) => read(low, { x }) === 0)
    return zero.length === 1 && only(-200, 200, (c) => read(top, { x: zero[0]!, c }) === 0, value)
  },
  'letter-frac+/whole': ({ lines, value }) => {
    const [, top, low] = lines[1]!.match(/^\((.+)\)\/\((.+)\) тоже/)! as [string, string, string]
    return range(-150, 150).filter((n) => { const [a, b] = [read(top, { n }), read(low, { n })]; return b !== 0 && Number.isInteger(a / b) }).length === value
  },
  'letter-frac+/ratio': ({ lines, value }) => {
    const [left, right] = lines[0]!.split(' = ') as [string, string]
    // y возьмём за единицу: ответ зависит только от отношения.
    const x = falling(1 + 1e-9, 1e3, (x) => read(left, { x, y: 1 }) - read(right))
    return [1, -4].every((y) => Math.abs(read(lines[1]!.split(' = ')[0]!, { x: x * y, y }) - value) < 1e-8)
  },
  'letter-frac+/all-by-xy': ({ lines, value }) => {
    const sum = numbers(lines[0]).at(-1)!
    return [0.7, -1.3, 5].every((x) => { const y = 1 / (sum - 1 / x); return same(1 / x + 1 / y, sum) && Math.abs(read(lines[1]!, { x, y }) - value) < 1e-8 })
  },
  'letter-frac+/split': ({ lines, value }) => {
    const [whole, parts] = [lines[0]!, lines[1]!.slice(2)]
    /** b находится из одного x, а потом то же b обязано подойти и при других. */
    return only(-60, 60, (a) => {
      const need = (x: number) => (read(whole, { x }) - read(parts, { x, a, b: 0 })) / read(parts, { x, a: 0, b: 1 })
      return [7.3, -9.1, 0.4].every((x) => Math.abs(need(x) - need(20.5)) < 1e-7)
    }, value)
  },

  'frac-eq/bottom': ({ lines, value }) => alone(lines.slice(0, 1), value),
  'frac-eq/two-answers': ({ lines, value }) => greater(lines.slice(0, 1), value),
  'frac-eq/cross': ({ lines, value }) => alone(lines.slice(0, 1), value),
  // Без низа подходят два числа, а с ним одно.
  'frac-eq/extra': ({ lines, value }) => alone(lines.slice(0, 1), value) && solutions([lines[0]!.replace(/\/\(x − \d+\)/g, '')]).length === 2,
  'frac-eq/together': ({ n: [both, first], value }) => only(1, 400, (second) => same(1 / first! + 1 / second, 1 / both!), value),
  'frac-eq/second-half': ({ lines, value }) => {
    const [[first], [mean]] = [numbers(lines[0]), numbers(lines[2])] as [[number], [number]]
    return only(1, 500, (second) => same(200 / (100 / first + 100 / second), mean), value)
  },
  'frac-eq/two-fracs': ({ lines, value }) => greater(lines.slice(0, 1), value),
  'frac-eq/there-and-back': ({ lines, value }) => {
    const [[long], [faster], [less]] = [numbers(lines[0]), numbers(lines[1]), numbers(lines[2])] as [[number], [number], [number]]
    return only(1, 400, (speed) => same(long / speed - less, long / (speed + faster)), value)
  },
  'frac-eq+/vanish': ({ lines, value }) => {
    const [left, right] = lines[0]!.split(' = ') as [string, string]
    const top = left.match(/^\((.+?)\)\//)![1]!
    // Прямая верх − число × низ проходит ноль в одном месте. Нет ответа, если там же и низ ноль.
    return only(-120, 120, (a) => {
      const height = (x: number) => read(top, { x, a }) - read(right) * read(bottom(lines[0]), { x })
      const x = height(0) / (height(0) - height(1))
      return same(read(bottom(lines[0]), { x }), 0)
    }, value)
  },
  'frac-eq+/boat': ({ lines, value }) => {
    const [[own], [way], [hours]] = [numbers(lines[0]), numbers(lines[1]), numbers(lines[2])] as [[number], [number], [number]]
    return only(0, own - 1, (stream) => same(way / (own + stream) + way / (own - stream), hours), value)
  },
  'frac-eq+/dawn': ({ lines, value }) => {
    const [a, b] = numbers(lines[2]) as [number, number]
    // Первый идёт со скоростью 1. За a часов он проходит то, что второй прошёл до встречи, а второй за b то, что прошёл он.
    return only(1, 100, (before) => { const second = a / before; return same(second * b, before) }, value)
  },
  'frac-eq+/upside-down': ({ lines, value }) => {
    const height = (x: number) => { const { left, right } = gap(lines.slice(0, 2), x); return left - right }
    // Кроме целых ответов кривая нигде не переходит через ноль.
    const steps = range(1, 4000).map((i) => i / 50 + 0.007)
    return greater(lines.slice(0, 2), value) && steps.filter((x, i) => i && height(x) * height(steps[i - 1]!) < 0).length === 2 && steps.every((x) => height(-x) < 0)
  },
}
