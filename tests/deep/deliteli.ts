import { num, range, type Shown } from './tools'

const isPrime = (n: number) => n > 1 && range(2, Math.floor(Math.sqrt(n))).every((d) => n % d > 0)
const sum = (all: number[]) => all.reduce((a, b) => a + b, 0)
const only = (found: number[], value: number) => found.length === 1 && found[0] === value
/** Наименьшее число, начиная с from, для которого условие верно. */
const first = (from: number, good: (n: number) => boolean) => { let n = from; while (!good(n)) if (++n > 100_000) return NaN; return n }

export const checks: Record<string, (shown: Shown) => boolean> = {
  'primes/digit': ({ lines, value }) => only(range(0, 9).filter((d) => num(lines[1]!.split('? ')[1]!.replace('□', String(d))) % 9 === 0), value),
  'primes/least': ({ n, value }) => value === first(2, (d) => n[1]! % d === 0),
  'primes/rest-nine': ({ n: [all], value }) => all! % 9 === value,
  'primes/factor': ({ lines, value }) => { const [left, right] = lines[1]!.split(' = ') as [string, string]; return isPrime(value) && num(left) === right.split(' × ').map((t) => (t === '□' ? value : num(t))).reduce((a, b) => a * b) },
  'primes/next': ({ lines, value }) => value === first(num(lines[1]!.match(/\d+/)![0]) + 1, isPrime),
  'primes/how-many': ({ n: [from, to], value }) => range(from!, to!).filter(isPrime).length === value,
  'primes+/divisors': ({ n: [all], value }) => range(1, all!).filter((d) => all! % d === 0).length === value,
  'primes+/three-in-row': ({ n: [all], value }) => only(range(2, 40).filter((n) => (n - 1) * n * (n + 1) === all), value),
  'primes+/zeros': ({ n: [, to], value }) => { let all = 1n; for (let i = 2; i <= to!; i++) all *= BigInt(i); return String(all).match(/0*$/)![0].length === value },
  'primes+/lamps': ({ n: [count], value }) => { const on = range(0, count!).map(() => false); for (const man of range(1, count!)) for (let i = man; i <= count!; i += man) on[i] = !on[i]; return on.filter(Boolean).length === value },

  'gcd/both': ({ n: [a, b], value }) => value === Math.max(...range(1, a!).filter((d) => a! % d === 0 && b! % d === 0)),
  'gcd/least': ({ n: [a, b], value }) => value === first(1, (n) => n % a! === 0 && n % b! === 0),
  'gcd/buses': ({ n: [a, b], value }) => value === first(1, (n) => n % a! === 0 && n % b! === 0),
  'gcd/tiles': ({ n: [a, b], value }) => value === Math.max(...range(1, a!).filter((d) => a! % d === 0 && b! % d === 0)),
  'gcd/sets': ({ n: [a, b], value }) => value === Math.max(...range(1, a!).filter((d) => a! % d === 0 && b! % d === 0)),
  'gcd/euclid': ({ n: [a, b], value }) => value === Math.max(...range(1, b!).filter((d) => a! % d === 0 && b! % d === 0)),
  'gcd+/rest-each': ({ n: [more, a, b, c, r], value }) => more === r && value === first(more! + 1, (n) => [a, b, c].every((d) => n % d! === r)),
  'gcd+/other-one': ({ n: [g, l, one], value }) => {
    const common = (a: number, b: number): number => (b ? common(b, a % b) : a)
    return only(range(1, l!).filter((x) => common(x, one!) === g && x * one! / g! === l), value)
  },
  'gcd+/same-rest': ({ n: [a, b, c], value }) => value === Math.max(...range(1, a! + 200).filter((d) => a! % d === b! % d && b! % d === c! % d)),
  'gcd+/diagonal': ({ n: [w, h], value }) => {
    // Клетка задета, если линия проходит через её внутренность: углы лежат по разные стороны.
    const side = (x: number, y: number) => Math.sign(x * h! - y * w!)
    return sum(range(0, w! - 1).map((x) => range(0, h! - 1).filter((y) => side(x + 1, y) > 0 && side(x, y + 1) < 0).length)) === value
  },

  'parity/pair': ({ n: [colours], value }) => value === first(1, (n) => Math.ceil(n / colours!) >= 2),
  'parity/odd-count': ({ n: [from, to], value }) => range(from!, to!).filter((n) => n % 2).length === value,
  'parity/sure-colour': ({ n: [white, black, want], value }) => value === first(1, (n) => n - Math.min(white!, n) >= want! && n <= white! + black!),
  'parity/boxes': ({ n: [rabbits, cages], value }) => { const seats = range(1, cages!).map(() => 0); for (let i = 0; i < rabbits!; i++) seats[i % cages!]!++; return Math.max(...seats) === value },
  'parity/friends': ({ n: [people, each], value }) => value * 2 === people! * each!,
  'parity/both': ({ n: [all, english, german, none], value }) => value >= 0 && english! - value + (german! - value) + value + none! === all,
  'parity/scales': ({ n: [coins], value }) => { let [left, times] = [coins!, 0]; while (left > 1) { left = Math.ceil(left / 3); times++ } return times === value },
  'parity+/knockout': ({ n: [players], value }) => { let [left, games] = [players!, 0]; while (left > 1) { games += Math.floor(left / 2); left = Math.ceil(left / 2) } return games === value },
  'parity+/same-colour': ({ n: [colours, want], value }) => value === first(1, (n) => Math.ceil(n / colours!) >= want!),
  'parity+/snail': ({ n: [height, up, down], value }) => { let [at, day] = [0, 0]; for (;;) { day++; at += up!; if (at >= height!) return day === value; at -= down! } },
  'parity+/dominoes': ({ n: [w, h, cut], value }) => w! * h! % 2 === 0 && value === Math.min(w! * h! / 2, w! * h! / 2 - cut!),
}
