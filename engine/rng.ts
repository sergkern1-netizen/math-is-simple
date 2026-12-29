/** Случайные числа от зерна: одно зерно всегда даёт один и тот же ряд. */
export type Rng = () => number

export function createRng(seed: number): Rng {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const pick = <T>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)]!

export function pickWeighted<T>(rng: Rng, items: readonly T[], weight: (item: T) => number): T {
  let left = rng() * items.reduce((sum, item) => sum + weight(item), 0)
  for (const item of items) if ((left -= weight(item)) < 0) return item
  return items.at(-1)!
}
