import { DISTRACTED_MS } from '../engine/baseline'
import { pick, type Rng } from '../engine/rng'
import type { LogEvent } from '../engine/types'
import { edit, isEmpty, type Key } from './attempt'

const PER_LENGTH = 4
const ENOUGH = 3

/** Нужен ли замер: по числам какой-то длины его ещё не было или его прервали. */
export const needsMeasure = (events: readonly LogEvent[]): boolean =>
  [1, 2, 3].some((length) => events.filter((e) => e.type === 'baseline' && e.shown.length === length).length < ENOUGH)

/** Замер: человек набирает готовые числа, приложение узнаёт его обычную скорость набора. */
export function createMeasure({ save, now, today, rng, onChange }: {
  save: (event: LogEvent) => void
  now: () => number
  today: () => number
  rng: Rng
  onChange?: () => void
}) {
  const number = (length: number) => Array.from({ length }, (_, i) => pick(rng, i ? [...'0123456789'] : [...'123456789'])).join('')
  // Первое число не записывается: пальцы ещё ищут клавиатуру.
  const queue = [number(1), ...Array.from({ length: PER_LENGTH }, () => [number(1), number(2), number(3)]).flat()]
  const total = queue.length
  let warmUp = true
  let input = ''
  let typo = false
  let startedAt = now()
  let firstAt: number | null = null
  const reset = () => { input = ''; startedAt = now(); firstAt = null }

  return {
    view: () => ({ shown: queue[0] ?? '', input, typo, done: queue.length === 0, share: 1 - queue.length / total }),
    key(key: Key) {
      if (key === 'minus') return
      firstAt ??= now()
      typo = false
      input = edit(input, key)
      onChange?.()
    },
    ok() {
      const shown = queue[0]
      if (!shown || isEmpty(input)) return
      const totalMs = Math.round(now() - startedAt)
      typo = input !== shown
      // Опечатка или отвлёкся: то же число ещё раз.
      if (input === shown && totalMs <= DISTRACTED_MS) {
        if (!warmUp) save({ type: 'baseline', at: Date.now(), day: today(), shown, firstMs: Math.round((firstAt ?? now()) - startedAt), totalMs })
        warmUp = false
        queue.shift()
      }
      reset()
      onChange?.()
    },
    /** Приложение свернули: этот набор начинаем заново. */
    hidden() { reset(); onChange?.() },
  }
}

export type Measure = ReturnType<typeof createMeasure>
