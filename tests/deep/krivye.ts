import { read } from '../math'
import { num, range, type Shown } from './tools'

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))
const only = (found: number[], value: number) => found.length === 1 && near(found[0]!, value)
const ints = (text: string) => (text.match(/−?\d+/g) ?? []).map(num)
/** Все кривые вида «y = …» в строке. */
const curves = (text: string) => text.split(/y = /).slice(1).map((part) => part.replace(/(?: и кривая| и | или |, |:| идёт| скрыты).*$/, '').trim())
const spot = (text: string) => text.match(/\((−?\d+); (−?\d+)\)/)!.slice(1).map(num) as [number, number]
const halves = (far: number) => range(-2 * far, 2 * far).map((i) => i / 2).filter((x) => x !== 0)

export const checks: Record<string, (shown: Shown) => boolean> = {
  'hyperbola/find-y': ({ lines, value }) => near(read(curves(lines[0]!)[0]!, { x: ints(lines[1]!)[0]! }), value),
  'hyperbola/find-k': ({ lines, value }) => { const [x, y] = spot(lines[0]!); return only(range(-200, 200).filter((k) => near(read(curves(lines[0]!)[0]!, { x, k }), y)), value) },
  'hyperbola/seesaw': ({ lines, value }) => {
    const [[dad, far], [son]] = [ints(lines[2]!), ints(lines[3]!)] as [[number, number], [number]]
    return only(range(1, 400).filter((x) => son * x === dad * far), value) && son < dad
  },
  'hyperbola/graph': ({ size, labels, value }) => labels.p === 'A' && size.over === value && size.x1! * size.y1! === value && Math.abs(size.x1!) <= 7 && Math.abs(size.y1!) <= 4,
  'hyperbola/growth': ({ lines, value }) => {
    const [curve, times] = [curves(lines[0]!)[0]!, ints(lines[1]!)[0]!]
    return [1, 4, 7].every((x) => near(read(curve, { x: x * value }), times * read(curve, { x })))
  },
  'hyperbola/shifted': ({ lines, value }) => {
    const [curve, high] = [curves(lines[1]!)[0]!, ints(lines[2]!)[0]!]
    const [plain, moved] = [curves(lines[0]!.replace(' сдвинулась', ''))[0]!, curve.match(/^(\d+)\//)![1]!]
    return plain === `${moved}/x` && only(range(-60, 60).filter((x) => near(read(curve, { x }), high)), value)
  },
  'hyperbola/with-line': ({ lines, value }) => { const [a, b] = curves(lines[0]!) as [string, string]; return only(halves(60).filter((x) => x > 0 && near(read(a, { x }), read(b, { x }))), value) },
  'hyperbola/which': ({ lines, value }) => {
    const [x, y] = spot(lines[1]!)
    const mine = curves(lines[0]!).filter((curve) => near(read(curve, { x }), y))
    return curves(lines[0]!).length === 3 && mine.length === 1 && near(read(mine[0]!, { x: ints(lines[2]!)[0]! }), value)
  },

  'hyperbola+/other-meet': ({ lines, value }) => {
    const [line, first] = [curves(lines[0]!)[0]!, ints(lines[1]!)[0]!]
    const k = first * read(line, { x: first })
    return only(halves(60).filter((x) => x !== first && near(read(curves(lines[1]!.replace(' встречаются', ':'))[0]!, { x, k }), read(line, { x }))), value)
  },
  'hyperbola+/root-meet': ({ lines, value }) => { const [a, b] = curves(lines[0]!) as [string, string]; return only(halves(200).filter((x) => x > 0 && near(read(a, { x }), read(b, { x }))), value) },
  'hyperbola+/flip': ({ lines, value }) => {
    const [curve, [x, high], [back]] = [curves(lines[0]!)[0]!, ints(lines[1]!) as [number, number], ints(lines[2]!) as [number]]
    // Какими бы ни были скрытые числа, подходящие к первой точке, во второй выходит одно и то же.
    return back === -x && [-3, 0, 1, 2.5].every((a) => {
      const rest = high - read(curve, { a, b: 0, x })
      return near(read(curve, { a, b: rest * x, x: back }), value)
    })
  },
  'hyperbola+/under': ({ lines, value }) => {
    const curve = curves(lines[2]!)[0]!
    return range(1, 60).flatMap((x) => range(1, 60).filter((y) => y <= read(curve, { x }) + 1e-9)).length === value
  },
}
