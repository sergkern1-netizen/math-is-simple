import { read } from '../math'
import { num, range, same, type Shown } from './tools'

type Point = [number, number]
const RAD = Math.PI / 180
const near = (a: number, b: number, share = 0.006) => Math.abs(a - b) < share * Math.abs(b)
const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
/** Угол at между направлениями на p и q, в градусах. */
const angle = (at: Point, p: Point, q: Point) => {
  const [u, v] = [minus(p, at), minus(q, at)]
  return Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) / RAD
}
/** Где встречаются прямые через p вдоль u и через q вдоль v. */
const meet = (p: Point, u: Point, q: Point, v: Point): Point => {
  const t = ((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]) / (u[0] * v[1] - u[1] * v[0])
  return [p[0] + t * u[0], p[1] + t * u[1]]
}
const areaOf = (a: Point, b: Point, c: Point) => { const [u, v] = [minus(b, a), minus(c, a)]; return Math.abs(u[0] * v[1] - u[1] * v[0]) / 2 }
/** Площадь по клеткам: сколько мелких квадратиков внутри квадрата от −reach до reach попадает в фигуру. */
const cells = (reach: number, inside: (x: number, y: number) => boolean, n = 400) => {
  const step = 2 * reach / n
  let count = 0
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (inside(-reach + (i + 0.5) * step, -reach + (j + 0.5) * step)) count++
  return count * step * step
}

