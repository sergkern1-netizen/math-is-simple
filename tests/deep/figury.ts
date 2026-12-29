import { num, range, same, type Shown } from './tools'

type Point = [number, number]
/** Площадь многоугольника по его углам. */
const areaOf = (points: Point[]) => Math.abs(points.reduce((sum, [x, y], i) => { const [u, v] = points[(i + 1) % points.length]!; return sum + x * v - u * y }, 0)) / 2
const far = ([x, y]: Point, [u, v]: Point) => Math.hypot(x - u, y - v)

export const checks: Record<string, (shown: Shown) => boolean> = {
  // Клетки двора, которые лежат вне клумбы.
  'area+/path': ({ n: [w, h, t], value }) => {
    let cells = 0
    for (const x of range(0, w! + 2 * t! - 1)) for (const y of range(0, h! + 2 * t! - 1)) if (x < t! || x >= t! + w! || y < t! || y >= t! + h!) cells++
    return cells === value
  },
  // Вершина стоит где угодно, площади кусков от этого не меняются.
  'area+/split': ({ n: [m, n, whole], value }) => [-3, 0, 2, 11].every((x) => {
    const top: Point = [x, 2 * whole! / (m! + n!)]
    const pieces = [areaOf([[0, 0], [m!, 0], top]), areaOf([[m!, 0], [m! + n!, 0], top])]
    return same(pieces[0]! + pieces[1]!, whole!) && same(Math.min(...pieces), value)
  }),
  // Строим прямоугольник и точку, у которых три площади именно такие, и меряем четвёртую.
  'area+/inside': ({ n: [top, right, bottom], value }) => [1, 5, 12].every((width) => {
    const height = 2 * (top! + bottom!) / width
    const point: Point = [width - 2 * right! / height, 2 * top! / width]
    const corners: Point[] = [[0, 0], [width, 0], [width, height], [0, height]]
    const [a, b, c, d] = corners.map((corner, i) => areaOf([corner, corners[(i + 1) % 4]!, point])) as [number, number, number, number]
    return point[0] > 0 && point[0] < width && point[1] < height && same(a, top!) && same(b, right!) && same(c, bottom!) && same(d, value)
  }),
  // Мелкая сетка точек листа и несколько поворотов верхнего листа.
  'area+/covered': ({ n: [side], value }) => [7, 20, 45, 71].every((angle) => {
    const [cos, sin] = [Math.cos(angle * Math.PI / 180), Math.sin(angle * Math.PI / 180)]
    const net = 200
    let covered = 0
    for (const i of range(0, net - 1)) for (const j of range(0, net - 1)) {
      const [x, y] = [((i + 0.5) / net - 0.5) * side!, ((j + 0.5) / net - 0.5) * side!]
      const [u, v] = [x * cos + y * sin, y * cos - x * sin]
      if (u >= 0 && v >= 0 && u <= side! * 1.05 && v <= side! * 1.05) covered++
    }
    return Math.abs(covered / net ** 2 * side! ** 2 / value - 1) < 0.01
  }),

  // Лестница и пол с чертежа. Сдвигаем низ, пока верх не опустится на сколько сказано.
  'pythagoras+/ladder': ({ lines, labels, size, value }) => {
    const [floor, ladder] = [num(labels.w), num(labels.d)]
    const drop = Number(lines[1]!.match(/\d+/)![0])
    const height = (x: number) => Math.sqrt(ladder ** 2 - x ** 2)
    const fit = range(1, ladder - floor).filter((moved) => same(height(floor) - height(floor + moved), drop))
    return size.w === floor && same(Math.hypot(size.w, size.h!), ladder) && fit.length === 1 && fit[0] === value
  },
  // Самое большое расстояние между точками коробки: перебираем все пары углов.
  'pythagoras+/box': ({ n: [a, b, h], value }) => {
    const corners = [0, a!].flatMap((x) => [0, b!].flatMap((y) => [0, h!].map((z) => [x, y, z] as const)))
    return same(Math.max(...corners.flatMap((p) => corners.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])))), value)
  },
  // Точка на берегу перебирается подряд, короче ответа пути нет, а такой путь есть.
  'pythagoras+/river': ({ lines, value }) => {
    const [[a, b], [along]] = [lines[0]!, lines[1]!].map((line) => line.match(/\d+/g)!.map(Number)) as [[number, number], [number]]
    const ways = range(0, 20000).map((i) => { const x = along * i / 20000; return far([0, a], [x, 0]) + far([x, 0], [along, b]) })
    const best = Math.min(...ways)
    return best >= value - 1e-9 && best - value < 1e-5
  },
  'pythagoras+/reed': ({ n: [above, aside], value }) => {
    const fit = range(1, 400).map((i) => i / 4).filter((depth) => same(Math.hypot(depth, aside!), depth + above!))
    return fit.length === 1 && fit[0] === value
  },
}
