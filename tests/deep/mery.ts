import { read } from '../math'
import { range, same, type Shown } from './tools'

/** Смешанное число: целые и дробь через пробел. */
const mixed = (text: string) => { const [whole, part] = text.split(' ') as [string, string]; return Number(whole) + read(part) }
const only = (found: number[], value: number) => found.length === 1 && same(found[0]!, value)
/** Все числа с запятой в тексте. */
const all = (text: string) => (text.match(/\d+(?:,\d+)?/g) ?? []).map((t) => Number(t.replace(',', '.')))

export const checks: Record<string, (shown: Shown) => boolean> = {
  'mixed/pieces': ({ lines, value }) => same(all(lines[0]!)[0]!, value * mixed(lines[1]!.match(/\d+ \d+\/\d+/)![0])),
  'mixed+/portions': ({ lines, value }) => same(value / all(lines[0]!)[0]!, all(lines[1]!)[0]! / mixed(lines[0]!.match(/\d+ \d+\/\d+/)![0])),
  'mixed+/slow-clock': ({ lines, value }) => { const late = mixed(lines[0]!.match(/\d+ \d+\/\d+/)![0]); const goal = all(lines[1]!)[0]!; let [days, minutes] = [0, 0]; while (minutes < goal - 1e-9) { days++; minutes += late } return same(minutes, goal) && days === value },
  'mixed+/stairs': ({ lines, value }) => { const [left, right] = lines[0]!.split(' = ') as [string, string]; const [, whole, next] = right.match(/^(\d+) \+ 1 : \((\d+) \+ 1 : □\)$/)!; return same(read(left), Number(whole) + 1 / (Number(next) + 1 / value)) },
  'mixed+/chain': ({ lines, value }) => { const last = Number(lines[0]!.match(/1\/(\d+)$/)![1]); return same(range(2, last).reduce((p, n) => p * (1 + 1 / n), 1), value) },

  'dec-div/how-many': ({ lines, value }) => { const [step, whole] = all(lines[0]!) as [number, number]; let count = 0; for (let at = 0; at + step <= whole + 1e-9; at += step) count++; return count === value && same(count * step, whole) },
  'dec-div/price': ({ lines, value }) => { const [kilos, cost] = all(lines[0]!) as [number, number]; return same(value * kilos, cost) },
  'dec-div+/cut': ({ lines, value }) => { const [long, piece] = all(lines[0]!) as [number, number]; let left = Math.round(long * 100); while (left >= Math.round(piece * 100)) left -= Math.round(piece * 100); return same(left / 100, value) },
  'dec-div+/wrong-way': ({ lines, value }) => { const [by] = all(lines[0]!) as [number]; const [wrong] = all(lines[1]!) as [number]; return same(value * by * by, wrong) },
  'dec-div+/lost-comma': ({ lines, value }) => { const [growth] = all(lines[1]!) as [number]; return only(range(1, 9999).filter((x) => x % 10 && same(x - x / 10, growth)).map((x) => x / 10), value) },
  'dec-div+/jar': ({ lines, value }) => { const [times] = all(lines[0]!) as [number]; const [honey, water] = all(lines[1]!) as [number, number]; return same((water - value) * times + value, honey) && value > 0 && value < water },

  'scale/direct': ({ n: [hours, made, more], value }) => same(value / more!, made! / hours!),
  'scale/inverse': ({ n: [people, hours, others], value }) => same(people! * hours!, others! * value),
  'scale/map': ({ lines, value }) => { const scale = Number(lines[0]!.split(' : ')[1]!.replace(/\D/g, '')); return same(value * 1000 * 100, all(lines[1]!)[0]! * scale) },
  'scale/gears': ({ n: [big, small, turns], value }) => big! > small! && same(big! * turns!, small! * value),
  'scale/faster': ({ n: [speed, hours, other], value }) => same(speed! * hours!, other! * value),
  'scale/parts': ({ n: [whole, a, b], value }) => { const rest = whole! - value; return value > rest && same(value * Math.min(a!, b!), rest * Math.max(a!, b!)) },
  'scale+/hens': ({ n: [cats, days, mice, more, longer], value }) => same(mice! / cats! / days! * more! * longer!, value),
  'scale+/left': ({ n: [people, days, after, gone], value }) => same(people! * after! + (people! - gone!) * value, people! * days!),
  'scale+/field-map': ({ n: [, km, area], value }) => same(value, area! * km! * km!),
  'scale+/sooner': ({ lines, value }) => { const part = read(lines[0]!.match(/1\/\d+/)![0]); const saved = all(lines[1]!)[0]!; return same((value + saved) * 1, value * (1 + part)) },

  'units/length': ({ n: [m, cm], value }) => value === m! * 100 + cm!,
  'units/weight': ({ lines, value }) => same(value / 1000, all(lines[0]!)[0]!),
  'units/minutes': ({ n: [h, m], value }) => Math.floor(value / 60) === h && value % 60 === m,
  'units/part-hour': ({ lines, value }) => same(value / 60, all(lines[0]!)[0]!),
  'units/square': ({ n: [area], value }) => same(Math.sqrt(value) / 10, Math.sqrt(area!)),
  'units/litres': ({ lines, value }) => same(Math.cbrt(value) / 10, Math.cbrt(all(lines[0]!)[0]!)),
  'units/speed': ({ n: [km], value }) => same(value * 3600 / 1000, km!),
  'units+/tap': ({ n: [every, drops], value }) => same(value * drops! * every!, 24 * 60 * 60),
  'units+/crawl': ({ lines, value }) => same(value * 1000 / 3600, all(lines[0]!)[0]!),
  'units+/rain': ({ n: [mm, area], value }) => same(value / 1000, mm! / 1000 * area!),
  'units+/brick': ({ n: [kilos, times], value }) => same(value / 1000 * times! ** 3, kilos!),
}
