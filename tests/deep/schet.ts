import { read } from '../math'
import { num, range, same, type Shown } from './tools'

const total = (numbers: number[]) => numbers.reduce((a, b) => a + b, 0)
/** Все разные ответы, которые подходят под условие. Верный один и совпадает с ответом приложения. */
const only = (found: number[], value: number) => new Set(found).size === 1 && found[0] === value
/** Обе части равенства при ответе, поставленном на пустое место. */
const balanced = (line: string, value: number) => { const [left, right] = line.replace('□', String(value)).split(' = ') as [string, string]; return same(read(left), read(right)) }

export const checks: Record<string, (shown: Shown) => boolean> = {
  'add-sub+/youngest': ({ n: [anya, borya, vera], value }) =>
    only(range(1, 40).map((gena) => (gena + borya! + anya!) - (gena + vera!)), value),
  'add-sub+/moved': ({ n: [more, moved], value }) => {
    const [left, right] = [Array(100 + more!).fill('книга'), Array(100).fill('книга')]
    right.push(...left.splice(0, moved!))
    return right.length - left.length === value
  },
  'add-sub+/ends': ({ n: [ab, bc, cd], value }) =>
    only(range(0, 60).map((b) => [ab! - b, b, bc! - b, cd! - bc! + b]).filter((all) => all.every((x) => x >= 0)).map(([a, , , d]) => a! + d!), value),
  'add-sub+/row': ({ lines, value }) => {
    const sum = num(lines[1]!.match(/\d+/)![0])
    const [first, fifth] = lines[2]!.match(/\d+/g)!.map(num) as [number, number]
    const rows = range(-60, 60).map((second) => {
      const row = [first, second]
      while (row.length < 6) row.push(sum - row.at(-1)! - row.at(-2)!)
      return row
    })
    return only(rows.filter((row) => row[4] === fifth).map((row) => row[5]!), value)
  },

  'mult-easy+/posts': ({ n: [posts, gap], value }) => {
    const places = [0]
    while (places.length < posts!) places.push(places.at(-1)! + gap!)
    return places.at(-1) === value
  },
  'mult-easy+/roads': ({ n: [first, second, straight], value }) =>
    range(1, first!).flatMap((a) => range(1, second!).map((b) => `${a}-${b}`)).concat(range(1, straight!).map((c) => `прямо ${c}`)).length === value,
  'mult-easy+/chocolate': ({ n: [w, h], value }) => {
    // Ломаем где придётся: каждый раз другой кусок и другая линия.
    const breakAll = (turn: number) => {
      const pieces: [number, number][] = [[w!, h!]]
      for (let count = 0; ; count++) {
        const at = pieces.findIndex(([a, b]) => a * b > 1)
        if (at < 0) return count
        const [a, b] = pieces.splice(at, 1)[0]!
        const along = a > 1 && (b === 1 || (count + turn) % 2 === 0)
        const cut = 1 + ((count * turn) % ((along ? a : b) - 1))
        pieces.push(...(along ? [[cut, b], [a - cut, b]] : [[a, cut], [a, b - cut]]) as [number, number][])
      }
    }
    return range(1, 6).every((turn) => breakAll(turn) === value)
  },
  'mult-easy+/pan': ({ n: [minutes, places, wanted], value }) => {
    // Перебор всех способов: у кого остались две стороны, у кого одна. За заход жарятся не больше двух разных котлет.
    let states = new Set([`${wanted},0`])
    for (let rounds = 0; ; rounds++) {
      if (states.has('0,0')) return rounds * minutes! === value
      states = new Set([...states].flatMap((state) => {
        const [raw, half] = state.split(',').map(Number) as [number, number]
        return range(0, places!).flatMap((x) => range(0, places! - x).filter((y) => x <= raw && y <= half).map((y) => `${raw - x},${half - y + x}`))
      }))
    }
  },

  'mult-hard+/wrong-factor': ({ n: [right, wrong, more], value }) => only(range(1, 200).filter((x) => x * wrong! === x * right! + more!).map((x) => x * right!), value),
  'mult-hard+/regroup': ({ lines, value }) => balanced(lines[0]!, value),
  'mult-hard+/rectangles': ({ n: [w, h], value }) => {
    const spans = (side: number) => range(0, side).flatMap((from) => range(from + 1, side).map((to) => [from, to]))
    return new Set(spans(w!).flatMap((x) => spans(h!).map((y) => [...x, ...y].join()))).size === value
  },
  'mult-hard+/paths': ({ n: [w, h, along, across, wide], value }) => {
    // Дорожки в разных местах, в том числе рядом, а травы всегда поровну.
    const grass = (first: number, step: number) => {
      const spots = (count: number) => range(0, count - 1).map((i) => first + i * step)
      const [rows, columns] = [spots(along!), spots(across!)]
      return range(0, w! - 1).flatMap((y) => range(0, h! - 1).filter((x) => !rows.includes(y) && !columns.includes(x))).length
    }
    return wide === 1 && [[0, 1], [1, 2], [2, 1]].every(([first, step]) => grass(first!, step!) === value)
  },

  'division+/cycle': ({ n: [red, blue, first], value }) => {
    let beads = ''
    while (beads.length < first!) beads += 'к'.repeat(red!) + 'с'.repeat(blue!)
    return [...beads.slice(0, first)].filter((bead) => bead === 'к').length === value
  },
  'division+/older': ({ n: [times, years], value }) => only(range(1, 99).filter((son) => son * times! - son === years!), value),
  'division+/nuts': ({ n: [few, left, many, lack], value }) =>
    only(range(1, 200).filter((kids) => range(1, 400).some((nuts) => nuts === kids * few! + left! && nuts + lack! === kids * many!)), value),
  'division+/short': ({ n: [limit, a, restA, b, restB], value }) => only(range(1, limit! - 1).filter((x) => x % a! === restA! && x % b! === restB!), value),

  'order+/undo': ({ lines, value }) => only(range(-50, 100).filter((x) => x >= 0 && balanced(lines[0]!, x)), value),
  'order+/digits': ({ n: [, written], value }) => {
    let [page, digits] = [0, 0]
    while (digits < written!) digits += String(++page).length
    return digits === written! && page === value
  },
  'order+/left-right': ({ n: [times, right, wrong], value }) =>
    only(range(0, 99).filter((a) => range(0, 99).some((b) => a + b * times! === right! && (a + b) * times! === wrong!)), value),
  'order+/two-groups': ({ lines, value }) => read(lines[0]!) === value,

  'negatives+/lift': ({ n: [, from, to], value }) => {
    const floors = range(-30, 30).filter((floor) => floor !== 0)
    return floors.indexOf(to!) - floors.indexOf(from!) === value
  },
  'negatives+/score': ({ n: [plus, minus, count, got], value }) => only(range(0, count!).filter((wrong) => plus! * (count! - wrong) + minus! * wrong === got!), value),
  'negatives+/fours': ({ lines, value }) => {
    const [first, last] = [num(lines[0]!.match(/\d+/)![0]), num(lines[1]!.match(/\d+/g)!.at(-1))]
    const signs = [1, 1, -1, -1]
    const written = (from: number, to: number) => range(from, to).map((x) => `${signs[(x - first) % 4]! > 0 ? '+' : '−'} ${x}`).join(' ')
    return `+ ${lines[0]}` === written(first, first + 7) && lines[1] === `+ … ${written(last - 3, last)}`
      && total(range(first, last).map((x, i) => x * signs[i % 4]!)) === value
  },
  'negatives+/to-zero': ({ n, value }) => {
    const [from, sum] = [n[0]!, n.at(-1)!]
    return n[1] === from + 1 && n[2] === from + 2 && only(range(from + 2, 200).filter((to) => total(range(from, to)) === sum), value)
  },
}
