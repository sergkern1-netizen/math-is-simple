import { topics } from '../content'
import type { Activity } from '../content/types'
import { baseFor } from '../engine/baseline'
import { nextTask } from '../engine/next'
import { apply, isKnown, isOpen, replay } from '../engine/replay'
import { createRng, type Rng } from '../engine/rng'
import type { LogEvent, Progress } from '../engine/types'

export interface Learner {
  /** Точность на незнакомом и на выученном. */
  accuracy: [number, number]
  /** Обдумывание относительно отведённого времени: сначала и в конце. */
  thinking: [number, number]
  /** За сколько встреч с фактом проходит основная часть пути. */
  exposures: number
  /** Доля выученного, которая остаётся после дня без факта. */
  keep: number
  perDay: (day: number) => number
  guess?: number
}

export interface Life { progress: Progress; mastered: Record<string, number>; fixed: Record<string, number>; answers: number; log: LogEvent[]; maxDue: number }

const noise = (rng: Rng) => Math.exp(0.25 * Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng()))

/** Через день ученик берётся за фигуры, если там есть чему учиться. */
export const choose = (progress: Progress, day: number): Activity =>
  day % 2 && topics.some((t) => t.activity === 'figures' && isOpen(t, progress) && (!isKnown(progress.topics[t.id]) || progress.topics[t.id]!.dueDay! <= day)) ? 'figures' : 'count'

export function live(learner: Learner, days: number, seed: number): Life {
  const rng = createRng(seed)
  const log: LogEvent[] = ['7', '4', '9', '42', '18', '63', '365', '120', '274'].map((shown) => ({ type: 'baseline', at: 0, day: 0, shown, firstMs: 500, totalMs: 600 + 350 * shown.length }))
  const progress = replay(topics, log)
  const skill = new Map<string, { level: number; day: number }>()
  const result: Life = { progress, mastered: {}, fixed: {}, answers: 0, log, maxDue: 0 }

  for (let day = 0; day < days; day++) {
    result.maxDue = Math.max(result.maxDue, Object.values(progress.topics).filter((t) => t.dueDay !== null && t.dueDay <= day).length)
    for (let i = 0; i < learner.perDay(day); i++) {
      const task = nextTask(topics, progress, day, rng, choose(progress, day))
      const key = `${task.topic}/${task.fact}`
      const s = skill.get(key) ?? { level: 0, day }
      const level = s.level * learner.keep ** (day - s.day)
      const between = ([from, to]: [number, number]) => from + (to - from) * level
      const form = topics.find((t) => t.id === task.topic)!.forms.find((f) => f.id === task.form)!
      const guessing = rng() < (learner.guess ?? 0)
      const correct = guessing ? rng() < 0.05 : rng() < between(learner.accuracy)
      const base = baseFor(progress.baseline, task.answer)
      const totalMs = guessing ? 600 : base * (0.9 + 0.2 * rng()) + form.extraSeconds * 1000 * between(learner.thinking) * noise(rng)
      const event: LogEvent = {
        type: 'answer', at: 0, day, topic: task.topic, form: task.form, vars: task.vars, expected: task.expected,
        given: correct ? task.expected : task.expected + 1, firstMs: guessing ? 200 : totalMs * 0.6, totalMs, interrupted: false,
      }
      apply(topics, progress, event)
      log.push(event)
      skill.set(key, { level: level + (1 - level) / learner.exposures, day })
      result.answers++
      const state = progress.topics[task.topic]!
      if (state.status !== 'learning') result.mastered[task.topic] ??= day
      if (state.status === 'fixed') result.fixed[task.topic] ??= day
    }
  }
  return result
}

const every = (n: number) => () => n

export const learners: Record<string, Learner> = {
  'уже умеет': { accuracy: [0.97, 0.98], thinking: [0.5, 0.4], exposures: 4, keep: 1, perDay: every(45) },
  'забыл, но быстро вспоминает': { accuracy: [0.8, 0.97], thinking: [1.8, 0.5], exposures: 5, keep: 0.99, perDay: every(45) },
  'медленный': { accuracy: [0.8, 0.96], thinking: [3, 1.35], exposures: 8, keep: 0.99, perDay: every(45) },
  'забывающий': { accuracy: [0.75, 0.96], thinking: [2.2, 0.6], exposures: 6, keep: 0.93, perDay: every(45) },
  'пропал на месяц': { accuracy: [0.8, 0.97], thinking: [1.8, 0.5], exposures: 5, keep: 0.98, perDay: (day) => (day >= 15 && day < 45 ? 0 : 45) },
  'один пример в день': { accuracy: [0.9, 0.97], thinking: [1, 0.5], exposures: 3, keep: 1, perDay: every(1) },
  'угадывает': { accuracy: [0.8, 0.97], thinking: [1.8, 0.5], exposures: 5, keep: 0.99, perDay: every(45), guess: 0.8 },
}
