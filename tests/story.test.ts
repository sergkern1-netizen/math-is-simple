import { describe, expect, it } from 'vitest'
import { topics } from '../content'
import sources from '../content/sources.json'
import type { Page } from '../content/types'
import { replay } from '../engine/replay'
import { createRng } from '../engine/rng'
import { nextPiece } from '../engine/story'
import type { LogEvent } from '../engine/types'
import { makeBackup, readBackup } from '../storage/backup'
import { createSession } from '../ui/session'
import { baselineEvents, DAY0, mini } from './helpers'

const met = (topic: string): LogEvent => ({ type: 'lesson', at: 0, day: DAY0, topic })
const told = (topic: string, piece: string): LogEvent => ({ type: 'told', at: 0, day: DAY0, topic, piece })
const next = (log: LogEvent[], practised: string[]) => {
  const piece = nextPiece(mini, replay(mini, log), practised)
  return piece && `${piece.topic}/${piece.id}`
}

describe('что рассказать между примерами', () => {
  it('сначала историю темы, которую только что решали, потом её факты', () => {
    const log = [met('table'), met('method')]
    expect(next(log, ['method', 'table'])).toBe('method/story')
    expect(next([...log, told('method', 'story')], ['method', 'table'])).toBe('method/one')
    expect(next([...log, told('method', 'story'), told('method', 'one'), told('method', 'two')], ['method', 'table'])).toBe('table/story')
  })

  it('о незнакомой теме молчит, а подтверждённую тестом считает знакомой', () => {
    expect(next([], ['table'])).toBeNull()
    expect(next([met('table')], [])).toBe('table/story')
    expect(next([{ type: 'milestone', at: 0, day: DAY0, topic: 'far', reached: 'mastered', dueDay: DAY0 + 3 }], [])).toBe('far/story')
  })

  it('когда рассказано всё, пауз больше нет', () => {
    expect(next([met('table'), ...['story', 'one', 'two'].map((piece) => told('table', piece))], ['table'])).toBeNull()
  })

  it('рассказанное попадает в копию прогресса', () => {
    const events = [met('table'), told('table', 'one')]
    expect(readBackup(makeBackup(events, 1)).events).toEqual(events)
  })
})

function setup(log: LogEvent[]) {
  let now = 0
  const events = [...baselineEvents, ...log]
  const session = createSession({ topics: mini, events, save: () => {}, now: () => now, today: () => DAY0, rng: createRng(3) })
  const solve = () => {
    now += 1500
    for (const c of String(session.view().task.expected)) session.key(c)
    session.ok()
    session.next()
    // Тема могла освоиться, тогда следующая начинается со своего знакомства.
    if (session.view().phase === 'lesson') session.met()
  }
  return { session, events, solve, tick: (ms: number) => { now += ms }, heard: () => events.filter((e) => e.type === 'told').map((e) => e.piece) }
}

describe('рассказ в занятии', () => {
  it('идёт сразу за знакомством, а время примера начинается после него', () => {
    const { session, tick, heard, solve, events } = setup([])
    session.met(true)
    expect(session.view()).toMatchObject({ phase: 'story', piece: { topic: 'table', id: 'story' } })
    session.key('1'); session.ok(); session.next()
    expect(session.view()).toMatchObject({ phase: 'story', input: '' })
    tick(40_000)
    session.heard(true)
    expect(session.view()).toMatchObject({ phase: 'input', given: null })
    expect(heard()).toEqual(['story'])
    solve()
    expect(events.find((e) => e.type === 'answer')).toMatchObject({ totalMs: 1500 })
  })

  it('кто ушёл сразу к примерам, услышит историю в паузе посреди подхода, один раз', () => {
    const { session, heard, solve } = setup([])
    session.met(true); session.heard(false)
    expect(heard()).toEqual([])
    const phases: string[] = []
    for (let i = 0; i < 25; i++) {
      solve()
      if (session.view().phase === 'story') { phases.push(`${i}:${session.view().piece!.id}`); session.heard(false) }
    }
    expect(phases).toHaveLength(1)
    expect(phases[0]).toMatch(/:story$/)
    expect(heard()).toEqual(['story'])
    expect(session.view().phase).toBe('input')
  })

  it('кто дочитал историю в знакомстве, второй раз в этом подходе не прерывается', () => {
    const { session, heard, solve } = setup([])
    session.met(true); session.heard(true)
    for (let i = 0; i < 25; i++) { solve(); expect(session.view().phase).toBe('input') }
    expect(heard()).toEqual(['story'])
  })
})

const BANNED = /уров(ень|н)|класс|раздел(?!и|ё|е|я)|начальн|базов|школьн|прост(о|ой|ая|ое|ые)(?![а-яё])|осталось пройти/i
const texts = (page: Page) => [page.text, page.show ?? '']

describe.each(topics.map((topic) => ({ name: topic.id, story: topic.story })))('история: $name', ({ name, story }) => {
  const origin = (sources as Record<string, { story: unknown[]; facts: Record<string, unknown[]> }>)[name]

  it('есть заголовок, несколько страниц и факты, всё короткое', () => {
    expect(story.title.length).toBeLessThanOrEqual(60)
    expect(story.pages.length).toBeGreaterThanOrEqual(3)
    expect(story.pages.length).toBeLessThanOrEqual(7)
    expect(story.facts.length).toBeGreaterThanOrEqual(2)
    for (const page of [...story.pages, ...story.facts]) expect(page.text.length, page.text).toBeLessThanOrEqual(270)
    for (const text of [story.title, ...[...story.pages, ...story.facts].flatMap(texts)]) expect(text).not.toMatch(BANNED)
  })

  it('у истории и у каждого факта записан источник', () => {
    expect(origin?.story.length).toBeGreaterThan(0)
    expect(Object.keys(origin!.facts).sort()).toEqual(story.facts.map((f) => f.id).sort())
    for (const link of [origin!.story, ...Object.values(origin!.facts)].flat()) expect(link).toMatch(/^https?:\/\/\S+$/)
    for (const list of Object.values(origin!.facts)) expect(list.length).toBeGreaterThan(0)
  })
})