export const checks: Record<string, (shown: Shown) => boolean> = {
  'angles+/clock': ({ lines, value }) => {
    const [h, m] = lines[0]!.match(/(\d+):(\d+)/)!.slice(1).map(Number) as [number, number]
    // Стрелки идут с полуночи по минуте.
    let [hour, minute] = [0, 0]
    for (let i = 0; i < h * 60 + m; i++) { hour += 0.5; minute = (minute + 6) % 360 }
    const apart = Math.abs(hour - minute)
    return value === Math.min(apart, 360 - apart) && value < 180
  },
  'angles+/halved': ({ labels, value, size }) => {
    const top = num(labels.C)
    // Ответ один и тот же, как ни раздели остаток между нижними углами.
    return same(size.A! + size.B! + top, 180) && [0.2, 0.44, 0.7].every((share) => {
      const [a, b] = [(180 - top) * share, (180 - top) * (1 - share)]
      const dir = (deg: number): Point => [Math.cos(deg * RAD), Math.sin(deg * RAD)]
      const apex = meet([0, 0], dir(a), [1, 0], dir(180 - b))
      const inner = meet([0, 0], dir(a / 2), [1, 0], dir(180 - b / 2))
      return near(angle(apex, [0, 0], [1, 0]), top) && near(angle(inner, [0, 0], [1, 0]), value, 1e-6)
    })
  },
  'angles+/star': ({ lines, value }) => {
    const known = lines[2]!.match(/\d+/g)!.map(num)
    // Карандаш рисует звезду: первые четыре луча по условию, последняя линия возвращает его в начало.
    const at: Point[] = [[0, 0]]
    let turn = 0
    const go = (far: number) => { const [x, y] = at.at(-1)!; at.push([x + far * Math.cos(turn * RAD), y + far * Math.sin(turn * RAD)]) }
    go(1)
    for (const tip of known.slice(0, 2)) { turn += 180 - tip; go(1) }
    turn += 180 - known[2]!
    const from = at.at(-1)!
    const along: Point = [Math.cos(turn * RAD), Math.sin(turn * RAD)]
    const back = turn + 180 - known[3]!
    const last = meet(from, along, [0, 0], [Math.cos(back * RAD), Math.sin(back * RAD)])
    return same(num(lines[2]!.match(/\d+/)![0]), known[0]!) && Math.abs(angle([0, 0], at[1]!, last) - value) < 1e-6
  },
  'angles+/forgotten': ({ lines, value }) => {
    const sum = num(lines[1]!.match(/\d+/)![0])
    const fits = range(3, 60).filter((n) => { const lost = (n - 2) * 180 - sum; return lost > 0 && lost < 180 })
    return fits.length === 1 && fits[0] === value
  },

  'circle+/two-wheels': ({ n: [front, rear, more], value }) => {
    const fits = range(1, 400).filter((turns) => same(turns * Math.PI * front! / (Math.PI * rear!) - turns, more!))
    return fits.length === 1 && fits[0] === value
  },
  'circle+/leash': ({ n: [a, b, rope], value }) => {
    // Угол с собакой в точке (0; 0), дом занимает x от 0 до b и y от 0 до a.
    const far = (x: number, y: number) => {
      if (x > 0 && x < b! && y > 0 && y < a!) return Infinity
      if (x <= 0 || y <= 0) return Math.hypot(x, y)
      return Math.min(y >= a! ? a! + Math.hypot(x, y - a!) : Infinity, x >= b! ? b! + Math.hypot(x - b!, y) : Infinity)
    }
    return near(cells(rope!, (x, y) => far(x, y) <= rope!), value * Math.PI)
  },
  'circle+/rolling-coin': ({ n: [coin, big], value }) => {
    // Точка касания стоит на месте, поэтому центр едет ровно со скоростью края монеты.
    let turned = 0
    const steps = 720
    const centre = (i: number): Point => [(big! + coin!) * Math.cos(2 * Math.PI * i / steps), (big! + coin!) * Math.sin(2 * Math.PI * i / steps)]
    for (let i = 0; i < steps; i++) turned += Math.hypot(...minus(centre(i + 1), centre(i))) / coin!
    return near(turned / (2 * Math.PI), value, 1e-4)
  },
  'circle+/leaf': ({ n: [side, radius, square], value }) => {
    const half = side! / 2
    const leaf = cells(half, (x, y) => Math.hypot(x + half, y + half) <= radius! && Math.hypot(x - half, y - half) <= radius!)
    return near(leaf, value * Math.PI - square!)
  },

  'similar+/lamp': ({ n: [lamp, away, post], value }) => {
    // Высота луча над столбиком, если тень кончается через value метров.
    const [end, x] = [away! + value, away!]
    return same(lamp! * (end - x) / end, post!)
  },
  'similar+/turned': ({ lines, labels, size, value }) => {
    const [p, q] = lines[1]!.match(/\d+/g)!.map(num) as [number, number]
    return labels.h === '?' && labels.w === `${p} и ${q}` && same(size.at! * size.w!, p) && size.w === p + q
      && Math.abs(angle([0, value], [-p, 0], [q, 0]) - 90) < 1e-6
  },
  'similar+/three-inside': ({ lines, value }) => {
    const parts = lines[2]!.match(/\d+/g)!.map(num)
    // Треугольник площадью value, а точка внутри делит его так, что два первых куска верны. Третий обязан сойтись сам.
    const [A, B]: [Point, Point] = [[0, 0], [10, 0]]
    const C: Point = [3, value / 5]
    const [u, v] = parts.map((part) => Math.sqrt(part / value)) as [number, number]
    const w = 1 - u - v
    const P: Point = [u * A[0] + v * B[0] + w * C[0], u * A[1] + v * B[1] + w * C[1]]
    const [ab, bc, ca] = [minus(B, A), minus(C, B), minus(A, C)]
    const pieces = [
      areaOf(P, meet(P, ab, B, bc), meet(P, ca, B, bc)),
      areaOf(P, meet(P, ab, C, ca), meet(P, bc, C, ca)),
      areaOf(P, meet(P, bc, A, ab), meet(P, ca, A, ab)),
    ]
    return same(areaOf(A, B, C), value) && pieces.every((piece, i) => Math.abs(piece - parts[i]!) < 1e-6)
  },
  'similar+/crossed-ropes': ({ n: [a, b, d], value }) =>
    same(meet([0, a!], [d!, -a!], [0, 0], [d!, b!])[1], value),

  'trig+/hill': ({ lines, value }) => {
    const [far, close] = [lines[1]!.match(/1\/\d+/)![0], lines[2]!.match(/1\/\d+/)![0]].map((tg) => value / read(tg)) as [number, number]
    return same(far - close, num(lines[2]!.match(/\d+/)![0]))
  },
  'trig+/no-root': ({ lines, value }) => {
    const at = Math.atan(read(lines[0]!.match(/= (.+?),/)![1]!))
    return same(Math.sin(at) * Math.cos(at), value)
  },
  'trig+/mirror-sum': ({ lines, value }) => {
    const step = num(lines[0]!.match(/\d+/)![0])
    const [first, second, last] = lines.slice(1).join(' ').match(/\d+(?=°)/g)!.map(num) as [number, number, number]
    let sum = 0
    let at = first
    for (; at < last; at += step) sum += Math.sin(at * RAD) ** 2
    return second === first + step && at === last && same(sum + Math.sin(last * RAD) ** 2, value)
  },
  'trig+/fifteen': ({ labels, value }) => {
    const [long, a] = [num(labels.d), num(labels.a)]
    return same(value, long * Math.sin(a * RAD) * long * Math.cos(a * RAD) / 2)
  },
}
