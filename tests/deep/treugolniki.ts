import { read } from '../math'
import { far, num, range, same, turn, type Shown } from './tools'

type Point = [number, number]
type Size = Record<string, number>
const RAD = Math.PI / 180
const near = (a: number, b: number, off = 1e-6) => Math.abs(a - b) <= off * Math.max(1, Math.abs(b))
const point = (size: Size, name: string): Point => [size[`${name}x`]!, size[`${name}y`]!]
const gap = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
const middle = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
/** Площадь со знаком: плюс, если A, B, C идут против часовой стрелки. */
const signed = (a: Point, b: Point, c: Point) => ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2
const spread = (size: Size, names: string) => Math.abs(signed(...[...names].map((name) => point(size, name)) as [Point, Point, Point]))
/** Точка C стоит на отрезке AB. */
const between = (size: Size, [a, b, c]: string) => near(far(size, a! + c!) + far(size, c! + b!), far(size, a! + b!))
const onLine = (size: Size, names: string) => spread(size, names) < 1e-9 * Math.max(1, far(size, names.slice(0, 2)) ** 2)
/** Где встречаются прямые AB и CD. */
const meet = (a: Point, b: Point, c: Point, d: Point): Point => {
  const t = signed(a, c, d) / (signed(a, c, d) - signed(b, c, d))
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
}
/** Длина отрезка с чертежа, если отрезок known подписан числом. */
const measured = (size: Size, name: string, known: string, value: number) => far(size, name) / far(size, known) * value
/** Чертёж говорит то же, что надписи: каждая подписанная длина в одном масштабе с первой. */
const inScale = (size: Size, long: Record<string, number>) => {
  const [first] = Object.entries(long) as [[string, number]]
  return Object.entries(long).every(([name, value]) => near(measured(size, name, ...first), value))
}
const equalSides = (size: Size, ...pairs: [string, string][]) => pairs.every(([a, b]) => near(far(size, a), far(size, b)))
const isTriangle = (a: number, b: number, c: number) => a + b > c && b + c > a && a + c > b
const root = (left: (x: number) => number, right: (x: number) => number, whole = range(1, 200)) => whole.filter((x) => same(left(x), right(x)))

