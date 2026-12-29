import { gcd } from '../engine/expr'
import type { AnswerEvent, Task } from '../engine/types'

/** Одна попытка: пример, набранный ответ и время. Ничего не знает об экране, часы передаются снаружи. */
export interface Attempt {
  task: Task
  startedAt: number
  firstAt: number | null
  /** Когда набрано верное число в неподходящей записи. Поправить запись человек может не спеша. */
  settledAt: number | null
  input: string
  interrupted: boolean
}

export type Key = 'del' | 'minus' | ',' | '/' | (string & {})

const MAX_DIGITS = 4
const MAX_DECIMAL = 5
/** Дольше минуты над таким примером не думают: человек отвлёкся. */
const AWAY_MS = 60_000

export const newAttempt = (task: Task, now: number): Attempt => ({ task, startedAt: now, firstAt: null, settledAt: null, input: '', interrupted: false })

export function press(attempt: Attempt, key: Key, now: number): Attempt {
  return { ...attempt, input: edit(attempt.input, key), firstAt: attempt.firstAt ?? now }
}

export function edit(input: string, key: Key): string {
  if (key === 'del') return input.slice(0, -1)
  if (key === 'minus') return input.startsWith('-') ? input.slice(1) : `-${input}`
  const sign = input.startsWith('-') ? '-' : ''
  const body = input.slice(sign.length)
  if (key === ',') return /[,/]/.test(body) ? input : `${sign}${body || '0'},`
  if (key === '/') return !body || /[,/]/.test(body) ? input : `${input}/`
  // Набирается верх дроби, низ дроби или само число.
  const [part, start] = [body.split('/').at(-1)!, input.slice(0, input.lastIndexOf('/') + 1) || sign]
  if (key === '0' && start.endsWith('/') && !part) return input
  if (part === '0') return start + key
  const limit = part.includes(',') ? MAX_DECIMAL : MAX_DIGITS
  return part.replace(',', '').length < limit ? input + key : input
}

/** Набранное как число. null: набрано не до конца. Дробь делится один раз, поэтому 2/6 и 1/3 равны точно. */
export function read(input: string): { value: number; written: 'whole' | 'decimal' | 'fraction'; short: boolean } | null {
  if (!/^-?\d+([,/]\d+)?$/.test(input)) return null
  if (input.includes(',')) return { value: Number(input.replace(',', '.')), written: 'decimal', short: true }
  const [top, bottom] = input.split('/').map(Number)
  if (bottom === undefined) return { value: top!, written: 'whole', short: true }
  return { value: top! / bottom, written: 'fraction', short: bottom > 1 && gcd(top!, bottom) === 1 }
}

/** Число верное, а запись нет: это не ошибка, человек просто дописывает. */
export function nudge(task: Task, input: string): string | null {
  const typed = read(input)
  if (!typed || typed.value !== task.expected) return null
  if (task.answer.includes(',') && typed.written === 'fraction') return 'Верно, теперь запиши с запятой'
  if (task.answer.includes('/') && typed.written === 'decimal') return 'Верно, теперь запиши дробью с чертой'
  return typed.short ? null : 'Верно, но дробь ещё сокращается'
}

/** Число верное, осталось поправить запись: время останавливается. */
export const settle = (attempt: Attempt, now: number): Attempt => ({ ...attempt, settledAt: attempt.settledAt ?? now, input: '' })

export const interrupt = (attempt: Attempt): Attempt => ({ ...attempt, interrupted: true })

export const isEmpty = (input: string): boolean => !/\d/.test(input)

export function toEvent(attempt: Attempt, now: number, day: number): AnswerEvent | null {
  const typed = read(attempt.input)
  if (!typed) return null
  const { task } = attempt
  const totalMs = Math.round((attempt.settledAt ?? now) - attempt.startedAt)
  return {
    type: 'answer', at: Date.now(), day, topic: task.topic, form: task.form, vars: task.vars,
    expected: task.expected, given: typed.value,
    firstMs: Math.round((attempt.firstAt ?? now) - attempt.startedAt), totalMs,
    interrupted: attempt.interrupted || totalMs > AWAY_MS,
  }
}

export const retypeMatches = ({ task, input }: Attempt): boolean => read(input)?.value === task.expected && !nudge(task, input)
