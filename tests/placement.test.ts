import { describe, expect, it } from 'vitest'
import { topics } from '../content'
import { needsPlacement, openActivities, placementBegun, placementResult, placementState } from '../engine/placement'
import { nextTask } from '../engine/next'
import { isKnown, isOpen, needsLesson, replay } from '../engine/replay'
import { createRng, type Rng } from '../engine/rng'
import type { LogEvent } from '../engine/types'
import { makeBackup, readBackup } from '../storage/backup'
import { createPlacing } from '../ui/placing'
import { baselineEvents, DAY0 } from './helpers'

/** Углублённые задачи тест не спрашивает и не засчитывает: они открываются вслед за темой. */
const plain = topics.filter((t) => !t.deep)
const before = (id: string): string[] => topics.find((t) => t.id === id)!.requires.flatMap((r) => [r, ...before(r)])
const closure = (...ids: string[]) => new Set(ids.flatMap((id) => [id, ...before(id)]))

interface Person { knows: Set<string>; slip?: number; seconds?: number; honest?: boolean; /** Какая по счёту задача сбила с толку. */ slipAt?: number }

function start(events: LogEvent[], rng: Rng, person: Person) {
  let now = 0
  let asked = 0
  const placing = createPlacing({ topics, events, save: () => {}, now: () => now, today: () => DAY0, rng })
  const type = (text: string) => { for (const c of text) placing.key(c === '−' ? 'minus' : c) }
  /** Отвечает на одну задачу. */
  const step = () => {
    const { task } = placing.view()
    const knows = person.knows.has(task!.topic) && rng() >= (person.slip ?? 0) && asked++ !== person.slipAt
    now += (person.seconds ?? 3) * 1000
    if (!knows && person.honest !== false) return placing.pass()
    type(knows ? task!.answer : String(Math.abs(Math.round(task!.expected)) % 900 + 7))
    placing.ok()
  }
  return { placing, step }
}

function run(person: Person, seed: number, events: LogEvent[] = [...baselineEvents]) {
  const { placing, step } = start(events, createRng(seed), person)
  while (!placing.view().done) step()
  const progress = replay(topics, events)
  return { events, progress, asked: events.filter((e) => e.type === 'probe').length, found: topics.filter((t) => isKnown(progress.topics[t.id])).map((t) => t.id) }
}
const seeds = Array.from({ length: 12 }, (_, i) => i + 1)

