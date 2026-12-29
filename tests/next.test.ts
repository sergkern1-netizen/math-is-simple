import { describe, expect, it } from 'vitest'
import { nextTask } from '../engine/next'
import { topics } from '../content'
import { apply, isKnown, replay } from '../engine/replay'
import { createRng } from '../engine/rng'
import type { LogEvent, Task } from '../engine/types'
import { baselineEvents, DAY0, many, mini, tableAnswer, wrong } from './helpers'

const answer = (task: Task, day: number, over = {}): LogEvent => ({
  type: 'answer', at: 0, day, topic: task.topic, form: task.form, vars: task.vars, expected: task.expected,
  given: task.expected, firstMs: 900, totalMs: 1800, interrupted: false, ...over,
})

function session(log: LogEvent[], day: number, n: number, over: (t: Task, i: number) => object = () => ({}), seed = 3) {
  const progress = replay(mini, [...baselineEvents, ...log])
  const rng = createRng(seed)
  return Array.from({ length: n }, (_, i) => {
    const task = nextTask(mini, progress, day, rng)
    apply(mini, progress, answer(task, day, over(task, i)))
    return task
  })
}

describe('выбор следующего примера', () => {
  it('на пустом журнале даёт открытую тему', () => {
    for (let seed = 1; seed < 30; seed++) expect(nextTask(mini, replay(mini, []), DAY0, createRng(seed)).topic).toBe('table')
  })

  it('закрытая тема не появляется', () => {
    expect(session([], DAY0, 15).every((t) => t.topic === 'table')).toBe(true)
  })

  it('просроченное повторение идёт раньше нового', () => {
    expect(session(many(20), DAY0 + 1, 3).map((t) => t.topic)).toEqual(['table', 'table', 'table'])
    expect(session([...many(20), ...many(3, { day: DAY0 + 1 })], DAY0 + 1, 10).some((t) => t.topic === 'method')).toBe(true)
  })

  it('ошибка возвращается через три других примера', () => {
    const tasks = session(many(6), DAY0, 5, (_, i) => (i === 0 ? { given: -1 } : {}))
    expect(tasks[4]!.fact).toBe(tasks[0]!.fact)
    expect(tasks.slice(1, 4).map((t) => t.fact)).not.toContain(tasks[0]!.fact)
  })

  it('один и тот же факт не идёт подряд', () => {
    const tasks = session([], DAY0, 200)
    tasks.slice(1).forEach((t, i) => { if (t.topic === 'table') expect(t.fact).not.toBe(tasks[i]!.fact) })
  })

  it('не больше семи новых фактов в день', () => {
    const wide = mini.map((t) => (t.id === 'table' ? { ...t, forms: [{ ...t.forms[0]!, vars: { a: [2, 5], b: [4, 9] } as Record<string, [number, number]> }] } : t))
    const progress = replay(wide, baselineEvents)
    const rng = createRng(9)
    const seen = new Set<string>()
    for (let i = 0; i < 120; i++) {
      const task = nextTask(wide, progress, DAY0, rng)
      seen.add(task.fact)
      apply(wide, progress, answer(task, DAY0, { totalMs: 6000 }))
    }
    expect(seen.size).toBe(7)
    expect(nextTask(wide, progress, DAY0 + 1, rng)).toBeTruthy()
  })

  it('после ошибки, которая указывает на предпосылку, подкидывает её', () => {
    const log = [...many(20), ...many(3, { day: DAY0 + 1 })]
    const slip: LogEvent = { type: 'answer', at: 0, day: DAY0 + 1, topic: 'method', form: 'm1', vars: { a: 3, b: 7 }, expected: 10, given: 21, firstMs: 900, totalMs: 2500, interrupted: false }
    expect(session([...log, slip], DAY0 + 1, 1)[0]!.topic).toBe('table')
  })

  it('пример есть всегда, даже если всё закрыто нормой и сроками', () => {
    const slowDay = many(6, { totalMs: 6000 })
    expect(session([...slowDay, wrong(tableAnswer(0))], DAY0, 100, () => ({ totalMs: 6000 }))).toHaveLength(100)
  })
})

describe('первый день на настоящих темах', () => {
  it('кто отвечает верно, не застревает: первая тема сдаётся за вечер', () => {
    const need = Array.from({ length: 60 }, (_, i) => {
      const progress = replay(topics, baselineEvents)
      const rng = createRng(i + 1)
      for (let n = 1; n <= 200; n++) {
        const task = nextTask(topics, progress, DAY0, rng)
        const topic = topics.find((t) => t.id === task.topic)!
        const totalMs = 1000 + topic.forms.find((f) => f.id === task.form)!.extraSeconds * 500
        apply(topics, progress, answer(task, DAY0, { totalMs }))
        if (topics.some((t) => isKnown(progress.topics[t.id]))) return n
      }
      return Infinity
    })
    expect(Math.max(...need)).toBeLessThanOrEqual(60)
  })
})
