import { read } from '../math'
import { num, range, same, solve, type Shown } from './tools'

/** Числа одной строки, без показателей степени. */
const numbers = (text = '') => (text.replace(/\^\d+/g, '').match(/\d+/g) ?? []).map(num)
/** Единственный подходящий ответ среди целых. */
const only = (from: number, to: number, fits: (n: number) => boolean, value: number) => {
  const found = range(from, to).filter(fits)
  return found.length === 1 && found[0] === value
}
const left = (line: string) => line.split(' = ')[0]!
/** Оба корня по трём значениям левой части. */
function roots(curve: (x: number) => number): [number, number] {
  const c = curve(0)
  const [a, b] = [(curve(1) + curve(-1)) / 2 - c, (curve(1) - curve(-1)) / 2]
  const d = Math.sqrt(b * b - 4 * a * c)
  return [(-b - d) / (2 * a), (-b + d) / (2 * a)]
}

/** Каждая проверка решает задачу с экрана заново: перебором, прогоном истории или честным счётом. */
export const checks: Record<string, (shown: Shown) => boolean> = {
  'like-terms+/pens': ({ n: [times, books, pens, paid], value }) => only(1, 500, (pen) => books! * (times! * pen) + pens! * pen === paid, value),
  'like-terms+/calendar': ({ lines, value }) => {
    const squares = range(1, 23).map((day) => [day, day + 1, day + 7, day + 8]).filter((days) => days.reduce((a, b) => a + b) === numbers(lines[2])[0])
    return squares.length === 1 && Math.min(...squares[0]!) === value
  },
  'like-terms+/six': ({ lines, value }) => {
    const fifth = numbers(lines[2])[0]
    const sums = range(-40, 60).flatMap((a) => range(-40, 60).map((b) => {
      const row = [a, b]
      while (row.length < 6) row.push(row.at(-1)! + row.at(-2)!)
      return row
    })).filter((row) => row[4] === fifth).map((row) => row.reduce((a, b) => a + b))
    return sums.length > 5 && sums.every((sum) => sum === value)
  },
  'like-terms+/magic': ({ lines, value }) => {
    const [center, a, b] = [numbers(lines[2])[0]!, ...numbers(lines[3])] as [number, number, number]
    return only(1, 90, (c) => {
      const s = a + b + c
      const [g, h, i] = [s - center - c, s - center - b, s - center - a]
      const [d, f] = [s - a - g, s - c - i]
      const cells = [a, b, c, d, center, f, g, h, i]
      return d + center + f === s && g + h + i === s && new Set(cells).size === 9 && cells.every((v) => v > 0)
    }, value)
  },

  'expand+/secret': ({ n: [plus, times, over, end], value }) => range(1, 30).every((x) => same(((x + plus!) * times! - value) / over! - x, end!)),
  'expand+/frame': ({ n: [wide], value }) => [[30, 40], [25, 25], [7, 90]].every(([w, h]) => 2 * (w! + 2 * wide! + h! + 2 * wide!) - 2 * (w! + h!) === value),
  'expand+/crossed': ({ lines, value }) => read(lines[1]!) === value,
  'expand+/table': ({ lines, value }) => {
    const [, top, , side] = numbers(lines[1]) as [number, number, number, number]
    return value === range(1, side).flatMap((a) => range(1, top).map((b) => a * b)).reduce((a, b) => a + b)
  },

  'linear+/no-answer': ({ lines, value }) => {
    const [one, two] = lines[0]!.split(' = ') as [string, string]
    const gap = (a: number, x: number) => read(one, { a, x }) - read(two, { a, x })
    const stuck = range(-60, 60).filter((a) => same(gap(a / 2, 0), gap(a / 2, 1)))
    return stuck.length === 1 && stuck[0]! / 2 === value && Math.abs(gap(value, 0)) > 0.5
  },
  'linear+/ages': ({ n: [mother, daughter, times], value }) => mother! - daughter! >= 18 && only(0, 90, (years) => mother! + years === times! * (daughter! + years), value),
  'linear+/same-top': ({ lines, value }) => {
    const [sum, three] = `${lines[0]} ${lines[1]}`.split(' = ') as [string, string]
    const gap = (x: number) => read(sum, { x }) - read(three)
    return gap(1) > gap(0) && Math.abs(gap(0) / (gap(0) - gap(1)) - value) < 1e-6
  },
  'linear+/erased': ({ lines, value }) => only(10, 9999, (all) => all - Math.floor(all / 10) === numbers(lines[1])[0], value),

  'proportion+/chain': ({ n: [red, blue, blue2, green, total], value }) => only(1, total!, (b) => {
    const [r, g] = [b * red! / blue!, b * green! / blue2!]
    return Number.isInteger(r) && Number.isInteger(g) && r + b + g === total
  }, value),
  'proportion+/mix': ({ n: [cheap, dear, mixed, first], value }) => only(1, 200, (second) => same((cheap! * first! + dear! * second) / (first! + second), mixed!), value),
  'proportion+/ferries': ({ lines, value }) => {
    const [[a], [b]] = [numbers(lines[1]), numbers(lines[2])] as [[number], [number]]
    return only(a + 1, 120, (road) => {
      // За единицу времени паромы дошли до первой встречи. Дальше каждый ходит от берега к берегу.
      const from = (way: number) => (way % (2 * road) <= road ? way % (2 * road) : 2 * road - way % (2 * road))
      const gap = (t: number) => from(a * t) - (road - from((road - a) * t))
      let [early, late] = [1.001, 1.01]
      // Почти ноль тоже встреча: паромы могут сойтись у самого берега.
      while (gap(late) > 1e-6 && late < 9) { early = late; late += 0.01 }
      for (let i = 0; i < 50; i++) { const t = (early + late) / 2; if (gap(t) > 0) early = t; else late = t }
      return late * a > road && late * (road - a) > road && Math.abs(road - from(a * late) - b) < 1e-6
    }, value)
  },
  'proportion+/cows': ({ n: [n1, d1, n2, d2, n3], value }) => {
    const { x: grass, y: grows } = solve([`${n1! * d1!} = x + ${d1}y`, `${n2! * d2!} = x + ${d2}y`])
    let [rest, day] = [grass, 0]
    while (rest > 1e-9 && day < 500) { rest += grows - n3!; day++ }
    return grass > 0 && grows > 0 && same(rest, 0) && day === value
  },

  'formulas+/two-squares': ({ lines, value }) => {
    const [sum, difference] = lines.map((line) => Math.sqrt(numbers(line.split(' = ')[1])[0]!)) as [number, number]
    return same((sum + difference) / 2 * ((sum - difference) / 2), value)
  },
  'formulas+/fold-back': ({ lines, value }) => read(left(lines[0]!)) === value,
  'formulas+/ladder': ({ lines, value }) => {
    const [first, last] = lines.map(numbers) as [number[], number[]]
    let [total, sign] = [0, 1]
    for (let k = first[0]!; k >= last[1]!; k--) { total += sign * k * k; sign = -sign }
    // Последний квадрат вошёл с минусом, как и написано.
    return sign === 1 && first.every((k, i) => k === first[0]! - i) && last[0] === last[1]! + 1 && first[3]! > last[0]! && total === value
  },
  'formulas+/all-numbers': ({ lines, value }) => {
    const [, a, b, power] = lines[0]!.match(/^\((\d+)x − (\d+)\)\^(\d+)/)!.map(num) as [number, number, number, number]
    let row = [1]
    for (let i = 0; i < power; i++) row = [...row, 0].map((_, k) => (row[k] ?? 0) * -b + (row[k - 1] ?? 0) * a)
    return row.length === power + 1 && row.reduce((x, y) => x + y) === value
  },

  'factor+/lost': ({ lines, value }) => {
    const [one, two] = lines[0]!.split(' = ') as [string, string]
    const fits = range(-80, 80).map((x) => x / 2).filter((x) => same(read(one, { x }), read(two, { x })))
    return fits.length === 2 && Math.max(...fits) === value
  },
  'factor+/giants': ({ lines, value }) => same(read(left(lines[0]!)), value),
  'factor+/add-one': ({ lines, value }) => {
    const sums = range(1, 300).flatMap((x) => range(1, 300).filter((y) => x * y + x + y === numbers(lines[1])[0]).map((y) => x + y))
    return sums.length === 2 && sums.every((sum) => sum === value)
  },
  'factor+/four-in-row': ({ lines, value }) => value > 0 && read(lines[0]!) === value ** 2,

  'square+/flip': ({ lines, value }) => {
    const a = (value + Math.sqrt(value * value - 4)) / 2
    return [a, 1 / a].every((a) => a > 0 && same(read(left(lines[1]!), { a }), numbers(lines[1]).at(-1)!) && same(read(left(lines[2]!), { a }), value))
  },
  'square+/how-many': ({ lines, value }) => {
    const [expression, limit] = lines[0]!.split(' меньше ') as [string, string]
    return range(-60, 60).filter((x) => read(expression, { x }) < num(limit)).length === value
  },
  'square+/zero-sum': ({ lines, value }) => {
    const at = (x: number, y: number) => read(left(lines[0]!), { x, y })
    const [column, row] = [range(-20, 20).map((x) => at(x / 2, 0)), range(-20, 20).map((y) => at(0, y / 2) - at(0, 0))]
    const zeros = column.flatMap((a, i) => row.flatMap((b, j) => (a + b < 0.01 ? [{ sum: (i - 20) / 2 + (j - 20) / 2, height: a + b }] : [])))
    return zeros.length === 1 && zeros[0]!.sum === value && zeros[0]!.height === 0
  },
  'square+/lowest': ({ lines, value }) => {
    const height = (x: number) => read(lines[1]!.slice('Считаем '.length, -1), { x })
    let [from, to] = [0.01, 50]
    for (let i = 0; i < 100; i++) { const step = (to - from) / 3; if (height(from + step) < height(to - step)) to -= step; else from += step }
    return Math.abs(height(from) - value) < 1e-6 && !range(1, 40).some((x) => height(x) < value)
  },

  'discriminant+/gap': ({ lines, value }) => {
    const [small, big] = roots((x) => read(left(lines[0]!), { x, c: value }))
    return same(big - small, numbers(lines[1])[0]!)
  },
  'discriminant+/one-answer': ({ lines, value }) => {
    const spread = (k: number) => { const [a, b] = roots((x) => read(left(lines[0]!), { x, k })); return b - a }
    return range(1, 80).map((k) => k / 2).filter((k) => spread(k) === 0).join() === String(value)
  },
  'discriminant+/swap': ({ lines, value }) => {
    const [a, b] = roots((x) => read(left(lines[1]!), { x }))
    return b > a && [[a, b], [b, a]].every(([m, n]) => same(read(left(lines[2]!), { m: m!, n: n! }), value))
  },
  'discriminant+/settle': ({ n: [times, plus], value }) => [0.01, 1, 5000].every((x) => {
    for (let i = 0; i < 400; i++) x = Math.sqrt(x * times! + plus!)
    return same(x, value)
  }),
}
