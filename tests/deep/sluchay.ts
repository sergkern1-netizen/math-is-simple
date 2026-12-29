import { range, same, type Shown } from './tools'

const sum = (all: number[]) => all.reduce((a, b) => a + b, 0)
const mean = (all: number[]) => sum(all) / all.length
const median = (all: number[]) => { const s = [...all].sort((a, b) => a - b); return (s[Math.floor((s.length - 1) / 2)]! + s[Math.floor(s.length / 2)]!) / 2 }
/** Обычное расстояние до среднего: корень из среднего квадрата. */
const spreadOf = (all: number[]) => Math.sqrt(mean(all.map((x) => (x - mean(all)) ** 2)))
/** Ряд с таким средним и таким отклонением, их много: здесь три непохожих. */
const rows = (m: number, s: number) => [[m - s, m + s], [m - 3 * s, m, m, m, m, m, m, m, m + 3 * s, m], [m + 2 * s, m - s / 2, m - s / 2, m - s / 2, m - s / 2]].map((row) => { const k = s / spreadOf(row); return row.map((x) => m + (x - m) * k) })
/** Два круга: в первом a людей, во втором b, общих c. Каждый человек это номер. */
const circles = (a: number, b: number, c: number) => [new Set(range(1, a)), new Set(range(a - c + 1, a - c + b))] as const
const either = (a: number, b: number, c: number) => { const [one, two] = circles(a, b, c); return new Set([...one, ...two]).size }
/** Все наборы из n вещей, по одной вещи за раз. */
const bundles = (n: number) => range(1, n).reduce<number[][]>((all, item) => [...all, ...all.map((one) => [...one, item])], [[]])
/** Доля подходящих среди одинаково частых. */
const share = <T>(all: T[], fits: (one: T) => boolean) => all.filter(fits).length / all.length
const pairs = <T, U>(a: T[], b: U[]) => a.flatMap((x) => b.map((y) => [x, y] as const))
const only = (all: number[], value: number) => all.length === 1 && all[0] === value

