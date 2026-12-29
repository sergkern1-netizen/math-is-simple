import { describe, expect, it, vi } from 'vitest'
import { topics } from '../content'
import { createRng } from '../engine/rng'
import type { LogEvent } from '../engine/types'
import { createSaver } from '../storage/saver'
import { createMeasure, needsMeasure } from '../ui/measure'
import { createSession } from '../ui/session'

/** Все знакомства уже пройдены, сразу идут примеры. */
const met = topics.map((topic): LogEvent => ({ type: 'lesson', at: 0, day: 100, topic: topic.id }))

function setup(events: LogEvent[] = [...met], save: (e: LogEvent) => Promise<void> = async () => {}) {
  let now = 1000
  const saved: LogEvent[] = []
  const saver = createSaver(async (e) => { await save(e); saved.push(e) })
  const session = createSession({ topics, events, save: saver.save, now: () => now, today: () => 100, rng: createRng(4) })
  const type = (value: number) => { for (const c of String(value)) session.key(c === '-' ? 'minus' : c) }
  return { session, saver, saved, type, tick: (ms: number) => { now += ms } }
}

describe('решение примеров', () => {
  it('верный ответ: записан со временем, следующий пример приходит по команде', async () => {
    const { session, saved, type, tick } = setup()
    const first = session.view().task
    tick(900); type(first.expected); tick(600); session.ok()
    expect(session.view().phase).toBe('right')
    await vi.waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0]).toMatchObject({ given: first.expected, firstMs: 900, totalMs: 1500, day: 100 })
    session.next()
    expect(session.view()).toMatchObject({ phase: 'input', input: '' })
  })

  it('ошибка: разбор и шаги, дальше ведёт только верный набор, и он не идёт в журнал', async () => {
    const { session, saved, type } = setup()
    const { expected } = session.view().task
    type(expected - 10 > 0 ? expected - 10 : expected + 1); session.ok()
    expect(session.view()).toMatchObject({ phase: 'wrong', input: '' })
    expect(session.view().task.steps.length).toBeGreaterThan(0)
    session.next()
    expect(session.view().phase).toBe('wrong')
    session.key('0')
    expect(session.view().phase).toBe('wrong')
    // OK с неверным числом только стирает его.
    session.key('0'); session.ok()
    expect(session.view()).toMatchObject({ phase: 'wrong', input: '', missed: true })
    type(expected)
    expect(session.view()).toMatchObject({ phase: 'right', tookMs: null })
    expect(session.view().given).not.toBeNull()
    session.next()
    expect(session.view()).toMatchObject({ phase: 'input', given: null, note: null })
    await vi.waitFor(() => expect(saved).toHaveLength(1))
  })

  it('пустой OK и повторный OK ничего не делают', async () => {
    const { session, saved, type } = setup()
    session.ok()
    expect(session.view().phase).toBe('input')
    type(session.view().task.expected); session.ok(); session.ok()
    await vi.waitFor(() => expect(saved).toHaveLength(1))
  })

  it('свернули приложение: время ответа не считается, таймер убран', async () => {
    const { session, saved, type } = setup()
    session.hidden()
    expect(session.view().goalMs).toBeNull()
    type(session.view().task.expected); session.ok()
    await vi.waitFor(() => expect(saved[0]).toMatchObject({ interrupted: true }))
  })

  it('не удалось записать: занятие продолжается, но человек об этом узнаёт', async () => {
    const { session, saver, type } = setup([...met], async () => { throw new Error('нет места') })
    type(session.view().task.expected); session.ok()
    await vi.waitFor(() => expect(saver.failed()).toBe(true))
    session.next()
    expect(session.view().phase).toBe('input')
  })
})

describe('запись на диск', () => {
  it('неудавшаяся запись не теряется, а досылается следующей по порядку', async () => {
    let broken = true
    const { session, saver, saved, type } = setup([...met], async () => { if (broken) throw new Error('нет места') })
    type(session.view().task.expected); session.ok()
    await vi.waitFor(() => expect(saver.failed()).toBe(true))
    expect(saver.settled()).toBe(false)
    broken = false
    session.next()
    type(session.view().task.expected); session.ok()
    await vi.waitFor(() => expect(saved).toHaveLength(2))
    expect(saver.failed()).toBe(false)
    expect(saver.settled()).toBe(true)
  })

  it('из занятия вышли, а запись не удалась: она уходит при следующем открытии', async () => {
    let broken = true
    const { session, saver, saved, type } = setup([...met], async () => { if (broken) throw new Error('нет места') })
    type(session.view().task.expected); session.ok()
    await vi.waitFor(() => expect(saver.failed()).toBe(true))
    broken = false
    saver.retry()
    await vi.waitFor(() => expect(saved).toHaveLength(1))
    expect(saver.failed()).toBe(false)
  })
})

describe('замер набора', () => {
  it('нужен, пока по каждой длине нет трёх чисел', () => {
    const log = (counts: number[]): LogEvent[] => counts.flatMap((n, i) => Array.from({ length: n }, (): LogEvent => ({ type: 'baseline', at: 0, day: 1, shown: '7'.repeat(i + 1), firstMs: 1, totalMs: 1 })))
    expect(needsMeasure([])).toBe(true)
    expect(needsMeasure(log([4, 4, 2]))).toBe(true)
    expect(needsMeasure(log([4, 4, 3]))).toBe(false)
  })

  it('первое число разогрев, потом по четыре числа каждой длины', () => {
    let now = 0
    const saved: LogEvent[] = []
    const measure = createMeasure({ save: (e) => { saved.push(e) }, now: () => now, today: () => 100, rng: createRng(2) })
    while (!measure.view().done) {
      now += 400
      for (const c of measure.view().shown) measure.key(c)
      now += 300
      measure.ok()
    }
    expect(saved).toHaveLength(12)
    for (const length of [1, 2, 3]) expect(saved.filter((e) => e.type === 'baseline' && e.shown.length === length)).toHaveLength(4)
    expect(saved[0]).toMatchObject({ type: 'baseline', firstMs: 400, totalMs: 700, day: 100 })
  })

  it('опечатка не записывается, число просят ещё раз', () => {
    const saved: LogEvent[] = []
    const measure = createMeasure({ save: (e) => { saved.push(e) }, now: () => 0, today: () => 100, rng: createRng(2) })
    const { shown } = measure.view()
    measure.key(shown === '1' ? '2' : '1'); measure.ok()
    expect(measure.view()).toMatchObject({ shown, input: '', typo: true })
    expect(saved).toHaveLength(0)
  })
})
