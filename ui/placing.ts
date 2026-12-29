import type { Topic } from '../content/types'
import { baseFor } from '../engine/baseline'
import { PROBE_PACE, placementResult, placementState, probeTask } from '../engine/placement'
import { apply, replay } from '../engine/replay'
import type { LogEvent, ProbeEvent } from '../engine/types'
import { interrupt, newAttempt, nudge, press, settle, toEvent, type Attempt, type Key } from './attempt'
import type { SessionDeps } from './session'

const READ_MS = 400

/** Стартовый тест: показывает задачи, но не говорит, верно ли. Оценок в нём нет. */
export function createPlacing({ topics, events, save, now, today, rng, onChange }: SessionDeps) {
  const progress = replay(topics, events)
  let state = placementState(topics, progress, events, today())
  let attempt: Attempt | null = null
  let hint: string | null = null

  const record = (added: LogEvent[]) => {
    for (const event of added) apply(topics, progress, event)
    events.push(...added)
    save(added)
  }
  const start = () => {
    attempt = state.next && newAttempt(probeTask(state.next, state.probes, rng), now())
    hint = null
  }
  start()

  const answer = (topic: Topic, given: number | null, quick: boolean) => {
    const { task } = attempt!
    const probe: ProbeEvent = { type: 'probe', at: Date.now(), day: today(), topic: topic.id, form: task.form, vars: task.vars, expected: task.expected, given, quick }
    record([probe])
    state = placementState(topics, progress, events, today())
    if (!state.next) record(placementResult(topics, progress, events, Date.now(), today()))
    start()
    onChange?.()
  }

  return {
    view: () => ({ task: attempt?.task ?? null, input: attempt?.input ?? '', hint, share: state.share, done: attempt === null }),
    key(key: Key) {
      if (!attempt) return
      attempt = press(attempt, key, now())
      hint = null
      onChange?.()
    },
    ok() {
      if (!attempt || !state.next) return
      hint = nudge(attempt.task, attempt.input)
      if (hint) {
        attempt = settle(attempt, now())
        return onChange?.()
      }
      const event = toEvent(attempt, now(), today())
      if (!event) return
      const form = state.next.forms.find((f) => f.id === event.form)!
      const thinking = event.totalMs - baseFor(progress.baseline, attempt.task.answer)
      // Время не считается, только если приложение сворачивали. Долгое раздумье остаётся долгим.
      answer(state.next, event.given, state.next.untimed || attempt.interrupted || thinking <= form.extraSeconds * 1000 * PROBE_PACE)
    },
    /** «Не знаю»: честный ответ, он ведёт к теме, с которой стоит начать. */
    pass() {
      // Второе касание подряд ответило бы на задачу, которую ещё не прочитали.
      if (state.next && now() - attempt!.startedAt >= READ_MS) answer(state.next, null, true)
    },
    hidden() { if (attempt) attempt = interrupt(attempt) },
  }
}

export type Placing = ReturnType<typeof createPlacing>
