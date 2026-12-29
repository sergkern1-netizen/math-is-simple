import type { Activity, Lesson, Topic } from '../content/types'
import { fill } from '../engine/expr'
import { findMistake } from '../engine/generate'
import { nextTask } from '../engine/next'
import { apply, goalMs, isOpen, needsLesson, replay } from '../engine/replay'
import type { Rng } from '../engine/rng'
import type { LogEvent, Progress, Task } from '../engine/types'
import { interrupt, isEmpty, newAttempt, nudge, press, retypeMatches, settle, toEvent, type Attempt, type Key } from './attempt'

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
  phase: 'lesson' | 'input' | 'right' | 'wrong'
  lesson: Lesson
  /** Знакомство открыли сами после ошибки, а не впервые. */
  again: boolean
  task: Task
  input: string
  startedAt: number
  /** Личная цель. null: сейчас время не считается, таймер спрятан. */
  goalMs: number | null
  /** Тема, где скорость не меряется никогда. */
  untimed: boolean
  /** Время последнего ответа, если оно засчитано. */
  tookMs: number | null
  /** Неверный ответ на этот пример, как он был набран. Остаётся, пока пример на экране. */
  given: string | null
  /** Число верное, но запись нужно поправить. */
  hint: string | null
  /** При наборе верного ответа снова ошибся. */
  missed: boolean
  /** Что случилось, если ошибка узнана. */
  note: string | null
  /** Сколько сделано с начала этого подхода. Долгая задача весит больше короткой. */
  done: number
  /** Нужны ли клавиши «запятая» и «черта». */
  wide: boolean
}

/** За столько секунд решается обычный короткий пример. Долгие задачи считаются за несколько таких. */
const SHORT_TASK = 8
const LESSON_WEIGHT = 5

/** Занятие: выдаёт примеры, принимает ответы, пишет журнал. */
export function createSession({ topics, events, save, now, today, rng, activity = 'count', onChange }: SessionDeps) {
  const progress: Progress = replay(topics, events)
  let phase: SolveView['phase'] = 'input'
  let attempt: Attempt
  let goal: number | null
  let tookMs: number | null = null
  let given: string | null = null
  let hint: string | null = null
  let missed = false
  let note: string | null = null
  let done = 0
  let topic: Topic

  const start = () => {
    const task = nextTask(topics, progress, today(), rng, activity)
    topic = topics.find((t) => t.id === task.topic)!
    attempt = newAttempt(task, now())
    goal = topic.untimed || progress.untimedLeft > 0 ? null : goalMs(topics, progress, task)
    phase = needsLesson(topic, progress) ? 'lesson' : 'input'
    given = null
    hint = null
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
    view: (): SolveView => ({
      phase, lesson: topic.lesson, again: given !== null, task: attempt.task, input: attempt.input, startedAt: attempt.startedAt,
      goalMs: goal, untimed: topic.untimed ?? false, tookMs, given, hint, missed, note, done,
      // Освоенная тема приходит на повторение, даже если её предпосылка откатилась.
      wide: topics.some((t) => t.forms.some((f) => f.over) && (isOpen(t, progress) || progress.topics[t.id] !== undefined)),
    }),

    /** Знакомство окончено: начинается пример, время идёт только с этого места. */
    met() {
      if (phase !== 'lesson') return
      if (given !== null) phase = 'wrong'
      else {
        record({ type: 'lesson', at: Date.now(), day: today(), topic: topic.id })
        done += LESSON_WEIGHT
        phase = 'input'
        attempt = newAttempt(attempt.task, now())
      }
      changed()
    },

    /** После ошибки можно вернуться к картинке. */
    recall() {
      if (phase !== 'wrong') return
      phase = 'lesson'
      changed()
    },

    key(key: Key) {
      if (phase === 'right' || phase === 'lesson') return
      attempt = press(attempt, key, now())
      hint = null
      if (phase === 'wrong' && retypeMatches(attempt)) {
        // Верный ответ светится, следующий пример приходит по команде, как и после верного с первого раза.
        phase = 'right'
        tookMs = null
      }
      changed()
    },

    ok() {
      hint = nudge(attempt.task, attempt.input)
      if (hint) {
        attempt = settle(attempt, now())
        return changed()
      }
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
      const form = topic.forms.find((f) => f.id === task.form)!
      done += Math.max(1, form.extraSeconds / SHORT_TASK)
      if (event.given === event.expected) phase = 'right'
      else {
        const mistake = findMistake(form, task.vars, event.given)
        given = attempt.input
        note = mistake && fill(mistake.note, task.vars)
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
