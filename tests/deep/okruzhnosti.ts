import { far, num, range, turn, type Shown } from './tools'

type Size = Record<string, number>
type Point = [number, number]
const near = (a: number, b: number) => Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b))
const spot = (size: Size, name: string): Point => [size[`${name}x`]!, size[`${name}y`]!]
/** Перекошенное произведение: ноль, когда AB и CD идут в одну сторону. */
const skew = (size: Size, [a, b]: string, [c, d]: string) => {
  const [p, q, r, s] = [a, b, c, d].map((name) => spot(size, name!)) as [Point, Point, Point, Point]
  return ((q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0])) / (Math.hypot(q[0] - p[0], q[1] - p[1]) * Math.hypot(s[0] - r[0], s[1] - r[1]))
}
const parallel = (size: Size, one: string, two: string) => Math.abs(skew(size, one, two)) < 1e-6
/** Точка name лежит на отрезке ends. */
const between = (size: Size, name: string, ends: string) => near(far(size, ends[0]! + name) + far(size, name + ends[1]!), far(size, ends))
const middle = (size: Size, name: string, ends: string) => between(size, name, ends) && near(far(size, ends[0]! + name), far(size, name + ends[1]!))
const onCircle = (size: Size, centre: string, names: string) => [...names].every((name) => near(far(size, centre + name), far(size, centre + names[0]!)))
const square = (size: Size, corner: string) => near(turn(size, corner), 90)
/** Площадь многоугольника на чертеже, по его вершинам. */
const areaOf = (size: Size, names: string) => Math.abs([...names].reduce((sum, name, i) => {
  const [[x, y], [u, v]] = [spot(size, name), spot(size, names[(i + 1) % names.length]!)]
  return sum + x * v - u * y
}, 0)) / 2
const around = (size: Size, names: string) => [...names].reduce((sum, name, i) => sum + far(size, name + names[(i + 1) % names.length]!), 0)
/** Расстояние от точки до прямой, и подошва попадает внутрь отрезка. */
const apart = (size: Size, name: string, ends: string) => 2 * areaOf(size, name + ends) / far(size, ends)
/** Круг с центром centre через edge касается каждой стороны фигуры. */
const touches = (size: Size, centre: string, edge: string, names: string) => [...names].every((name, i) => {
  const next = names[(i + 1) % names.length]!
  return near(apart(size, centre, name + next), far(size, centre + edge)) && turn(size, centre + name + next) < 90 && turn(size, centre + next + name) < 90
})
/** Сколько единиц в одной мере чертежа: у всех известных длин масштаб обязан быть один. */
const unit = (size: Size, known: Record<string, number>) => {
  const all = Object.entries(known).map(([key, long]) => long / far(size, key))
  return all.every((k) => near(k, all[0]!)) ? all[0]! : NaN
}
/** Известные длины, подписанные на чертеже. */
const lengths = (labels: Record<string, string>) => Object.fromEntries(Object.entries(labels).filter(([key, text]) => key.length === 2 && /^\d+$/.test(text)).map(([key, text]) => [key, num(text)]))
const measured = ({ size, labels }: Shown) => unit(size, lengths(labels))
const angles = (size: Size, labels: Record<string, string>) => Object.entries(labels).every(([key, text]) => !/^\d+°$/.test(text) || near(turn(size, key), num(text)))
/** Искомая длина стоит на чертеже под знаком вопроса, меряем её в том же масштабе. */
const longAs = (shown: Shown, key: string, k = measured(shown)) => shown.labels[key] === '?' && near(far(shown.size, key) * k, shown.value)
const wideAs = ({ size, labels, value }: Shown, key: string) => labels[key] === '?' && angles(size, labels) && near(turn(size, key), value)
const oblique = (size: Size) => parallel(size, 'AB', 'DC') && parallel(size, 'BC', 'AD')
const trapezium = (size: Size) => parallel(size, 'AB', 'DC') && !parallel(size, 'BC', 'AD')
const first = (text: string) => num(text.match(/\d+/)![0])

