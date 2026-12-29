import { read } from '../math'
import { num, range, same, type Shown } from './tools'

/** Все перестановки цифр. */
const orders = (digits: number[]): number[][] => (digits.length < 2 ? [digits] : digits.flatMap((d, i) => orders(digits.filter((_, j) => j !== i)).map((rest) => [d, ...rest])))
const only = (found: number[], value: number) => found.length === 1 && found[0] === value

export const checks: Record<string, (shown: Shown) => boolean> = {
  'column+/misread': ({ n: [was, read_, wrong], lines, value }) => value + (read_! - was!) * (/десятков/.test(lines[1]!) ? 10 : 100) === wrong,
  'column+/erased': ({ lines, value }) => { const [left, right] = lines[1]!.split(' = ') as [string, string]; return only(range(0, 9).filter((d) => same(read(left.replace('□', String(d))), read(right))), value) },
  'column+/swapped': ({ n: [growth, sum], value }) => only(range(10, 99).filter((n) => { const [t, u] = [Math.floor(n / 10), n % 10]; return u > 0 && t + u === sum && 10 * u + t - n === growth }), value),
  'column+/six-numbers': ({ n, value }) => new Set(n).size === 3 && orders(n).map(([a, b, c]) => 100 * a! + 10 * b! + c!).reduce((x, y) => x + y) === value,

  'long-mult+/no-shift': ({ n: [by, wrong], value }) => only(range(10, 99).filter((n) => n * Math.floor(by! / 10) + n * (by! % 10) === wrong).map((n) => n * by!), value),
  'long-mult+/neighbours': ({ lines, value }) => { const [square, other] = lines.map((l) => l.split(' = ')) as [string[], string[]]; return read(square[0]!) === read(square[1]!) && read(other[0]!) === value },
  'long-mult+/largest': ({ n, value }) => n.length === 4 && value === Math.max(...orders(n).map(([a, b, c, d]) => (10 * a! + b!) * (10 * c! + d!))),
  'long-mult+/ninety-nine': ({ n: [, end], value }) => only(range(10, 99).filter((n) => (99 * n) % 100 === end), value),

  'long-div/rest': ({ n: [all, people], value }) => { let left = all!; while (left >= people!) left -= people!; return left === value },
  'long-div/cars': ({ n: [people, seats], value }) => value * seats! >= people! && (value - 1) * seats! < people!,
  'long-div/back': ({ n: [by, whole, rest], value }) => Math.floor(value / by!) === whole && value % by! === rest,
  'long-div+/weekday': ({ n, value }) => { let day = n[3]!; for (let i = 0; i < n[4]!; i++) day = day === 7 ? 1 : day + 1; return day === value },
  'long-div+/wrong-way': ({ n: [by, wrong], value }) => only(range(1, 9999).filter((x) => x * by! === wrong).map((x) => x / by!), value),
  'long-div+/endless-digits': ({ lines, value }) => { let [rest, digit] = [1, 0]; for (let i = 0; i < num(lines[1]!.match(/\d+/)![0]); i++) { digit = Math.floor(rest * 10 / 7); rest = rest * 10 % 7 } return digit === value },
  'long-div+/rest-of-product': ({ n: [by, one, two], value }) => [[2, 3], [5, 1], [0, 7]].every(([i, j]) => (by! * i! + one!) * (by! * j! + two!) % by! === value) && one! < by! && two! < by!,
}
