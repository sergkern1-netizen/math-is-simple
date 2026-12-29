import { median } from './median'
import type { Baseline } from './types'

/** Пока человек не прошёл замер: примерное время набора числа на телефоне. */
const DEFAULTS: Record<number, number> = { 1: 900, 2: 1300, 3: 1700 }
const PER_DIGIT = 400
const KEEP = 5
/** Дольше число не набирают: человек отвлёкся, и такой замер испортил бы цель. */
export const DISTRACTED_MS = 8000

export function addSample(baseline: Baseline, shown: string, totalMs: number): void {
  if (totalMs > DISTRACTED_MS) return
  const list = (baseline.samples[shown.length] ??= [])
  list.push(totalMs)
  if (list.length > KEEP) list.shift()
}

/** Сколько этот человек тратит просто на набор такого ответа. Минус, запятая и черта считаются знаками. */
export function baseFor(baseline: Baseline, answer: string): number {
  const { length } = answer
  const own = baseline.samples[length]
  if (own?.length) return median(own)
  const measured = Object.keys(baseline.samples).map(Number).filter((n) => baseline.samples[n]!.length)
  if (!measured.length) return DEFAULTS[length] ?? DEFAULTS[3]! + (length - 3) * PER_DIGIT
  const nearest = measured.reduce((a, b) => (Math.abs(b - length) < Math.abs(a - length) ? b : a))
  return Math.max(300, median(baseline.samples[nearest]!) + (length - nearest) * PER_DIGIT)
}