export const checks: Record<string, (shown: Shown) => boolean> = {
  // Параллелограмм, ромб, трапеция.
  'quads/corner': (s) => oblique(s.size) && wideAs(s, 'ABC'),
  'quads/slant': (s) => oblique(s.size) && square(s.size, 'DHB') && between(s.size, 'H', 'AB') && near(areaOf(s.size, 'ABCD') * measured(s) ** 2, s.value),
  'quads/halves': ({ n: [ac, bd], size, labels, value }) => {
    const k = unit(size, { AC: ac!, BD: bd!, ...lengths(labels) })
    return oblique(size) && between(size, 'O', 'AC') && between(size, 'O', 'BD') && near(around(size, 'ABO') * k, value)
  },
  'quads/rhomb-side': (s) => oblique(s.size) && near(far(s.size, 'AB'), far(s.size, 'BC')) && longAs(s, 'BC', unit(s.size, { AC: s.n[0]!, BD: s.n[1]! })),
  'quads/kite': ({ n: [ac, bd], size, value }) => ['BC', 'CD', 'DA'].every((side) => near(far(size, side), far(size, 'AB'))) && near(areaOf(size, 'ABCD') * unit(size, { AC: ac!, BD: bd! }) ** 2, value),
  'quads/pond': (s) => middle(s.size, 'M', 'AC') && middle(s.size, 'N', 'BC') && longAs(s, 'AB'),
  'quads/trap-area': (s) => trapezium(s.size) && square(s.size, 'DHB') && near(areaOf(s.size, 'ABCD') * measured(s) ** 2, s.value),
  'quads/dike': (s) => trapezium(s.size) && near(far(s.size, 'BC'), far(s.size, 'DA')) && square(s.size, 'DHB') && longAs(s, 'HD'),

  // Какой бы ни была фигура с такими диагоналями, ответ один: кроме чертежа, проверяем ещё несколько.
  'quads+/midpoints': ({ lines, size, value }) => {
    const [e, f] = lines[2]!.match(/\d+/g)!.map(num) as [number, number]
    const inner = (points: Point[]) => {
      const half = points.map(([x, y], i): Point => { const [u, v] = points[(i + 1) % 4]!; return [(x + u) / 2, (y + v) / 2] })
      return half.reduce((sum, [x, y], i) => { const [u, v] = half[(i + 1) % 4]!; return sum + Math.hypot(x - u, y - v) }, 0)
    }
    const others = [[0.2, 0.7, 40], [0.5, 0.5, 90], [0.8, 0.3, 65]].every(([s, t, deg]) => {
      const way = [Math.cos(deg! * Math.PI / 180), Math.sin(deg! * Math.PI / 180)] as const
      return near(inner([[-s! * e, 0], [-t! * f * way[0], -t! * f * way[1]], [(1 - s!) * e, 0], [(1 - t!) * f * way[0], (1 - t!) * f * way[1]]]), value)
    })
    return others && ['KAB', 'LBC', 'MCD', 'NDA'].every(([m, ...ends]) => middle(size, m!, ends.join(''))) && near(around(size, 'KLMN') * unit(size, { AC: e, BD: f }), value)
  },
  'quads+/bisector': ({ lines, labels, size, value }) => {
    const [p, q] = lines[1]!.match(/\d+/g)!.map(num)
    return oblique(size) && between(size, 'K', 'CD') && near(turn(size, 'DAK'), turn(size, 'KAB')) && num(labels.KD) === p && num(labels.CK) === q
      && near(around(size, 'ABCD') * unit(size, lengths(labels)), value)
  },
  'quads+/square-crossing': (s) => {
    const { lines, size } = s
    const [ac, bd] = lines[0]!.match(/\d+/g)!.map(num)
    return trapezium(size) && between(size, 'X', 'AC') && between(size, 'X', 'BD') && square(size, 'BXC') && middle(size, 'M', 'AD') && middle(size, 'N', 'BC')
      && longAs(s, 'MN', unit(size, { AC: ac!, BD: bd! }))
  },
  'quads+/four-parts': ({ labels, size, value }) => {
    const [top, side] = [num(labels['in CDX']) / areaOf(size, 'CDX'), num(labels['in BCX']) / areaOf(size, 'BCX')]
    return trapezium(size) && between(size, 'X', 'AC') && between(size, 'X', 'BD') && near(top, side) && near(areaOf(size, 'ABCD') * top, value)
  },

  // Касательная и углы в круге.
  'inscribed/half': (s) => onCircle(s.size, 'O', 'ABC') && wideAs(s, 'ACB'),
  'inscribed/diameter': (s) => onCircle(s.size, 'O', 'ABC') && between(s.size, 'O', 'AB') && wideAs(s, 'ABC'),
  'inscribed/chord': (s) => onCircle(s.size, 'O', 'AB') && between(s.size, 'H', 'AB') && square(s.size, 'OHB') && longAs(s, 'AB'),
  'inscribed/two-tangents': (s) => onCircle(s.size, 'O', 'AB') && square(s.size, 'OAP') && square(s.size, 'OBP') && between(s.size, 'A', 'PE') && between(s.size, 'B', 'PF') && wideAs(s, 'BAP'),
  // Край планеты ищем перебором: самая далёкая от спутника точка круга, которую не закрывает сам круг.
  'inscribed/satellite': (s) => {
    const { n: [radius, high], labels, size, value } = s
    const seen = range(0, 90000).map((i) => i / 1000 * Math.PI / 180).filter((t) => radius! * Math.cos(t) ** 2 + radius! * Math.sin(t) ** 2 <= (radius! + high!) * Math.cos(t))
    const edge = seen.at(-1)!
    return num(labels.TO) === radius && num(labels.KS) === high && between(size, 'K', 'OS') && near(far(size, 'OK'), far(size, 'OT')) && square(size, 'OTS') && longAs(s, 'ST')
      && Math.abs(Math.hypot(radius! + high! - radius! * Math.cos(edge), radius! * Math.sin(edge)) - value) < 0.01
  },
  'inscribed/same-arc': (s) => onCircle(s.size, 'O', 'ABCD') && between(s.size, 'O', 'AD') && wideAs(s, 'BAD'),
  'inscribed/near-arc': (s) => onCircle(s.size, 'O', 'ABC') && near(turn(s.size, 'AOB'), first(s.lines[0]!)) && near(turn(s.size, 'AOC') + turn(s.size, 'COB'), turn(s.size, 'AOB')) && wideAs(s, 'ACB'),
  'inscribed/tangent-chord': (s) => onCircle(s.size, 'O', 'AB') && square(s.size, 'OAT') && between(s.size, 'A', 'ST') && near(turn(s.size, 'TAB'), first(s.lines[1]!)) && wideAs(s, 'AOB'),

  'inscribed+/crossing': (s) => onCircle(s.size, 'O', 'ABCD') && between(s.size, 'P', 'AC') && between(s.size, 'P', 'BD') && near(turn(s.size, 'AOB'), first(s.lines[0]!)) && near(turn(s.size, 'COD'), first(s.lines[1]!)) && wideAs(s, 'APB'),
  // Подбираем радиус: у какого круга хорда такой длины отстоит от края ровно на эту глубину.
  'inscribed+/plate': (s) => {
    const { lines, labels, size, value } = s
    const [chord, deep] = [first(lines[1]!), first(lines[2]!)]
    const fits = range(1, 100).filter((r) => [1, -1].some((side) => chord <= 2 * r && near(r - side * Math.sqrt(r * r - chord * chord / 4), deep)))
    return fits.length === 1 && fits[0] === value && num(labels.AB) === chord && num(labels.KH) === deep && onCircle(size, 'O', 'ABK') && square(size, 'KHB') && between(size, 'H', 'AB') && longAs(s, 'OB')
  },
  // Третью прямую проводим ещё в нескольких местах: сумма сторон не меняется.
  'inscribed+/folded': ({ lines, size, value }) => {
    const [away, r] = lines[1]!.match(/\d+/g)!.map(num) as [number, number]
    const half = Math.acos(r / away)
    const meet = (one: number, two: number): Point => { const long = r / Math.cos((one - two) / 2); return [long * Math.cos((one + two) / 2), long * Math.sin((one + two) / 2)] }
    const others = [-0.5, 0, 0.3, 0.8].every((share) => {
      const [c, d] = [meet(-half, share * half), meet(half, share * half)]
      return near(Math.hypot(c[0] - away, c[1]) + Math.hypot(d[0] - away, d[1]) + Math.hypot(c[0] - d[0], c[1] - d[1]), value)
    })
    return others && onCircle(size, 'O', 'AB') && square(size, 'OAP') && square(size, 'OBP') && between(size, 'C', 'PA') && between(size, 'D', 'PB')
      && near(apart(size, 'O', 'CD'), far(size, 'OA')) && near(around(size, 'PCD') * unit(size, { PO: away, OA: r }), value)
  },
  'inscribed+/sangaku': ({ n: [big, small], labels, size, value }) => {
    const k = unit(size, { AK: big!, BL: small! })
    // Маленький круг на той же прямой касается обоих: перебираем радиус и смотрим, хватает ли места.
    const gap = (one: number, two: number) => Math.sqrt((one + two) ** 2 - (one - two) ** 2)
    const fits = range(1, small!).filter((x) => near(gap(big!, x) + gap(x, small!), gap(big!, small!)))
    return fits.length === 1 && fits[0] === value && labels.T === '?' && near(far(size, 'CT') * k, value)
      && near(far(size, 'AB'), far(size, 'AK') + far(size, 'BL')) && near(far(size, 'AC'), far(size, 'AK') + far(size, 'CT')) && near(far(size, 'BC'), far(size, 'BL') + far(size, 'CT'))
      && ['AKE', 'BLE', 'CTE'].every((corner) => square(size, corner))
  },

  // Вписанные и описанные.
  'cyclic/opposite': (s) => onCircle(s.size, 'O', 'ABCD') && near(turn(s.size, 'DAB') + turn(s.size, 'ABC') + turn(s.size, 'BCD') + turn(s.size, 'CDA'), 360) && wideAs(s, 'BCD'),
  'cyclic/facing': (s) => touches(s.size, 'I', 'K', 'ABCD') && longAs(s, 'DA'),
  'cyclic/around-right': (s) => onCircle(s.size, 'O', 'ABC') && square(s.size, 'ACB') && longAs(s, 'OB', unit(s.size, { CB: s.n[0]!, AC: s.n[1]! })),
  'cyclic/inside-right': (s) => touches(s.size, 'I', 'K', 'ABC') && square(s.size, 'ACB') && longAs(s, 'KI'),
  'cyclic/three-heights': (s) => touches(s.size, 'I', 'K', 'ABC') && square(s.size, 'IKB') && near(areaOf(s.size, 'ABC') * measured(s) ** 2, s.value),
  'cyclic/trap-in': (s) => {
    const k = measured(s)
    return onCircle(s.size, 'O', 'ABCD') && trapezium(s.size) && near(around(s.size, 'ABCD') * k, first(s.lines[1]!)) && longAs(s, 'CB')
  },
  'cyclic/biggest-circle': (s) => touches(s.size, 'I', 'K', 'ABC') && near(areaOf(s.size, 'ABC') * measured(s) ** 2, first(s.lines[1]!)) && longAs(s, 'KI'),
  'cyclic/two-rules': (s) => onCircle(s.size, 'O', 'ABCD') && between(s.size, 'O', 'AB') && near(turn(s.size, 'CDA'), first(s.lines[1]!)) && wideAs(s, 'BAC'),

  'cyclic+/between-sides': (s) => trapezium(s.size) && near(far(s.size, 'BC'), far(s.size, 'DA')) && touches(s.size, 'I', 'K', 'ABCD') && longAs(s, 'KI'),
  'cyclic+/no-sides': ({ lines, size, value }) => {
    const [inner, outer] = lines[1]!.match(/\d+/g)!.map(num)
    return square(size, 'ACB') && onCircle(size, 'O', 'ABC') && touches(size, 'I', 'K', 'ABC') && near(areaOf(size, 'ABC') * unit(size, { IK: inner!, OA: outer! }) ** 2, value)
  },
  'cyclic+/hidden-circle': (s) => {
    const [ac] = s.lines[0]!.match(/\d+/g)!.map(num)
    return square(s.size, 'ABC') && square(s.size, 'CDA') && middle(s.size, 'M', 'AC') && between(s.size, 'H', 'BD') && square(s.size, 'MHB') && longAs(s, 'HM', unit(s.size, { AC: ac!, BD: first(s.lines[1]!) }))
  },
  'cyclic+/three-ways': (s) => {
    const { lines, size } = s
    const total = far(size, 'PA') + far(size, 'PB') + far(size, 'PC')
    return onCircle(size, 'O', 'ABCP') && near(far(size, 'AB'), far(size, 'BC')) && near(far(size, 'BC'), far(size, 'CA')) && longAs(s, 'PA', first(lines[2]!) / total)
  },
}