describe('стартовый тест', () => {
  it.each([
    ['ничего не помнит', []],
    ['помнит только счёт', ['order', 'negatives']],
    ['помнит дроби и проценты, а буквы забыл', ['percent', 'frac-mul', 'frac-add', 'negatives', 'order']],
    ['решает уравнения', ['linear', 'proportion', 'percent', 'roots', 'power-rules', 'area']],
    ['помнит всё', plain.map((t) => t.id)],
  ])('%s: находит ровно то, что человек знает', (_, ids) => {
    const knows = closure(...ids)
    for (const seed of seeds) {
      const { found, asked } = run({ knows }, seed)
      expect(new Set(found), `зерно ${seed}`).toEqual(knows)
      expect(asked).toBeLessThanOrEqual(knows.size === plain.length ? 40 : 30)
    }
  })

  it('случайные ошибки почти не мешают, а наугад тему не подтвердить', () => {
    const knows = closure('linear', 'percent', 'roots', 'area')
    let missed = 0
    for (const seed of seeds) {
      const { found } = run({ knows, slip: 0.06, honest: false }, seed)
      expect(found.filter((id) => !knows.has(id))).toEqual([])
      missed += [...knows].filter((id) => !found.includes(id)).length
    }
    expect(missed / seeds.length).toBeLessThan(knows.size * 0.25)
  })

  it('верно, но мучительно долго: тему всё же стоит потренировать', () => {
    const { found } = run({ knows: closure('mult-hard'), seconds: 40 }, 3)
    expect(found).not.toContain('mult-hard')
  })

  it('раздумье дольше минуты остаётся долгим, а свёрнутое приложение временем не считается', () => {
    const quickness = (away: boolean) => {
      let now = 0
      const events: LogEvent[] = [...baselineEvents]
      const placing = createPlacing({ topics, events, save: () => {}, now: () => now, today: () => DAY0, rng: createRng(1) })
      if (away) placing.hidden()
      now += 90_000
      for (const c of placing.view().task!.answer) placing.key(c === '−' ? 'minus' : c)
      placing.ok()
      return events.flatMap((e) => (e.type === 'probe' ? [e.quick] : []))
    }
    expect(quickness(false)).toEqual([false])
    expect(quickness(true)).toEqual([true])
  })

  it('один сбой в начале не отрезает остальное', () => {
    const knows = closure(...plain.map((t) => t.id))
    for (const slipAt of [0, 1, 2, 3, 4, 5]) for (const seed of seeds) {
      expect(run({ knows, slipAt }, seed).found.length, `сбой на ${slipAt + 1}-й, зерно ${seed}`).toBeGreaterThanOrEqual(plain.length - 4)
    }
  })

  it('дальше тридцати задач тест идёт, только пока ответы верные', () => {
    for (const ids of [['linear'], ['percent', 'frac-add'], ['discriminant', 'pythagoras', 'system', 'line', 'similar', 'percent', 'mixed', 'average'], plain.map((t) => t.id)]) for (const seed of seeds) {
      const probes = run({ knows: closure(...ids) }, seed).events.filter((e) => e.type === 'probe')
      expect(probes.length).toBeLessThanOrEqual(40)
      if (probes.length > 30) expect(probes.slice(28, -1).filter((p, i, all) => p.given !== p.expected && all[i + 1]?.given !== all[i + 1]?.expected)).toEqual([])
    }
  })

  it('пёстрые знания: в пределах теста теряется не больше трёх тем из тридцати', () => {
    const rng = createRng(77)
    let missed = 0
    for (let i = 0; i < 80; i++) {
      const knows = closure(...plain.filter(() => rng() < 0.12).map((t) => t.id))
      const { found, asked } = run({ knows }, i + 1)
      expect(asked).toBeLessThanOrEqual(40)
      missed += [...knows].filter((id) => !found.includes(id)).length
    }
    expect(missed / 80).toBeLessThan(3)
  })

  it('второе касание подряд «Не знаю» не отвечает на непрочитанную задачу', () => {
    let now = 5000
    const events: LogEvent[] = [...baselineEvents]
    const placing = createPlacing({ topics, events, save: () => {}, now: () => now, today: () => DAY0, rng: createRng(1) })
    now += 2000
    placing.pass(); now += 150; placing.pass()
    expect(events.filter((e) => e.type === 'probe')).toHaveLength(1)
    now += 2000; placing.pass()
    expect(events.filter((e) => e.type === 'probe')).toHaveLength(2)
  })

  it('кто пропустил остаток теста, не теряет найденного', () => {
    const events: LogEvent[] = [...baselineEvents]
    const { step } = start(events, createRng(1), { knows: closure('linear') })
    for (let i = 0; i < 8; i++) step()
    const added = placementResult(topics, replay(topics, events), events, 0, DAY0)
    expect(added.filter((e) => e.type === 'milestone').length).toBeGreaterThan(2)
    expect(needsPlacement([...events, ...added])).toBe(false)
  })

  it('брошенный тест через полгода начинается заново', () => {
    const events: LogEvent[] = [...baselineEvents]
    start(events, createRng(1), { knows: new Set() }).step()
    expect(placementBegun(events, DAY0 + 1)).toBe(true)
    expect(placementBegun(events, DAY0 + 180)).toBe(false)
    expect(placementState(topics, replay(topics, events), events, DAY0 + 180).probes).toEqual([])
  })

  it('прерванный тест продолжается, а законченный больше не предлагается', () => {
    const events: LogEvent[] = [...baselineEvents]
    expect(needsPlacement(events)).toBe(true)
    const person = { knows: closure('percent') }
    const first = start(events, createRng(1), person)
    first.step(); first.step(); first.step()
    expect(placementBegun(events, DAY0)).toBe(true)
    const { asked } = run(person, 2, events)
    expect(asked).toBeLessThanOrEqual(30)
    expect(needsPlacement(events)).toBe(false)
    expect(placementBegun(events, DAY0)).toBe(false)
  })

  it('повторный тест не спрашивает уже освоенное и не отнимает его', () => {
    const { events, found } = run({ knows: closure('percent') }, 1)
    const again = run({ knows: new Set() }, 2, events)
    expect(again.found).toEqual(found)
    const old = new Set(found)
    const later = events.slice(events.findIndex((e) => e.type === 'placement') + 1)
    expect(later.flatMap((e) => (e.type === 'probe' ? [e.topic] : [])).filter((id) => old.has(id))).toEqual([])
  })

  it('после теста: знакомое без объяснений, проверка на деле растянута, новое начинается со знакомства', () => {
    const { progress, found } = run({ knows: closure('linear') }, 1)
    const due = found.map((id) => progress.topics[id]!.dueDay!)
    expect(Math.min(...due)).toBeGreaterThan(DAY0)
    expect(Math.max(...due)).toBeLessThanOrEqual(DAY0 + 14)
    for (const day of due) expect(due.filter((d) => d === day).length).toBeLessThanOrEqual(2)
    for (const topic of plain) expect(needsLesson(topic, progress)).toBe(!found.includes(topic.id))
    // Подтверждённые темы не притворяются новыми.
    const rng = createRng(4)
    const fresh = Array.from({ length: 200 }, () => nextTask(topics, progress, DAY0, rng).topic)
    expect(fresh.some((id) => !found.includes(id))).toBe(true)
    expect(fresh.filter((id) => found.includes(id)).length).toBeLessThan(90)
  })

  it('запас по копии: записи теста сохраняются и читаются', () => {
    const { events } = run({ knows: closure('percent') }, 1)
    expect(readBackup(makeBackup(events, 5)).events).toEqual(events)
  })

  it('фигуры появляются вместе со своей первой открытой темой', () => {
    const at = (...ids: string[]) => {
      const { progress } = run({ knows: closure(...ids) }, 1)
      return openActivities(topics, (t) => isOpen(t, progress))
    }
    expect(at('mult-easy')).toEqual(['count'])
    expect(at('division')).toEqual(['count', 'figures'])
  })

  it('полоска движется только вперёд', () => {
    const events: LogEvent[] = [...baselineEvents]
    const { placing, step } = start(events, createRng(9), { knows: closure('proportion', 'roots') })
    let share = 0
    while (!placing.view().done) {
      expect(placing.view().share).toBeGreaterThanOrEqual(share)
      share = placing.view().share
      step()
    }
    expect(placementState(topics, replay(topics, baselineEvents), baselineEvents, DAY0).share).toBeLessThan(0.1)
  })
})
