import type { AnswerEvent, Task } from '../engine/types'

/** Одна попытка: пример, набранный ответ и время. Ничего не знает об экране, часы передаются снаружи. */
export interface Attempt {
  task: Task
  startedAt: number
  firstAt: number | null
  input: string
  interrupted: boolean
}

export type Key = 'del' | 'minus' | (string & {})

const MAX_DIGITS = 4
/** Дольше минуты над таким примером не думают: человек отвлёкся. */
const AWAY_MS = 60_000

export const newAttempt = (task: Task, now: number): Attempt => ({ task, startedAt: now, firstAt: null, input: '', interrupted: false })

export function press(attempt: Attempt, key: Key, now: number): Attempt {
  return { ...attempt, input: edit(attempt.input, key), firstAt: attempt.firstAt ?? now }
}

export function edit(input: string, key: Key): string {
  if (key === 'del') return input.slice(0, -1)
  if (key === 'minus') return input.startsWith('-') ? input.slice(1) : `-${input}`
  const sign = input.startsWith('-') ? '-' : ''
  const digits = input.slice(sign.length)
  if (digits === '0') return sign + key
  return digits.length < MAX_DIGITS ? input + key : input
}

export const interrupt = (attempt: Attempt): Attempt => ({ ...attempt, interrupted: true })

export const isEmpty = (input: string): boolean => !/\d/.test(input)

export function toEvent(attempt: Attempt, now: number, day: number): AnswerEvent | null {
  if (isEmpty(attempt.input)) return null
  const { task } = attempt
  const totalMs = Math.round(now - attempt.startedAt)
  return {
    type: 'answer', at: Date.now(), day, topic: task.topic, form: task.form, vars: task.vars,
    expected: task.expected, given: Number(attempt.input),
    firstMs: Math.round((attempt.firstAt ?? now) - attempt.startedAt), totalMs,
    interrupted: attempt.interrupted || totalMs > AWAY_MS,
  }
}

export const retypeMatches = (attempt: Attempt): boolean => !isEmpty(attempt.input) && Number(attempt.input) === attempt.task.expected
