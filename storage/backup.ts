import type { LogEvent } from '../engine/types'

const APP = 'math-is-simple'
/** 2: появились дроби, знакомства и стартовый тест. 3: истории. Прежние копии читаются как раньше. */
const VERSION = 3
const REMIND_AFTER = 14 * 86_400_000

export const makeBackup = (events: readonly LogEvent[], savedAt: number): string =>
  JSON.stringify({ app: APP, version: VERSION, savedAt, events })

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

function isEvent(value: unknown): value is LogEvent {
  if (typeof value !== 'object' || value === null) return false
  const e = value as Record<string, unknown>
  if (![e.at, e.day].every(isNumber)) return false
  const hasTask = () => typeof e.topic === 'string' && typeof e.form === 'string' && isNumber(e.expected)
    && typeof e.vars === 'object' && e.vars !== null && Object.values(e.vars).every(isNumber)
  if (e.type === 'placement') return true
  if (e.type === 'lesson') return typeof e.topic === 'string'
  if (e.type === 'told') return typeof e.topic === 'string' && typeof e.piece === 'string'
  if (e.type === 'milestone') return typeof e.topic === 'string' && (e.reached === 'mastered' || e.reached === 'lit') && (e.dueDay === undefined || isNumber(e.dueDay))
  if (e.type === 'probe') return hasTask() && typeof e.quick === 'boolean' && (e.given === null || isNumber(e.given))
  if (![e.firstMs, e.totalMs].every(isNumber)) return false
  if (e.type === 'baseline') return typeof e.shown === 'string'
  return e.type === 'answer' && hasTask() && typeof e.interrupted === 'boolean' && isNumber(e.given)
}

/** Читает файл копии. При любой неясности отказывает, чтобы не испортить текущий прогресс. */
export function readBackup(text: string): { savedAt: number | null; events: LogEvent[] } {
  let data: { app?: unknown; version?: unknown; savedAt?: unknown; events?: unknown }
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('Файл повреждён или это не копия прогресса.')
  }
  if (data?.app !== APP || !Array.isArray(data.events)) throw new Error('Это не копия прогресса из этого приложения.')
  if (!isNumber(data.version) || data.version < 1) throw new Error('Файл повреждён или это не копия прогресса.')
  if (data.version > VERSION) throw new Error('Копия сделана в более новой версии. Открой приложение с интернетом, закрой и открой ещё раз: оно обновится.')
  if (!data.events.every(isEvent)) throw new Error('Часть записей в файле повреждена, поэтому ничего не изменено.')
  return { savedAt: isNumber(data.savedAt) ? data.savedAt : null, events: data.events }
}

/** Пора ли напомнить о копии: прошло две недели с прошлой, а если её не было, с первого занятия. */
export function backupDue(lastBackup: number | null, firstEvent: number | null, now: number): boolean {
  const since = lastBackup ?? firstEvent
  return since !== null && now - since > REMIND_AFTER
}
