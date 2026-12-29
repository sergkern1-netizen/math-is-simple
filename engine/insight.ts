import type { Topic } from '../content/types'
import { fill } from './expr'
import { factOf } from './generate'
import { median } from './median'
import type { AnswerEvent, LogEvent, Progress } from './types'

const NOW_DAYS = 3
const WEEK: [number, number] = [5, 14]
const ENOUGH = 8
const FASTER = 0.1
const SHOW_DAYS_FROM = 3
const ERROR_FRESH_DAYS = 14

/** Фраза о себе за последнее время. Сравнивает человека только с ним самим; если сказать нечего, молчит. */
export function selfLine(topics: Topic[], log: readonly LogEvent[], today: number): string | null {
  const answers = log.filter((e): e is AnswerEvent => e.type === 'answer' && !e.interrupted)
  const correct = answers.filter((e) => e.given === e.expected)

  let bestGain = FASTER
  let phrase: string | null = null
  for (const topic of topics.filter((t) => !t.untimed)) {
    // Сравниваются одинаковые виды примеров, иначе переход к трудным выглядел бы замедлением.
    for (const form of topic.forms) {
      const own = correct.filter((e) => e.topic === topic.id && e.form === form.id)
      const now = own.filter((e) => today - e.day < NOW_DAYS)
      const before = own.filter((e) => today - e.day >= WEEK[0] && today - e.day <= WEEK[1])
      if (now.length < ENOUGH || before.length < ENOUGH) continue
      const old = median(before.map((e) => e.totalMs))
      const gain = (old - median(now.map((e) => e.totalMs))) / old
      if (gain >= bestGain) { bestGain = gain; phrase = `${topic.selfPhrase} быстрее, чем неделю назад` }
    }
  }
  if (phrase) return phrase

  // Факт, где раньше была ошибка, а теперь два верных ответа подряд в разные дни.
  for (const topic of topics.filter((t) => t.kind === 'fact' && !t.quiet)) {
    const history = new Map<string, AnswerEvent[]>()
    for (const e of answers) {
      const form = e.topic === topic.id && topic.forms.find((f) => f.id === e.form)
      if (!form) continue
      const id = factOf(form, e.vars)
      history.set(id, [...(history.get(id) ?? []), e])
    }
    for (const events of history.values()) {
      const [a, b] = events.slice(-2)
      if (!a || !b || today - b.day >= NOW_DAYS || a.day === b.day) continue
      const learned = a.given === a.expected && b.given === b.expected && events.some((e) => e.given !== e.expected && today - e.day <= ERROR_FRESH_DAYS)
      if (learned) return `${fill(topic.forms.find((f) => f.id === b.form)!.prompt, b.vars)} теперь помнишь`
    }
  }
  return null
}

/** Огоньки в том порядке, в каком загорались: новые встают после прежних. dim: тема просит повторения. */
export function lamps(log: readonly LogEvent[], progress: Progress): { topic: string; dim: boolean }[] {
  const order = new Set(log.flatMap((e) => (e.type === 'milestone' && e.reached === 'lit' ? [e.topic] : [])))
  for (const [topic, state] of Object.entries(progress.topics)) if (state.lit) order.add(topic)
  return [...order].flatMap((topic) => (progress.topics[topic]?.lit ? [{ topic, dim: progress.topics[topic].dim }] : []))
}

/** Дни с занятиями. Не сгорают; первые два дня не показываются. */
export const practiceDays = (progress: Progress): number | null => (progress.activeDays >= SHOW_DAYS_FROM ? progress.activeDays : null)