export const checks: Record<string, (shown: Shown) => boolean> = {
  'sets/either': ({ n: [a, b, c], value }) => either(a!, b!, c!) === value,
  'sets/only-one': ({ n: [a, b, c], value }) => { const [cats, dogs] = circles(a!, b!, c!); return [...cats].filter((x) => !dogs.has(x)).length === value },
  'sets/none': ({ n: [all, a, b, c], value }) => { const [fish, meat] = circles(a!, b!, c!); return range(1, all!).filter((x) => !fish.has(x) && !meat.has(x)).length === value && Math.max(...meat) <= all! },
  'sets/divides': ({ n: [one, last, p, q], value }) => range(one!, last!).filter((x) => x % p! === 0 || x % q! === 0).length === value,
  'sets/at-least': ({ n: [all, a, b], value }) => Math.min(...range(0, Math.min(a!, b!)).filter((c) => either(a!, b!, c) <= all!)) === value && value > 0,
  'sets/back': ({ n: [all, a, c], value }) => only(range(c!, 80).filter((b) => either(a!, b, c!) === all!), value),
  'sets/three': ({ n: [a, b, c, two, three], value }) => { const pair = two! - three!; const alone = [a!, b!, c!].map((x) => x - 2 * pair - three!); return alone.every((x) => x > 0) && pair > 0 && sum(alone) + 3 * pair + three! === value },
  'sets/bundles': ({ n: [books], value }) => bundles(books!).filter((one) => one.length > 0).length === value,
  'sets+/two-of-three': ({ n: [en, de, fr], value }) => only(range(0, en!).filter((both) => { const [enFr, deFr] = [en! - both, de! - both]; return deFr >= 0 && enFr + deFr === fr! }), value),
  'sets+/lamps': ({ n: [all, p, q], value }) => { const lit = range(1, all!).map(() => false); for (const step of [p!, q!]) for (let i = step; i <= all!; i += step) lit[i - 1] = !lit[i - 1]; return lit.filter(Boolean).length === value },
  'sets+/nothing-shared': ({ n: [friends, films], value }) => {
    // Каждый друг по очереди выбирает любой набор из фильмов, которые ещё никто не назвал.
    const ways = (left: number, free: number): number => (left === 0 ? 1 : range(0, 2 ** films! - 1).filter((own) => (own & free) === own).reduce((all, own) => all + ways(left - 1, free & ~own), 0))
    return ways(friends!, 2 ** films! - 1) === value
  },
  'sets+/every-crew': ({ n: [friends], value }) => sum(bundles(friends!).map((crew) => crew.length)) === value,

  'spread/median': ({ lines, value }) => { const row = lines.at(-1)!.match(/\d+/g)!.map(Number); return row.length === 4 && median(row) === value },
  'spread/range': ({ lines, n, value }) => lines[0]!.split('°').length === 5 && n.length === 4 && Math.max(...n) - Math.min(...n) === value,
  'spread/giant': ({ n: [workers, pay, boss], value }) => { const all = [...range(1, workers!).map(() => pay!), boss!]; return same(mean(all) - median(all), value) },
  'spread/distance': ({ n, value }) => { const row = n.slice(0, 4); return n.length === 5 && mean(row) === n[4] && same(mean(row.map((x) => Math.abs(x - n[4]!))), value) },
  'spread/add': ({ n, value }) => n.length === 6 && only(range(-50, 120).filter((x) => median([...n.slice(0, 5), x]) === n[5]), value),
  'spread/standard': ({ n, value }) => n.length === 5 && mean(n.slice(0, 4)) === n[4] && same(spreadOf(n.slice(0, 4)), value),
  'spread/stretch': ({ n: [s, k, plus], value }) => rows(7, s!).every((row) => same(spreadOf(row), s!) && same(spreadOf(row.map((x) => x * k! + plus!)), value)),
  'spread+/restore': ({ n: [m, middle, wide], value }) => only(range(middle! - wide!, middle!).filter((low) => low + wide! >= middle! && same(mean([low, middle!, low + wide!]), m!)).map((low) => low + wide!), value),
  'spread+/shop': ({ n: [a, x, b, y, c, z], value }) => {
    const road = (at: number) => a! * Math.abs(at - x!) + b! * Math.abs(at - y!) + c! * Math.abs(at - z!)
    const places = range(0, 40).map((i) => i / 2)
    const best = Math.min(...places.map(road))
    return x! < y! && y! < z! && only(places.filter((at) => road(at) === best), value)
  },
  'spread+/squares': ({ n: [m, s], value }) => rows(m!, s!).every((row) => same(mean(row), m!) && same(spreadOf(row), s!) && same(mean(row.map((x) => x * x)), value)),
  'spread+/far-ones': ({ n: [all, m, s, far], value }) => {
    // Столько далёких бывает: поровну с обеих сторон, прочие стоят на среднем. А ещё одному не хватит суммы квадратов.
    const row = range(1, all!).map((i) => (i > value ? m! : i % 2 ? m! - far! : m! + far!))
    return same(mean(row), m!) && same(spreadOf(row), s!) && (value + 1) * far! ** 2 > all! * s! ** 2
  },

  'chance/draw': ({ n: [red, blue], value }) => same(share([...range(1, red!).map(() => 'red'), ...range(1, blue!).map(() => 'blue')], (ball) => ball === 'red'), value),
  'chance/not': ({ n: [rain], value }) => same(rain! + value, 1) && value > 0,
  'chance/two-dice': ({ n: [aim], value }) => same(share(pairs(range(1, 6), range(1, 6)), ([i, j]) => i + j === aim), value),
  'chance/back': ({ n: [red, top, low], value }) => only(range(1, 200).filter((blue) => red! * low! === top! * (red! + blue)), value),
  'chance/both': ({ n: [p, q], value }) => same(share(pairs(range(1, 10), range(1, 10)), ([i, j]) => i <= Math.round(p! * 10) && j <= Math.round(q! * 10)), value),
  'chance/no-return': ({ n: [red, blue], value }) => { const balls = range(1, red! + blue!); return same(share(pairs(balls, balls).filter(([i, j]) => i !== j), ([i, j]) => i <= red! && j <= red!), value) },
  'chance/at-least-once': ({ n: [one, k, games], value }) => {
    const runs = range(1, games!).reduce<number[][]>((all) => all.flatMap((run) => range(1, k!).map((x) => [...run, x])), [[]])
    return one === 1 && same(share(runs, (run) => run.includes(1)), value)
  },
  'chance/lottery': ({ n: [tickets, lucky, prize, price], value }) => same(mean(range(1, tickets!).map((i) => price! - (i <= lucky! ? prize! : 0))), value),
  'chance+/coin-tile': ({ n: [w, h, coin], value }) => {
    // Центр монеты в каждой точке мелкой сетки: помещается ли она целиком.
    const spots = range(0, 2 * w! - 1).map((i) => i / 2 + 0.25)
    const fits = (x: number) => x - coin! / 2 > 0 && x + coin! / 2 < w!
    return w === h && same(share(pairs(spots, spots), ([x, y]) => fits(x) && fits(y)), value)
  },
  'chance+/doors': ({ n: [doors, opened], value }) => {
    // Выбрана дверь 1. Приз где угодно, ведущий открывает любой набор пустых из чужих, потом выбирают любую другую закрытую.
    let win = 0
    for (const prize of range(1, doors!)) {
      const hosts = bundles(doors!).filter((set) => set.length === opened && !set.includes(1) && !set.includes(prize))
      for (const open of hosts) { const rest = range(2, doors!).filter((door) => !open.includes(door)); win += share(rest, (door) => door === prize) / hosts.length / doors! }
    }
    return same(win, value)
  },
  'chance+/two-sided': ({ n: [full, half], value }) => {
    const cards = [...range(1, full!).map(() => ['red', 'red']), ...range(1, half!).map(() => ['red', 'white'])]
    const seen = cards.flatMap(([a, b]) => [{ up: a, down: b }, { up: b, down: a }]).filter((side) => side.up === 'red')
    return same(share(seen, (side) => side.down === 'red'), value)
  },
  'chance+/first-hit': ({ n: [one, k], value }) => { let [win, still] = [0, 1]; for (let turn = 0; turn < 2000; turn++) { if (turn % 2 === 0) win += still / k!; still *= 1 - one! / k! } return same(win, value) },
}