export const checks: Record<string, (shown: Shown) => boolean> = {
  'congruent/three-sides': ({ labels, size, value }) =>
    // Углы левого треугольника подписаны, у правого те же стороны, но стоят они зеркально.
    equalSides(size, ['AB', 'ED'], ['BC', 'EF'], ['CA', 'DF']) && labels.FDE === '?' && near(turn(size, 'CAB'), num(labels.CAB)) && near(turn(size, 'ABC'), num(labels.ABC))
      && near(turn(size, 'FDE'), value),
  'congruent/side-two-angles': ({ labels, size, value }) =>
    near(turn(size, 'CAB'), turn(size, 'FDE')) && near(turn(size, 'ABC'), turn(size, 'DEF')) && equalSides(size, ['AB', 'ED'])
      && inScale(size, { AB: num(labels.AB), BC: num(labels.BC), CA: num(labels.CA) }) && near(measured(size, 'FE', 'AB', num(labels.AB)), value),
  'congruent/crossing': ({ labels, size, value }) => {
    const [a, b, c] = [num(labels.OA), num(labels.CO), num(labels.AC)]
    const around = ['OD', 'DB', 'BO'].reduce((sum, side) => sum + measured(size, side, 'AC', c), 0)
    return inScale(size, { OA: a, CO: b, AC: c }) && between(size, 'ABO') && between(size, 'CDO') && equalSides(size, ['OA', 'OB'], ['OC', 'OD']) && near(around, value)
  },
  'congruent/river': ({ labels, size, n, value }) =>
    n[0] === n[1] && inScale(size, { BC: n[0]!, CD: n[1]!, ED: num(labels.ED), AB: value }) && onLine(size, 'ACE') && near(turn(size, 'ABC'), 90) && near(turn(size, 'CDE'), 90),
  'congruent/equal-angles': ({ labels, size, value }) => {
    const sides = root((x) => read(labels.CA!, { x }), (x) => read(labels.BC!, { x }))
    return near(turn(size, 'CAB'), turn(size, 'ABC')) && equalSides(size, ['CA', 'BC']) && sides.length === 1 && sides[0] === value
  },
  'congruent/shared-side': ({ labels, size, value }) =>
    equalSides(size, ['AB', 'AD'], ['CB', 'CD']) && near(turn(size, 'DAC'), num(labels.DAC)) && near(turn(size, 'ABC'), num(labels.ABC)) && near(turn(size, 'BCA'), value),
  'congruent/last-side': ({ lines, value }) => {
    const first = lines[1]!.match(/\d+/g)!.map(num)
    const second = lines[2]!.replace('Другого ', '').split(/, | и /)
    // Наборы сторон обязаны совпасть целиком, как их ни переставляй.
    const fits = range(1, 60).filter((x) => second.map((side) => read(side, { x })).sort((a, b) => a - b).join() === [...first].sort((a, b) => a - b).join())
    return isTriangle(...first as [number, number, number]) && fits.length === 1 && fits[0] === value
  },
  'congruent/two-parts': ({ labels, size, value }) =>
    equalSides(size, ['AD', 'DB']) && between(size, 'ACD') && near(turn(size, 'BAC'), num(labels.BAC)) && near(turn(size, 'BCA'), num(labels.BCA)) && near(turn(size, 'DBC'), value),

  'congruent+/square-inside': ({ labels, size, value }) =>
    equalSides(size, ['AB', 'BC'], ['BC', 'CD'], ['CD', 'DA'], ['AB', 'AP']) && near(turn(size, 'DAB'), 90) && near(turn(size, 'PAB'), num(labels.PAB)) && near(turn(size, 'PDC'), value),
  'congruent+/hidden-pair': ({ labels, size, value }) =>
    equalSides(size, ['AB', 'BC'], ['BC', 'CA'], ['CD', 'DE'], ['DE', 'EC']) && between(size, 'BEC') && near(turn(size, 'DBC'), num(labels.DBC)) && near(turn(size, 'AEC'), value),
  'congruent+/matches': ({ n: [angle], size, value }) => {
    // Кладём спички по одной: каждая начинается в конце прошлой и кончается на другой стороне угла, дальше от вершины, чем позапрошлая.
    const rays: Point[] = [[1, 0], [Math.cos(angle! * RAD), Math.sin(angle! * RAD)]]
    const put: { ray: number; far: number }[] = [{ ray: 1, far: 0 }, { ray: 0, far: 1 }]
    for (;;) {
      const [before, last] = [put.at(-2)!, put.at(-1)!]
      const from = [rays[last.ray]![0] * last.far, rays[last.ray]![1] * last.far] as Point
      const to = rays[1 - last.ray]!
      // Расстояние до точки s на другой стороне равно 1 при двух s. Одно из них это место позапрошлой спички.
      const along = from[0] * to[0] + from[1] * to[1]
      const room = 1 - (from[0] ** 2 + from[1] ** 2 - along ** 2)
      const next = along + Math.sqrt(Math.max(0, room))
      if (room < 0 || next <= before.far + 1e-9) break
      put.push({ ray: 1 - last.ray, far: next })
    }
    return near(turn(size, 'XOY'), angle!) && equalSides(size, ['OA', 'AB'], ['AB', 'BC']) && put.length - 1 === value
  },
  'congruent+/folded-corner': ({ labels, size, value }) => {
    const side = num(labels.DC)
    // Сгиб EF: всё, что ниже него, перевернулось, поэтому расстояния до E и до F не изменились.
    const folded = equalSides(size, ['ED', 'EX'], ['FD', 'FX'], ['EC', 'EK'], ['FC', 'FK'], ['DC', 'XK'])
    const square = equalSides(size, ['AB', 'BC'], ['BC', 'CD'], ['CD', 'DA']) && near(turn(size, 'ADC'), 90)
    return folded && square && between(size, 'ABX') && between(size, 'BCG') && onLine(size, 'XKG')
      && near(['XB', 'BG', 'GX'].reduce((sum, name) => sum + measured(size, name, 'DC', side), 0), value)
  },

  'cevians/median-area': ({ n: [all], size, value }) => between(size, 'ABM') && equalSides(size, ['AM', 'MB']) && near(spread(size, 'AMC') / spread(size, 'ABC') * all!, value),
  'cevians/bisector-angle': ({ labels, size, value }) =>
    near(turn(size, 'ABC'), num(labels.ABC)) && near(turn(size, 'BCA'), num(labels.BCA)) && between(size, 'BCD') && near(turn(size, 'DAB'), turn(size, 'DAC')) && near(turn(size, 'DAB'), value),
  'cevians/two-heights': ({ lines, labels, size, value }) =>
    inScale(size, { AB: num(labels.AB), CA: num(labels.CA), FC: num(lines[0]!.match(/\d+/)![0]), BK: value }) && between(size, 'ABF') && between(size, 'ACK') && near(turn(size, 'AFC'), 90) && near(turn(size, 'BKC'), 90),
  'cevians/half-around': ({ lines, size, value }) => {
    const whole = num(lines[1]!.match(/\d+/)![0])
    const half = num(lines[2]!.match(/\d+/)![0])
    const around = (names: string) => [...names].reduce((sum, name, i) => sum + measured(size, name + names[(i + 1) % names.length]!, 'FC', value), 0)
    return equalSides(size, ['CA', 'CB'], ['AF', 'FB']) && near(turn(size, 'BFC'), 90) && near(around('ABC'), whole) && near(around('AFC'), half)
  },
  'cevians/ladder': ({ lines, labels, size, value }) => {
    const long = num(lines[0]!.match(/\d+(,\d+)?/)![0])
    // Как бы ни стояла лестница, от её середины до угла одно и то же расстояние.
    const always = range(1, 89).every((t) => near(gap([0, 0], middle([long * Math.cos(t * RAD), 0], [0, long * Math.sin(t * RAD)])), value))
    return num(labels.AB) === long && inScale(size, { AB: long, CM: value }) && equalSides(size, ['AM', 'MB']) && near(turn(size, 'WCX'), 90) && always
  },
  'cevians/two-bisectors': ({ n: [given], size, value }) =>
    near(turn(size, 'IAB'), turn(size, 'IAC')) && near(turn(size, 'IBA'), turn(size, 'IBC')) && near(turn(size, 'AIB'), given!) && near(turn(size, 'BCA'), value),
  'cevians/median-angle': ({ labels, size, value }) =>
    near(turn(size, 'ACB'), 90) && between(size, 'ABM') && equalSides(size, ['AM', 'MB']) && near(turn(size, 'BAC'), num(labels.BAC)) && near(turn(size, 'CMB'), value),
  'cevians/bisector-parts': ({ labels, size, value }) =>
    near(turn(size, 'ACD'), turn(size, 'DCB')) && between(size, 'ABD') && inScale(size, { CA: num(labels.CA), BC: num(labels.BC), AD: num(labels.AD), DB: value }),

  'cevians+/six-pieces': ({ n: [dark], size, value }) => {
    const [a, b, c] = [point(size, 'A'), point(size, 'B'), point(size, 'C')]
    const [d, e] = [middle(b, c), middle(a, c)]
    const g = meet(a, d, b, e)
    const share = (Math.abs(signed(c, e, g)) + Math.abs(signed(c, g, d))) / Math.abs(signed(a, b, c))
    return [['D', d], ['E', e], ['G', g], ['F', middle(a, b)]].every(([name, at]) => gap(point(size, name as string), at as Point) < 1e-9) && near(value * share, dark!)
  },
  'cevians+/height-bisector': ({ n: [left, right], size, value }) =>
    near(turn(size, 'CAB'), left!) && near(turn(size, 'ABC'), right!) && between(size, 'ABD') && between(size, 'ABF') && near(turn(size, 'AFC'), 90)
      && near(turn(size, 'ACD'), turn(size, 'DCB')) && near(turn(size, 'DCF'), value),
  'cevians+/median-doubled': ({ labels, size, value }) =>
    between(size, 'BCM') && equalSides(size, ['BM', 'MC']) && near(far(size, 'AB'), 2 * far(size, 'AM')) && near(turn(size, 'BAM'), num(labels.BAM)) && near(turn(size, 'MAC'), value),
  'cevians+/three-heights': ({ n: heights, size, value }) => {
    // Площадь возьмём за единицу: стороны тогда 2 : высота, а площадь по трём сторонам обязана выйти та же с точностью до размера.
    const sides = heights.slice(0, 3).map((h) => 2 / h)
    const half = sides.reduce((sum, side) => sum + side, 0) / 2
    const area = Math.sqrt(sides.reduce((left, side) => left * (half - side), half))
    // Треугольник со сторонами sides в area раз меньше по площади, чем нужно: растянем его.
    const grow = 1 / Math.sqrt(area)
    const reach = area * grow * grow / (half * grow)
    const real = heights.slice(0, 3).map((h) => { const side = 2 / h * grow; return 2 * area * grow * grow / side })
    const drawn = [spread(size, 'ABC') * 2 / far(size, 'AB'), spread(size, 'ABC') * 2 / far(size, 'CA'), spread(size, 'ABC') * 2 / far(size, 'BC')]
    return isTriangle(...sides as [number, number, number]) && near(reach / real[0]!, value / heights[0]!)
      && equalSides(size, ['IX', 'IY'], ['IY', 'IZ']) && drawn.every((h, i) => near(h / far(size, 'IX'), heights[i]! / value))
  },

  'triangle-rule/longest': ({ labels, value }) => value === Math.max(...range(1, 99).filter((third) => isTriangle(num(labels.AB), num(labels.CA), third))),
  'triangle-rule/trip': ({ labels, n: [toWork, toGym], value }) => {
    // Зал может стоять где угодно на круге вокруг работы.
    const away = range(0, 360).map((t) => Math.hypot(toWork! + toGym! * Math.cos(t * RAD), toGym! * Math.sin(t * RAD)))
    return num(labels.BA) === toWork && num(labels.BC) === toGym && near(Math.min(...away), value)
  },
  'triangle-rule/how-many': ({ labels, size, value }) =>
    inScale(size, { AB: num(labels.AB), CA: num(labels.CA) }) && value === range(1, 99).filter((third) => isTriangle(num(labels.AB), num(labels.CA), third)).length,
  'triangle-rule/two-equal': ({ lines, value }) => {
    const [a, b] = lines[1]!.match(/\d+/g)!.map(num) as [number, number]
    const fits = [[a, a, b], [a, b, b]].filter((sides) => isTriangle(...sides as [number, number, number]))
    return fits.length === 1 && fits[0]!.reduce((sum, side) => sum + side, 0) === value
  },
  'triangle-rule/against': ({ lines, labels, size, value }) => {
    const sides = lines[0]!.match(/\d+/g)!.map(num)
    const [left, right] = [num(labels.CAB), num(labels.ABC)]
    const place = [left, right, 180 - left - right].sort((a, b) => a - b).indexOf(180 - left - right)
    const drawn = ['AB', 'BC', 'CA'].map((name) => measured(size, name, 'AB', value)).sort((a, b) => a - b)
    return [...sides].sort((a, b) => a - b).every((side, i) => near(side, drawn[i]!)) && [...sides].sort((a, b) => a - b)[place] === value
      && near(turn(size, 'CAB'), left, 0.02) && near(turn(size, 'ABC'), right, 0.02)
  },
  'triangle-rule/smallest-x': ({ labels, value }) =>
    value === range(1, 99).find((x) => isTriangle(read(labels.CA!, { x }), read(labels.BC!, { x }), num(labels.AB))),
  'triangle-rule/count-back': ({ lines, labels, size, value }) => {
    const [long, many] = [num(lines[0]!.match(/\d+/)![0]), num(lines[2]!.match(/\d+/)![0])]
    const fits = range(1, long - 1).filter((other) => range(1, 99).filter((third) => isTriangle(long, other, third)).length === many)
    return num(labels.AB) === long && inScale(size, { AB: long, CA: value }) && fits.length === 1 && fits[0] === value
  },
  'triangle-rule/to-the-river': ({ labels, size, value }) => {
    const [home, cottage, water] = [point(size, 'A'), point(size, 'B'), point(size, 'P')]
    const path = (x: number) => gap(home, [x, 0]) + gap([x, 0], cottage)
    const shortest = range(-400, 400).every((i) => path(water[0] + i / 200) >= path(water[0]) - 1e-12)
    return water[1] === 0 && shortest && near(turn(size, 'WPA'), num(labels.WPA)) && near(turn(size, 'APB'), value)
  },

  'triangle-rule+/all-with-sum': ({ n: [sum], value }) =>
    value === range(1, sum!).flatMap((a) => range(a, sum!).map((b) => [a, b, sum! - a - b] as const)).filter(([a, b, c]) => c >= b && isTriangle(a, b, c)).length,
  'triangle-rule+/folding-ruler': ({ lines, value }) => {
    // Куда достаёт конец после каждой части: от ближнего расстояния до дальнего.
    let [least, most] = [0, 0]
    for (const part of lines[1]!.match(/\d+/g)!.map(num)) [least, most] = [Math.max(0, part - most, least - part), most + part]
    return least === value
  },
  'triangle-rule+/four-houses': ({ n: [p, q], size, value }) => {
    const homes = ['A', 'B', 'C', 'D'].map((name) => point(size, name))
    const all = (at: Point) => homes.reduce((sum, home) => sum + gap(at, home), 0)
    // Спускаемся к наименьшей сумме с крупного шага на мелкий.
    let at: Point = [homes.reduce((s, h) => s + h[0], 0) / 4, homes.reduce((s, h) => s + h[1], 0) / 4]
    for (let step = p! / 4; step > 1e-9;) {
      const next = range(0, 15).map((i): Point => [at[0] + step * Math.cos(i * Math.PI / 8), at[1] + step * Math.sin(i * Math.PI / 8)]).find((to) => all(to) < all(at) - 1e-13)
      if (next) at = next; else step /= 2
    }
    return near(far(size, 'AC'), p!) && near(far(size, 'BD'), q!) && near(all(at), value)
  },
  'triangle-rule+/no-triangle': ({ n, value }) => {
    const longest = n.at(-1)!
    // best[j][i]: самый длинный набор по росту, в котором последние две палки i и j.
    const best = range(0, longest).map(() => range(0, longest).map(() => 2))
    let most = 2
    for (const j of range(2, longest)) for (const i of range(1, j - 1)) {
      for (let h = 1; h < i && h + i <= j; h++) best[j]![i] = Math.max(best[j]![i]!, best[i]![h]! + 1)
      most = Math.max(most, best[j]![i]!)
    }
    return most === value
  },

  'compass/treasure': ({ n: [a, b], labels, value }) => {
    // Места на расстоянии a от дуба лежат на круге. Считаем, сколько раз расстояние до колодца проходит через b.
    const away = num(labels.AB)
    const past = (t: number) => a! ** 2 + away ** 2 - 2 * a! * away * Math.cos(t) - b! ** 2
    const [near0, far0] = [past(0), past(Math.PI)]
    // От 0 до 180° расстояние только растёт, а вторая половина круга зеркальна.
    return value === (Math.abs(near0) < 1e-9 || Math.abs(far0) < 1e-9 ? 1 : near0 < 0 && far0 > 0 ? 2 : 0)
  },
  'compass/same-far': ({ labels, size, value }) => {
    const long = num(labels.MA)
    const drawn = ['PQ', 'RS'].every((names) => [...names].every((name) => near(far(size, `A${name}`), far(size, 'AP')))) && ['TU', 'VW'].every((names) => [...names].every((name) => near(far(size, `B${name}`), far(size, 'AP'))))
    return drawn && equalSides(size, ['AO', 'OB']) && near(turn(size, 'BOM'), 90) && inScale(size, { MA: long, AO: num(labels.AO) })
      && near(['AM', 'MB', 'BA'].reduce((sum, name) => sum + measured(size, name, 'MA', long), 0), value)
  },
  'compass/middle-line': ({ labels, size, value }) => {
    const long = num(labels.CB)
    return inScale(size, { CB: long, BA: num(labels.BA) }) && between(size, 'ACT') && equalSides(size, ['AT', 'TC']) && near(turn(size, 'CTD'), 90) && between(size, 'CBD')
      && near(['AD', 'DB', 'BA'].reduce((sum, name) => sum + measured(size, name, 'CB', long), 0), value)
  },
  'compass/halvings': ({ n: [whole, part], value }) => {
    let [angle, times] = [whole!, 0]
    while (angle > part!) { angle /= 2; times++ }
    return angle === part && times === value
  },
  'compass/halfway': ({ n: [low, high], size, value }) =>
    near(turn(size, 'AOB'), low!) && near(turn(size, 'AOC'), high!) && near(turn(size, 'BOD'), turn(size, 'DOC')) && near(turn(size, 'AOD'), value),
  'compass/six-steps': ({ labels, size, value }) => {
    const r = num(labels.OA)
    // Шагаем по кругу, пока не вернёмся: новая точка на расстоянии r и от центра, и от прошлой.
    const start = point(size, 'A')
    let [at, steps] = [start, 0]
    do { const [x, y] = at; at = [x / 2 - y * Math.sqrt(3) / 2, y / 2 + x * Math.sqrt(3) / 2]; steps++ } while (gap(at, start) > 1e-6 * r && steps < 100)
    return near(gap(at, start) + r, r) && near(gap(start, point(size, 'B')), r) && near(far(size, 'BC'), r) && steps * r === value
  },
  'compass/tower': ({ labels, size, value }) => {
    const [a, b, c] = [point(size, 'A'), point(size, 'B'), point(size, 'C')]
    const spot = middle(a, b)
    return inScale(size, { CA: num(labels.CA), BC: num(labels.BC), AB: num(labels.AB) }) && [a, b, c].every((home) => near(gap(spot, home), value))
  },
  'compass/equal-to-corners': ({ labels, size, value }) =>
    equalSides(size, ['OA', 'OB'], ['OB', 'OC']) && near(turn(size, 'OAB'), num(labels.OAB)) && near(turn(size, 'OBC'), num(labels.OBC)) && near(turn(size, 'OCA'), value)
      && near(spread(size, 'OAB') + spread(size, 'OBC') + spread(size, 'OCA'), spread(size, 'ABC')),

  'compass+/round-lake': ({ n: [least, most], size, value }) => {
    // Лодка стоит как на чертеже, берег обходим по кругу.
    const [boat, centre] = [point(size, 'L'), point(size, 'O')]
    const shore = range(0, 3600).map((i) => gap(boat, [centre[0] + value * Math.cos(i * RAD / 10), centre[1] + value * Math.sin(i * RAD / 10)]))
    return near(far(size, 'OA'), value) && near(Math.min(...shore), least!, 1e-5) && near(Math.max(...shore), most!, 1e-5)
  },
  'compass+/two-corners': ({ n: [one, two], value }) => {
    // Все углы, до которых можно дойти, прикладывая и вычитая уголки, в целых градусах полного круга.
    const reached = new Set([0])
    const queue = [0]
    while (queue.length) { const at = queue.pop()!; for (const by of [one!, two!, -one!, -two!]) { const to = ((at + by) % 360 + 360) % 360; if (!reached.has(to)) { reached.add(to); queue.push(to) } } }
    reached.delete(0)
    return Math.min(...reached) === value
  },
  'compass+/quarter-forever': ({ n: [whole], value }) => {
    let [piece, sum] = [whole! / 4, 0]
    for (let i = 0; i < 60; i++, piece /= 4) sum += piece
    return near(sum, value, 1e-9)
  },
  'compass+/three-villages': ({ labels, size, value }) => {
    const homes = ['A', 'B', 'C'].map((name) => point(size, name))
    const reach = (at: Point) => Math.max(...homes.map((home) => gap(at, home)))
    // Ищем лучшее место спуском: шаг в любую из 16 сторон, пока дальнее село становится ближе.
    let at: Point = [homes.reduce((s, h) => s + h[0], 0) / 3, homes.reduce((s, h) => s + h[1], 0) / 3]
    for (let step = value; step > 1e-10;) {
      const next = range(0, 15).map((i): Point => [at[0] + step * Math.cos(i * Math.PI / 8), at[1] + step * Math.sin(i * Math.PI / 8)]).find((to) => reach(to) < reach(at) - 1e-14)
      if (next) at = next; else step /= 2
    }
    return inScale(size, { AB: num(labels.AB), BC: num(labels.BC), CA: num(labels.CA) }) && near(reach(at), value, 1e-4)
  },

  'ceva/median-parts': ({ n: [whole], size, value }) => {
    const at = meet(point(size, 'A'), middle(point(size, 'B'), point(size, 'C')), point(size, 'B'), middle(point(size, 'A'), point(size, 'C')))
    return gap(point(size, 'M'), middle(point(size, 'A'), point(size, 'B'))) < 1e-9 && gap(point(size, 'O'), at) < 1e-9 && near(measured(size, 'CO', 'CM', whole!), value)
  },
  'ceva/seesaw': ({ n: [p, q, long], labels, size, value }) => {
    // Опору двигаем по сантиметру: доска замирает там, где тянет одинаково.
    const fits = range(1, long! - 1).filter((at) => same(p! * at, q! * (long! - at)))
    return num(labels.A!.split(' ')[0]) === p && num(labels.B!.split(' ')[0]) === q && fits.length === 1 && fits[0] === value && inScale(size, { AB: long!, SA: value })
  },
  'ceva/three-lines': ({ labels, size, value }) => {
    const parts = { AF: num(labels.AF), FB: num(labels.FB), BD: num(labels.BD), DC: num(labels.DC), CE: num(labels.CE), EA: value }
    const [a, b, c, d, e, f] = [...'ABCDEF'].map((name) => point(size, name)) as [Point, Point, Point, Point, Point, Point]
    return inScale(size, parts) && between(size, 'ABF') && between(size, 'BCD') && between(size, 'CAE') && gap(meet(a, d, b, e), meet(a, d, c, f)) < 1e-6 * gap(a, b)
  },
  'ceva/plate': ({ n: [p, q, r], size, value }) => {
    const [a, b, c] = ['A', 'B', 'C'].map((name) => point(size, name)) as [Point, Point, Point]
    const at = meet(a, middle(b, c), b, middle(a, c))
    return near(a[1], p!) && near(b[1], q!) && near(c[1], r!) && gap(at, point(size, 'G')) < 1e-9 * r! + 1e-9 && near(at[1], value) && near(far(size, 'SG'), value)
  },
  'ceva/areas-to-parts': ({ labels, size, value }) => {
    const scale = num(labels.BD) / far(size, 'BD')
    return between(size, 'BCD') && between(size, 'ADO') && near(spread(size, 'ABO') * scale ** 2, num(labels['in ABOO'])) && near(spread(size, 'AOC') * scale ** 2, num(labels['in AOOC'])) && near(far(size, 'DC') * scale, value)
  },
  'ceva/line-across': ({ labels, size, value }) =>
    inScale(size, { BC: num(labels.BC), CD: num(labels.CD), FB: num(labels.FB), EC: num(labels.EC), EA: num(labels.EA), AF: value })
      && between(size, 'ABF') && between(size, 'CAE') && between(size, 'BDC') && onLine(size, 'DEF'),
  'ceva/meet-at-x': ({ labels, size, value }) => {
    const parts = Object.fromEntries(Object.entries(labels).map(([name, text]) => [name, read(text, { x: value })]))
    const [a, b, c, d, e, f] = [...'ABCDEF'].map((name) => point(size, name)) as [Point, Point, Point, Point, Point, Point]
    return labels.AF === 'x' && inScale(size, parts) && between(size, 'ABF') && between(size, 'BCD') && between(size, 'CAE') && gap(meet(a, d, b, e), meet(a, d, c, f)) < 1e-6 * gap(a, b)
  },

  'ceva+/on-the-line': ({ labels, size, value }) => {
    const [a, b, c, d, e, f] = [...'ABCDEF'].map((name) => point(size, name)) as [Point, Point, Point, Point, Point, Point]
    const at = meet(b, e, c, f)
    return inScale(size, { AF: num(labels.AF), FB: num(labels.FB), CE: num(labels.CE), EA: num(labels.EA), DO: num(labels.DO), OA: value })
      && between(size, 'ABF') && between(size, 'CAE') && between(size, 'BCD') && gap(at, point(size, 'O')) < 1e-6 * gap(b, c) && gap(meet(a, d, b, e), at) < 1e-6 * gap(b, c)
  },
  'ceva+/fourth-piece': ({ labels, size, value }) => {
    const scale = num(labels['in OBC']) / spread(size, 'OBC')
    return between(size, 'ABF') && between(size, 'ACE') && between(size, 'BEO') && between(size, 'CFO') && near(spread(size, 'OBF') * scale, num(labels['in OBF'])) && near(spread(size, 'OCE') * scale, num(labels['in OCE']))
      && near((spread(size, 'AFO') + spread(size, 'AOE')) * scale, value)
  },
  'ceva+/middle-triangle': ({ lines, size, value }) => {
    const [part, rest] = lines[1]!.match(/\d+/g)!.map(num) as [number, number]
    const all = num(lines[2]!.match(/\d+/)![0])
    // Любой треугольник годится: берём свой, а не с чертежа.
    const [a, b, c]: [Point, Point, Point] = [[1, 7], [0, 0], [9, 0]]
    const along = (p: Point, q: Point): Point => [p[0] + (q[0] - p[0]) * part / (part + rest), p[1] + (q[1] - p[1]) * part / (part + rest)]
    const [d, e, f] = [along(b, c), along(c, a), along(a, b)]
    const inner = Math.abs(signed(meet(a, d, b, e), meet(b, e, c, f), meet(c, f, a, d)) / signed(a, b, c)) * all
    return near(inner, value) && near(far(size, 'BD') / far(size, 'DC'), part / rest) && near(far(size, 'CE') / far(size, 'EA'), part / rest) && near(far(size, 'AF') / far(size, 'FB'), part / rest)
      && near(spread(size, 'XYZ') / spread(size, 'ABC') * all, value) && onLine(size, 'ADX') && onLine(size, 'BEX') && onLine(size, 'CFY')
  },
  'ceva+/half-copy': ({ n: [low], size, value }) =>
    equalSides(size, ['OA', 'OB'], ['OB', 'OC'], ['BM', 'MC']) && near(turn(size, 'AFB'), 90) && near(turn(size, 'BKC'), 90) && near(turn(size, 'CLB'), 90)
      && onLine(size, 'AFH') && onLine(size, 'BKH') && onLine(size, 'CLH') && inScale(size, { MO: low!, HA: value }),
}
