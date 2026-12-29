import type { Drawing } from '../engine/types'
import { holds, read } from './math'
import { checks as bukvy } from './deep/bukvy'
import { checks as deliteli } from './deep/deliteli'
import { checks as drobi } from './deep/drobi'
import { checks as figury } from './deep/figury'
import { checks as grafiki } from './deep/grafiki'
import { checks as mery } from './deep/mery'
import { checks as mesta } from './deep/mesta'
import { checks as puti } from './deep/puti'
import { checks as ryady } from './deep/ryady'
import { checks as schet } from './deep/schet'
import { checks as stepeni } from './deep/stepeni'
import { checks as stolbik } from './deep/stolbik'
import { checks as ugly } from './deep/ugly'
import { checks as chisla } from './deep/chisla'
import { checks as vyrazheniya } from './deep/vyrazheniya'
import { checks as uravneniya } from './deep/uravneniya'
import { checks as krivye } from './deep/krivye'
import { checks as treugolniki } from './deep/treugolniki'
import { checks as okruzhnosti } from './deep/okruzhnosti'
import { checks as sluchay } from './deep/sluchay'
import { num, range, same, solve, type Shown } from './deep/tools'

const system = ({ lines, value }: Shown) => same(solve(lines.slice(0, 2))[lines[2]!.at(-5) as 'x' | 'y'], value)

/** Самая низкая или самая высокая точка кривой из первой строки, найденная по трём её точкам. */
function top(curve: (x: number) => number) {
  const [y0, y1, y2] = [curve(0), curve(1), curve(-1)]
  const [a, b] = [(y1 + y2) / 2 - y0, (y1 - y2) / 2]
  const x = -b / (2 * a)
  return { a, x, y: curve(x) }
}
const curveOf = (line: string) => { const right = line.split(' = ')[1]!; return (x: number) => read(right, { x, t: x }) }
/** Прямоугольный треугольник: третья сторона по двум известным. */
const third = (c: number, a: number) => Math.sqrt(c * c - a * a)
const terms = (text: string) => text.split(', ').filter((t) => /\d/.test(t)).map((t) => num(t))

