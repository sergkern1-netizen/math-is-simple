import { describe, expect, it } from 'vitest'
import { practiceDays, selfLine } from '../engine/insight'
import { replay } from '../engine/replay'
import { baselineEvents, DAY0, many, mini, tableAnswer, wrong } from './helpers'

const line = (log: ReturnType<typeof many>, today: number) => selfLine(mini, [...baselineEvents, ...log], today)

describe('строка о себе', () => {
  it('сравнивает только с собой неделю назад', () => {
    expect(line([...many(10, { totalMs: 3000 }), ...many(10, { day: DAY0 + 7, totalMs: 1800 })], DAY0 + 7)).toBe('Умножаешь быстрее, чем неделю назад')
  })

  it('не хвалит, если быстрее не стало', () => {
    expect(line([...many(10), ...many(10, { day: DAY0 + 7 })], DAY0 + 7)).toBeNull()
  })

  it('замечает пример, который раньше не давался', () => {
    const log = [wrong(tableAnswer(2)), tableAnswer(2, { day: DAY0 + 1 }), tableAnswer(2, { day: DAY0 + 2 })]
    expect(line(log, DAY0 + 2)).toBe('2 × 6 теперь помнишь')
  })

  it('в первый день молчит', () => {
    expect(line(many(5), DAY0)).toBeNull()
  })
})

describe('дни с занятиями', () => {
  it('складываются, не сгорают и показываются с третьего', () => {
    const on = (...days: number[]) => practiceDays(replay(mini, days.map((d) => tableAnswer(0, { day: DAY0 + d }))))
    expect(on(0, 1)).toBeNull()
    expect(on(0, 1, 9)).toBe(3)
  })
})
