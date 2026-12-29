import type { Activity, Topic } from '../content/types'
import { findMistake } from '../engine/generate'
import { nextTask } from '../engine/next'
import { apply, goalMs, replay } from '../engine/replay'
import type { Rng } from '../engine/rng'
import type { LogEvent, Progress, Task } from '../engine/types'
import { interrupt, isEmpty, newAttempt, press, retypeMatches, toEvent, type Attempt, type Key } from './attempt'

export interface SessionDeps {
  topics: Topic[]
  /** Журнал в памяти. Занятие дописывает в него новые записи. */
  events: LogEvent[]
  save: (events: LogEvent[]) => void
  /** Плавно растущие часы в миллисекундах. */
  now: () => number
  /** Номер сегодняшнего дня. */
  today: () => number
  rng: Rng
  activity?: Activity
  onChange?: () => void
}

export interface SolveView {
  phase: 'input' | 'right' | 'wrong'
  task: Task
  input: string
  startedAt: number
  /** Личная цель. null: сейчас время не важно, таймер спрятан. */
  goalMs: number | null
  /** Время последнего ответа, если оно засчитано. */
  tookMs: number | null
  /** Неверный ответ на этот пример, если он был. Остаётся, пока пример на экране. */
  given: number | null
  /** При наборе верного ответа снова ошибся. */
  missed: boolean
  /** Что случилось, если ошибка узнана. */
  note: string | null
  /** Сколько примеров решено с начала этого подхода. */
  solved: number
}

/** Занятие: выдаёт примеры, принимает ответы, пишет журнал. */
export function createSession({ topics, events, save, now, today, rng, activity = 'count', onChange }: SessionDeps) {
  const progress: Progress = replay(topics, events)
  let phase: SolveView['phase'] = 'input'
  let attempt: Attempt
  let goal: number | null
  let tookMs: number | null = null
  let given: number | null = null
  let missed = false
  let note: string | null = null
  let solved = 0

  const start = () => {
    const task = nextTask(topics, progress, today(), rng, activity)
    attempt = newAttempt(task, now())
    goal = progress.untimedLeft > 0 ? null : goalMs(topics, progress, task)
    phase = 'input'
    given = null
    missed = false
    note = null
  }
  start()

  const changed = () => onChange?.()

  const record = (event: LogEvent) => {
    const reached = apply(topics, progress, event)
    const marks = reached.map((m): LogEvent => ({ type: 'milestone', at: event.at, day: event.day, ...m }))
    const added = [event, ...marks]
    events.push(...added)
    save(added)
  }

  return {
    view: (): SolveView => ({ phase, task: attempt.task, input: attempt.input, startedAt: attempt.startedAt, goalMs: goal, tookMs, given, missed, note, solved }),

    key(key: Key) {
      if (phase === 'right') return
      attempt = press(attempt, key, now())
      if (phase === 'wrong' && retypeMatches(attempt)) {
        // Верный ответ светится, следующий пример приходит по команде, как и после верного с первого раза.
        phase = 'right'
        tookMs = null
      }
      changed()
    },

    ok() {
      if (phase === 'wrong') {
        if (isEmpty(attempt.input)) return
        missed = true
        attempt = { ...attempt, input: '' }
        return changed()
      }
      if (phase !== 'input') return
      const event = toEvent(attempt, now(), today())
      if (!event) return
      const { task } = attempt
      tookMs = event.interrupted || goal === null ? null : event.totalMs
      record(event)
      solved++
      if (event.given === event.expected) phase = 'right'
      else {
        const form = topics.find((t) => t.id === task.topic)!.forms.find((f) => f.id === task.form)!
        given = event.given
        note = findMistake(form, task.vars, event.given)?.note ?? null
        phase = 'wrong'
        attempt = newAttempt(task, now())
      }
      changed()
    },

    /** Следующий пример. После ошибки не работает: сначала нужно набрать верный ответ. */
    next() {
      if (phase !== 'right') return
      start()
      changed()
    },

    /** Приложение свернули. */
    hidden() {
      if (phase !== 'input') return
      attempt = interrupt(attempt)
      goal = null
      changed()
    },
  }
}

export type Session = ReturnType<typeof createSession>