/** Как проверить пример каждого вида, не заглядывая в его данные. */
export const CHECKS: Record<string, (shown: Shown) => boolean> = {
  ...schet, ...stolbik, ...deliteli, ...drobi, ...mery, ...puti, ...stepeni, ...bukvy, ...figury, ...mesta, ...grafiki, ...ryady, ...ugly,
  ...chisla, ...vyrazheniya, ...uravneniya, ...krivye, ...treugolniki, ...okruzhnosti, ...sluchay,

  'inequality/greatest': ({ lines, value }) => value === Math.max(...range(-60, 60).filter((x) => holds(lines[0]!, { x }))),
  'inequality/smallest': ({ lines, value }) => value === Math.min(...range(-60, 60).filter((x) => holds(lines[0]!, { x }))),
  'inequality/between': ({ lines, value }) => value === range(-60, 60).filter((x) => holds(lines[0]!, { x })).length,
  ...Object.fromEntries(['move', 'divide', 'flip'].map((form) => [`inequality/${form}`, ({ lines, value }: Shown) =>
    range(-120, 120).every((x) => holds(lines[0]!, { x: x / 2 }) === holds(lines[1]!.replace('□', `(${String(value).replace('-', '−')})`), { x: x / 2 }))])),

  ...Object.fromEntries(['sum-difference', 'times', 'minus-rows', 'put-in', 'multiply'].map((form) => [`system/${form}`, system])),
  'system/rabbits': ({ n: [heads, legs], value }) => same(4 * value + 2 * (heads! - value), legs!) && value < heads!,

  'line/height': ({ lines, value }) => same(curveOf(lines[0]!)(num(lines[1]!.match(/x = (−?\d+)/)![1])), value),
  'line/crossing': ({ lines, value, size }) => size.x1 === 0 && size.y1 === value && same(read(lines[0]!.split(' = ')[1]!, { x: 1, b: value }), size.y2!),
  'line/slope': ({ value, size }) => same((size.y2! - size.y1!) / (size.x2! - size.x1!), value) && Math.max(...Object.values(size).map(Math.abs)) <= 5,
  'line/two-points': ({ lines, value }) => { const [x1, y1, x2, y2] = lines[0]!.match(/−?\d+/g)!.map(num) as [number, number, number, number]; return same((y2 - y1) / (x2 - x1), value) },
  'line/zero': ({ lines, value }) => same(curveOf(lines[0]!)(value), 0),
  'line/through': ({ lines, value }) => { const [x, y] = lines[0]!.match(/\((−?\d+); (−?\d+)\)/)!.slice(1).map(num) as [number, number]; return same(read(lines[0]!.match(/= (.*?) идёт/)![1]!, { x, b: value }), y) },
  'line/meet': ({ lines, value }) => same(curveOf(lines[0]!)(value), curveOf(lines[1]!)(value)),

  ...Object.fromEntries(['lowest-x', 'expanded-x'].map((form) => [`vertex/${form}`, ({ lines, value }: Shown) => { const t = top(curveOf(lines[0]!)); return t.a > 0 && same(t.x, value) }])),
  ...Object.fromEntries(['lowest-y', 'expanded-y'].map((form) => [`vertex/${form}`, ({ lines, value }: Shown) => { const t = top(curveOf(lines[0]!)); return t.a > 0 && same(t.y, value) }])),
  'vertex/middle': ({ lines, value }) => { const [r, s] = lines[1]!.match(/−?\d+/g)!.map(num) as [number, number]; return same(value - r, s - value) },
  'vertex/throw': ({ lines, value }) => { const t = top(curveOf(lines[1]!)); return t.a < 0 && t.x > 0 && same(t.y, value) },

  'sequence/next-plus': ({ lines, value }) => { const all = [...terms(lines[0]!), value]; return all.length === 5 && all.every((v, i) => !i || same(v - all[i - 1]!, all[1]! - all[0]!)) },
  ...Object.fromEntries(['next-times', 'shrinking'].map((form) => [`sequence/${form}`, ({ lines, value }: Shown) => { const all = [...terms(lines[0]!), value]; return all.length === 4 && all.every((v, i) => !i || same(v / all[i - 1]!, all[1]! / all[0]!)) }])),
  'sequence/far-plus': ({ lines, value }) => { const [a, b, c] = terms(lines[0]!) as [number, number, number]; let v = a; for (let i = 1; i < num(lines[1]!.match(/\d+/)![0]); i++) v += b - a; return b - a === c - b && v === value },
  'sequence/far-times': ({ lines, value }) => { const [a, b, c] = terms(lines[0]!) as [number, number, number]; let v = a; for (let i = 1; i < num(lines[1]!.match(/\d+/)![0]); i++) v *= b / a; return b * b === a * c && v === value },
  'sequence/which': ({ lines, value }) => { const [a, b] = terms(lines[0]!) as [number, number]; const aim = num(lines[1]!.match(/\d+/)![0]); let [v, i] = [a, 1]; while (v < aim) { v += b - a; i++ } return v === aim && i === value },
  'sequence/sum': ({ lines, value }) => { const [n, d] = lines[0]!.match(/\d+/g)!.map(num) as [number, number]; const [a, b, last] = lines[1]!.match(/\d+/g)!.map(num) as [number, number, number]; const all = range(0, n - 1).map((i) => a + i * d); return b === a + d && all.at(-1) === last && value === all.reduce((x, y) => x + y) },
  'sequence/endless': ({ lines, value }) => { const [a, b, c] = lines[1]!.split(' = ')[0]!.split(' + ').slice(0, 3).map((t) => read(t)) as [number, number, number]; let s = 0; for (let i = 0, v = a; i < 200; i++, v *= b / a) s += v; return same(b * b, a * c) && same(s, value) },

  'angles/beside': ({ labels, value }) => labels.D === '?' && num(labels.A) + value === 180,
  'angles/third': ({ labels, value }) => labels.C === '?' && num(labels.A) + num(labels.B) + value === 180,
  'angles/equal-base': ({ labels, value, size }) => labels.A === '?' && size.same === 1 && num(labels.C) + 2 * value === 180,
  'angles/equal-top': ({ labels, value, size }) => labels.C === '?' && size.same === 1 && 2 * num(labels.A) + value === 180,
  'angles/parallel': ({ labels, value }) => labels.D === '?' && num(labels.A) + value === 180,
  'angles/outside': ({ labels, value, size }) => labels.D === '?' && size.A === num(labels.A) && 180 - size.B! === value && size.A! + size.B! + num(labels.C) === 180,
  'angles/many-sides': ({ n: [n], value }) => value === n! * 180 - 360,
  'angles/regular': ({ n: [n], value }) => same(value * n!, n! * 180 - 360),

  'circle/around': ({ labels, value }) => value === 2 * num(labels.r),
  'circle/inside': ({ labels, value }) => value === num(labels.r) ** 2,
  'circle/around-across': ({ labels, value }) => value === num(labels.d),
  'circle/inside-across': ({ labels, value }) => value === (num(labels.d) / 2) ** 2,
  'circle/back': ({ n: [area], value }) => value > 0 && value ** 2 === area,
  'circle/number': ({ labels, value }) => same(value, 3.14 * num(labels.d)),
  'circle/slice': ({ labels, value, size }) => size.g === num(labels.g) && same(value, num(labels.r) ** 2 * num(labels.g) / 360),
  'circle/ring': ({ labels, value, size }) => same(size.share!, num(labels.r) / num(labels.R)) && value === num(labels.R) ** 2 - num(labels.r) ** 2,

  ...Object.fromEntries(['side', 'side-part'].map((form) => [`similar/${form}`, ({ labels, value, size }: Shown) => labels.H === '?' && same(value / num(labels.h), num(labels.W) / num(labels.w)) && same(size.w! / size.h!, num(labels.w) / num(labels.h))])),
  'similar/area': ({ n: [k, s], value }) => value === s! * k! ** 2,
  'similar/area-back': ({ n: [k], value }) => value > 0 && value ** 2 === k,
  'similar/volume': ({ n: [k, s], value }) => value === s! * k! ** 3,
  'similar/shadow': ({ n: [stick, shade, long], value }) => same(value / long!, stick! / shade!),
  'similar/cut': ({ labels, value, size }) => labels.s === '?' && same(value / num(labels.W), num(labels.t) / (num(labels.t) + num(labels.u))) && same(size.share!, value / num(labels.W)),

  'trig/sin': ({ labels, value }) => labels.a === 'α' && same(value, num(labels.h) / num(labels.d)),
  'trig/cos': ({ labels, value }) => labels.a === 'α' && same(value, num(labels.w) / num(labels.d)),
  'trig/tan': ({ labels, value }) => labels.a === 'α' && same(value, num(labels.h) / num(labels.w)),
  'trig/opposite': ({ labels, value, lines, size }) => labels.h === '?' && same(value / num(labels.d), read(lines[0]!.split(' = ')[1]!)) && same(value / num(labels.d), size.h! / Math.hypot(size.w!, size.h!)),
  'trig/longest': ({ labels, value, lines, size }) => labels.d === '?' && same(num(labels.h) / value, read(lines[0]!.split(' = ')[1]!)) && same(num(labels.h) / value, size.h! / Math.hypot(size.w!, size.h!)),
  'trig/thirty': ({ labels, value }) => labels.h === '?' && labels.a === '30°' && same(value, num(labels.d) * Math.sin(Math.PI / 6)),
  'trig/swap': ({ lines, value }) => { const [a, c] = lines[0]!.match(/(\d+)\/(\d+)/)!.slice(1).map(num) as [number, number]; return same(value, third(c, a) / c) },
}

export const shownAs = (prompt: string, value: number, figure?: Drawing): Shown =>
  ({ lines: prompt.split('\n'), n: (prompt.match(/−?\d+(?:,\d+)?/g) ?? []).map(num), value, labels: figure?.labels ?? {}, size: figure?.size ?? {} })
