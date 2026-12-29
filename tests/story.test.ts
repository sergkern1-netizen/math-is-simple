import { describe, expect, it } from 'vitest'
import { topics } from '../content'
import sources from '../content/sources.json'
import type { Full, Page } from '../content/types'
import { replay } from '../engine/replay'
import { createRng } from '../engine/rng'
import full from '../content/full.json'
import { heardStories, nextPiece, piecesOf } from '../engine/story'
import type { LogEvent } from '../engine/types'
import { makeBackup, readBackup } from '../storage/backup'
import { drawings } from '../ui/drawings'
import { KNOWN } from '../ui/scheme'
import { parseScene, scenes } from '../ui/scenes'
import { createSession } from '../ui/session'
import { wrongScheme } from './deep/tools'
import { baselineEvents, DAY0, mini } from './helpers'

const met = (topic: string): LogEvent => ({ type: 'lesson', at: 0, day: DAY0, topic })
const told = (topic: string, piece: string): LogEvent => ({ type: 'told', at: 0, day: DAY0, topic, piece })
const next = (log: LogEvent[], practised: string[]) => {
  const piece = nextPiece(mini, replay(mini, log), practised)
  return piece && `${piece.topic}/${piece.id}`
}

describe('что рассказать между примерами', () => {
  it('сначала историю темы, которую только что решали, потом приёмы не из учебника вперемешку с фактами', () => {
    const log = [met('table'), met('method')]
    const heard: LogEvent[] = []
    const order = Array.from({ length: 5 }, () => {
      const one = next([...log, ...heard], ['method', 'table'])!
      heard.push(told(...one.split('/') as [string, string]))
      return one
    })
    expect(order).toEqual(['method/story', 'method/other', 'method/one', 'method/two', 'table/story'])
  })

  it('у истории и приёма есть заголовок, у факта нет', () => {
    const log = [met('table')]
    const show = (...pieces: string[]) => nextPiece(mini, replay(mini, [...log, ...pieces.map((piece) => told('table', piece))]), ['table'])
    expect(show()).toMatchObject({ kind: 'story', title: 'Заголовок', pages: [{ text: 'Раз' }, { text: 'Два' }] })
    expect(show('story')).toMatchObject({ kind: 'way', title: 'Иначе', pages: [{ text: 'Так' }, { text: 'И так' }] })
    expect(show('story', 'other')).toMatchObject({ kind: 'fact', title: null, pages: [{ text: 'Факт' }] })
  })

  it('о незнакомой теме молчит, а подтверждённую тестом считает знакомой', () => {
    expect(next([], ['table'])).toBeNull()
    expect(next([met('table')], [])).toBe('table/story')
    expect(next([{ type: 'milestone', at: 0, day: DAY0, topic: 'far', reached: 'mastered', dueDay: DAY0 + 3 }], [])).toBe('far/story')
  })

  it('когда рассказано всё, пауз больше нет', () => {
    expect(next([met('table'), ...['story', 'other', 'one', 'two'].map((piece) => told('table', piece))], ['table'])).toBeNull()
  })

  it('к услышанным историям можно вернуться: последняя сверху, приёмов и фактов среди них нет', () => {
    const heard = (log: LogEvent[]) => heardStories(mini, replay(mini, log)).map((s) => s.topic)
    expect(heard([met('table')])).toEqual([])
    expect(heard([told('table', 'story'), told('table', 'one'), told('method', 'story'), told('исчезла', 'story')])).toEqual(['method', 'table'])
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

  it('кто ушёл сразу к примерам, услышит историю в паузе, а потом приём', () => {
    const { session, heard, solve } = setup([])
    session.met(true); session.heard(false)
    expect(heard()).toEqual([])
    for (let i = 0; i < 25 && heard().length < 2; i++) {
      solve()
      if (session.view().phase === 'story') session.heard(false)
    }
    expect(heard()).toEqual(['story', 'other'])
    expect(session.view().phase).toBe('input')
  })

  it('между рассказами всегда не меньше пяти примеров, а за подход их приходит два', () => {
    const { session, solve } = setup([met('table')])
    const gaps = [0]
    while (session.view().done < 20) {
      solve()
      gaps[gaps.length - 1]!++
      if (session.view().phase === 'story') { session.heard(true); gaps.push(0) }
    }
    expect(gaps).toHaveLength(3)
    for (const gap of gaps.slice(0, 2)) expect(gap).toBeGreaterThanOrEqual(5)
  })
})

const BANNED = /уров(ень|н)|класс|раздел(?!и|ё|е|я)|начальн|базов|школьн|прост(о|ой|ая|ое|ые)(?![а-яё])|осталось пройти/i
const texts = (page: Page) => [page.text, page.show ?? '']

it('каждый рисунок к приёмам есть и нужен', () => {
  const used = topics.flatMap((t) => t.story.ways.flatMap((w) => w.pages.flatMap((p) => p.drawing ?? [])))
  expect([...new Set(used)].sort()).toEqual(Object.keys(drawings).sort())
})

describe.each(topics.filter((t) => !t.deep).map((topic) => ({ name: topic.id, story: topic.story })))('история: $name', ({ name, story }) => {
  const origin = (sources as unknown as Record<string, { story: unknown[]; ways: Record<string, unknown[]>; facts: Record<string, unknown[]> }>)[name]

  it('есть заголовок, несколько страниц и факты, всё короткое', () => {
    expect(story.title.length).toBeLessThanOrEqual(60)
    expect(story.pages.length).toBeGreaterThanOrEqual(3)
    expect(story.pages.length).toBeLessThanOrEqual(7)
    expect(story.facts.length).toBeGreaterThanOrEqual(2)
    for (const page of [...story.pages, ...story.facts]) expect(page.text.length, page.text).toBeLessThanOrEqual(270)
    for (const text of [story.title, ...[...story.pages, ...story.facts].flatMap(texts)]) expect(text).not.toMatch(BANNED)
  })

  it('есть приёмы не из учебника, у каждого заголовок и одна-три короткие страницы', () => {
    expect(story.ways.length).toBeGreaterThanOrEqual(3)
    for (const { title, pages } of story.ways) {
      expect(title.length, title).toBeLessThanOrEqual(50)
      expect(pages.length, title).toBeGreaterThanOrEqual(1)
      expect(pages.length, title).toBeLessThanOrEqual(3)
      for (const page of pages) expect(page.text.length, page.text).toBeLessThanOrEqual(270)
      for (const text of [title, ...pages.flatMap(texts)]) expect(text).not.toMatch(BANNED)
    }
  })

  it('имена приёмов и фактов не повторяются: по ним журнал помнит, что рассказано', () => {
    const ids = ['story', ...story.ways.map((w) => w.id), ...story.facts.map((f) => f.id)]
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('у истории, у каждого приёма и факта записан источник', () => {
    expect(origin?.story.length).toBeGreaterThan(0)
    expect(Object.keys(origin!.facts).sort()).toEqual(story.facts.map((f) => f.id).sort())
    expect(Object.keys(origin!.ways).sort()).toEqual(story.ways.map((w) => w.id).sort())
    const lists = [origin!.story, ...Object.values(origin!.facts), ...Object.values(origin!.ways)]
    for (const list of lists) expect(list.length).toBeGreaterThan(0)
    for (const link of lists.flat()) expect(link).toMatch(/^https?:\/\/\S+$/)
  })
})

describe.each(topics.filter((t) => !t.deep).map((topic) => ({ name: topic.id })))('полная история: $name', ({ name }) => {
  const { parts, unknown, sources: from } = (full as unknown as Record<string, Full>)[name]!

  it('длиннее короткой, разбита на части с картинками, и слова в ней те же, что везде', () => {
    expect(parts.length).toBeGreaterThanOrEqual(5)
    expect(new Set(parts.map((p) => p.title)).size).toBe(parts.length)
    expect(parts.flatMap((p) => p.text).join('').length).toBeGreaterThan(3000)
    const drawn = parts.flatMap((p) => p.scene ?? []).map((scene) => parseScene(scene).name)
    expect(parts.filter((p) => p.scene || p.picture).length).toBeGreaterThanOrEqual(3)
    for (const scene of drawn) expect(Object.keys(scenes)).toContain(scene)
    for (const text of [unknown ?? '', ...parts.flatMap((p) => [p.title, p.show ?? '', ...p.text])]) expect(text).not.toMatch(BANNED)
  })

  it('видно, откуда это известно', () => {
    expect(from.length).toBeGreaterThanOrEqual(5)
    expect(new Set(from.map((s) => s.url)).size).toBe(from.length)
    for (const { title, url } of from) {
      expect(title).not.toBe('')
      expect(url).toMatch(/^https?:\/\/\S+$/)
    }
  })
})

it('чертежи в рассказах верны: длины в одном масштабе, углы те, что подписаны', () => {
  const short = topics.flatMap((t) => piecesOf(t).flatMap((piece) => piece.pages.map((page) => ({ at: `${t.id}/${piece.id}`, picture: page.picture }))))
  const long = Object.entries(full as unknown as Record<string, Full>).flatMap(([id, { parts }]) => parts.map((part) => ({ at: `${id}: ${part.title}`, picture: part.picture })))
  for (const { at, picture } of [...short, ...long]) if (picture?.kind === 'scheme') expect(wrongScheme(picture.with, picture.names ?? {}, picture.draw ?? '', KNOWN), at).toEqual([])
})

it('на каждой странице есть картинка, а каждая сцена где-то стоит', () => {
  const pages = topics.flatMap((t) => piecesOf(t).flatMap((piece) => piece.pages.map((page, i) => ({ at: `${t.id}/${piece.id}.${i}`, page }))))
  expect(pages.filter(({ page }) => !page.scene && !page.drawing && !page.picture).map(({ at }) => at)).toEqual([])
  const used = pages.flatMap(({ page }) => page.scene ?? []).map((scene) => parseScene(scene).name)
  expect([...new Set(used)].sort()).toEqual(Object.keys(scenes).sort())
})
