import { describe, expect, it, vi } from 'vitest'
import { topics } from '../content'
import { replay } from '../engine/replay'
import { learners, live } from './learners'

// Годы занятий за один прогон.
vi.setConfig({ testTimeout: 60_000 })

/** Все темы и углублённые задачи к ним. */
const all = topics.map((t) => t.id)
const seeds = [1, 2, 3, 4, 5]
const lives = (name: string, days: number) => seeds.map((seed) => live(learners[name]!, days, seed))

describe('модельные ученики', () => {
  it('кто уже умеет, но пропустил тест, проходит счёт за считаные дни, а дальше по теме в день', () => {
    for (const life of lives('уже умеет', 1.1 * all.length)) {
      expect(Object.keys(life.mastered).sort()).toEqual([...all].sort())
      expect(Math.max(...['add-sub', 'mult-easy', 'mult-hard', 'division'].map((id) => life.mastered[id]!))).toBeLessThanOrEqual(10)
      expect(Math.max(...Object.values(life.mastered))).toBeLessThanOrEqual(1.1 * all.length)
    }
  })

  it.each([['забыл, но быстро вспоминает', 2.7], ['медленный', 4.5]] as const)('%s: осваивает всё, на тему уходит дней не больше %d', (name, days) => {
    for (const life of lives(name, days * all.length)) expect(Object.keys(life.mastered).sort(), JSON.stringify(life.mastered)).toEqual([...all].sort())
  })

  it('забывающий: повторения занимают много места, но новое не останавливается', () => {
    for (const life of lives('забывающий', 120)) expect(Object.keys(life.mastered).length, JSON.stringify(life.mastered)).toBeGreaterThanOrEqual(15)
  })

  it('пропал на месяц: возвращается без лавины повторений и доходит до конца', () => {
    for (const life of lives('пропал на месяц', 3.4 * all.length)) {
      expect(Object.keys(life.mastered).sort()).toEqual([...all].sort())
      expect(life.maxDue).toBeLessThanOrEqual(all.length)
    }
  })

  it('один пример в день тоже ведёт вперёд', () => {
    for (const life of lives('один пример в день', 365)) expect(Object.keys(life.mastered).length).toBeGreaterThanOrEqual(3)
  })

  it('угадывающий не осваивает ничего', () => {
    for (const life of lives('угадывает', 60)) expect(life.mastered).toEqual({})
  })

  it('пересчёт журнала с нуля даёт то же состояние', () => {
    const life = live(learners['забывающий']!, 40, 7)
    expect(replay(topics, life.log)).toEqual(life.progress)
  })
})
