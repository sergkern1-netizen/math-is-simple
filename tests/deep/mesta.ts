import { range, same, type Shown } from './tools'

const only = (found: number[], value: number) => found.length === 1 && found[0] === value
const spots = range(-80, 80)

export const checks: Record<string, (shown: Shown) => boolean> = {
  'modulus/distance': ({ n: [a, b], value }) => { let [at, steps] = [a!, 0]; while (at < b!) { at++; steps++ } return steps === value },
  'modulus/inside-count': ({ n: [, a], value }) => spots.filter((x) => Math.abs(x) < a!).length === value,
  'modulus/two-answers': ({ n: [r], value }) => value === Math.min(...spots.filter((x) => Math.abs(x) === r)),
  'modulus/shifted': ({ n: [a, r], value }) => value === Math.min(...spots.filter((x) => Math.abs(x - Math.abs(a!)) === r)),
  'modulus+/middle': ({ n: [a, b], value }) => only(spots.filter((x) => Math.abs(x - Math.abs(a!)) === Math.abs(x - Math.abs(b!))), value),
  'modulus+/far-near': ({ lines, value }) => { const [m, a, n] = lines[2]!.match(/\d+/g)!.map(Number) as [number, number, number]; return spots.filter((x) => m < Math.abs(x - a) && Math.abs(x - a) <= n).length === value },
  'modulus+/well': ({ lines, value }) => { const homes = lines[0]!.match(/\d+/g)!.map(Number); const way = (x: number) => homes.reduce((s, h) => s + Math.abs(x - h), 0); const best = Math.min(...spots.map(way)); return only(spots.filter((x) => way(x) === best), value) },
  'modulus+/beyond': ({ lines, value }) => { const [a, b, total] = lines[0]!.match(/\d+/g)!.map(Number) as [number, number, number]; return value === Math.max(...spots.filter((x) => Math.abs(x - a) + Math.abs(x - b) === total)) },

  'points/across': ({ size, n: [y], value }) => size.x1 === value && size.y1 === y,
  'points/height': ({ size, n: [x], value }) => size.y1 === value && size.x1 === x,
  'points/mirror': ({ lines, n: [x, y], value }) => x! + value === 0 && lines[2]!.endsWith(`; ${String(y).replace('-', '−')})`),
  'points/length': ({ n: [x, y, z, y2], value }) => y === y2 && value === z! - x!,
  'points/centre': ({ n: [x, y, x2, y2, half], value }) => same(value - x!, x2! - value) && same(half! - y!, y2! - half!),
  'points/fourth': ({ size: { x1, y1, x2, y2, x3, y3 }, lines, value }) => {
    // Прямые углы в A, B и C и замкнутость: ABCD параллелограмм.
    const y = Number(lines[1]!.match(/; (−?\d+)\)/)![1]!.replace('−', '-'))
    return (x2! - x1!) * (x3! - x2!) + (y2! - y1!) * (y3! - y2!) === 0 && value === x1! + x3! - x2! && y === y1! + y3! - y2!
  },
  'points/area': ({ n: [x, y, z, t], value }) => range(x!, z! - 1).flatMap(() => range(y!, t! - 1)).length === value,
  'points+/quarter-turn': ({ size: { x1, y1 }, n: [height], value }) => value * x1! + height! * y1! === 0 && value ** 2 + height! ** 2 === x1! ** 2 + y1! ** 2 && x1! * height! - y1! * value > 0,
  'points+/slanted': ({ size: { x1, y1, x2, y2, x3, y3 }, value }) => {
    // Площадь по долям узких вертикальных полосок между сторонами: высота полоски меняется по прямой, поэтому середины хватает.
    const at = (x: number, a: number[], b: number[]) => (x < Math.min(a[0]!, b[0]!) || x > Math.max(a[0]!, b[0]!) || a[0] === b[0] ? null : a[1]! + (b[1]! - a[1]!) * (x - a[0]!) / (b[0]! - a[0]!))
    const [a, b, c] = [[x1!, y1!], [x2!, y2!], [x3!, y3!]] as [number[], number[], number[]]
    const area = range(0, 99).map((i) => { const x = (i + 0.5) / 10; const ys = [at(x, a, b), at(x, b, c), at(x, c, a)].filter((y) => y !== null) as number[]; return ys.length ? (Math.max(...ys) - Math.min(...ys)) / 10 : 0 }).reduce((p, q) => p + q)
    return Math.abs(area - value) < 1e-6
  },
  'points+/routes': ({ lines, value }) => { const [, , w, h] = lines[0]!.match(/\d+/g)!.map(Number) as [number, number, number, number]; const ways = (x: number, y: number): number => (x === 0 || y === 0 ? 1 : ways(x - 1, y) + ways(x, y - 1)); return ways(w, h) === value },
  'points+/bounce': ({ lines, value }) => {
    const a = Number(lines[0]!.match(/; (\d+)\)/)![1]); const [w, b] = lines[1]!.match(/\((\d+); (\d+)\)/)!.slice(1).map(Number) as [number, number]
    const road = (x: number) => Math.hypot(x, a) + Math.hypot(w - x, b)
    return range(0, w * 20).every((i) => road(value) <= road(i / 20) + 1e-9)
  },

  'box/volume': ({ labels, value }) => Number(labels.w) * Number(labels.d) * Number(labels.h) === value,
  'box/cube': ({ n: [a], value }) => range(1, a!).reduce((s) => s + a! * a!, 0) === value,
  'box/height': ({ labels, n: [v], value }) => labels.h === '?' && Number(labels.w) * Number(labels.d) * value === v,
  'box/packing': ({ n: [w, d, h, k], value }) => [w, d, h].every((s) => s! % k! === 0) && w! * d! * h! / k! ** 3 === value,
  'box/wrap': ({ labels, value }) => { const [w, d, h] = [labels.w, labels.d, labels.h].map(Number) as [number, number, number]; return [w * d, w * d, d * h, d * h, w * h, w * h].reduce((p, q) => p + q) === value },
  'box/aquarium': ({ n: [w, d, h], value }) => same(w! * d! * h! / 1000, value),
  'box/grow': ({ n: [litres, k], value }) => same(Math.cbrt(value / litres!), k!),
  'box+/unpainted': ({ n: [a, b, c], value }) => range(1, a!).flatMap((x) => range(1, b!).flatMap((y) => range(1, c!).filter((z) => x > 1 && x < a! && y > 1 && y < b! && z > 1 && z < c!))).length === value,
  'box+/stone': ({ n: [w, d, up], value }) => same(w! * d! * up! / 1000, value),
  'box+/three-faces': ({ n: [ab, bc, ac], value }) => range(1, 60).some((a) => ab! % a === 0 && ac! % a === 0 && ab! / a * (ac! / a) === bc! && a * (ab! / a) * (ac! / a) === value),
  'box+/tunnels': ({ n: [a], value }) => {
    const mid = (a! + 1) / 2
    let left = 0
    for (const x of range(1, a!)) for (const y of range(1, a!)) for (const z of range(1, a!)) if ([x, y, z].filter((c) => c === mid).length < 2) left++
    return left === value
  },
}
