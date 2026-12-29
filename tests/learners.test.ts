import { describe, expect, it } from 'vitest'
import { topics } from '../content'
import { replay } from '../engine/replay'
import { learners, live } from './learners'

const all = topics.map((t) => t.id)
const seeds = [1, 2, 3, 4, 5]
const lives = (name: string, days: number) => seeds.map((seed) => live(learners[name]!, days, seed))

describe('модельные ученики', () => {
  it('кто уже умеет, проходит счёт за считаные дни', () => {
    for (const life of lives('уже умеет', 14)) {
      expect(Object.keys(life.mastered).sort()).toEqual([...all].sort())
      expect(Math.max(...Object.values(life.mastered))).toBeLessThanOrEqual(7)
    }
  })

  it.each(['забыл, но быстро вспоминает', 'медленный', 'забывающий'])('%s: осваивает всё за три месяца', (name) => {
    for (const life of lives(name, 90)) expect(Object.keys(life.mastered).sort(), JSON.stringify(life.mastered)).toEqual([...all].sort())
  })

  it('пропал на месяц: возвращается без лавины повторений и доходит до конца', () => {
    for (const life of lives('пропал на месяц', 120)) {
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
