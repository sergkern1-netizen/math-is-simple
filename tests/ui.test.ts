import { describe, expect, it } from 'vitest'
import { lamps } from '../engine/insight'
import { replay } from '../engine/replay'
import type { LogEvent } from '../engine/types'
import { lampSpots } from '../ui/sky'
import { dateText, daysText, glue, seconds, speak, withMinus } from '../ui/text'
import { baselineEvents, DAY0, mini } from './helpers'

const plain = (text: string) => text.replaceAll('\u00a0', ' ')

describe('огоньки у дыры', () => {
  it('новый огонёк не сдвигает прежние', () => {
    const many = lampSpots(60)
    for (const n of [1, 2, 14, 59]) expect(lampSpots(n)).toEqual(many.slice(0, n))
  })

  it('стоят в порядке, в котором загорались', () => {
    const lit = (topic: string): LogEvent => ({ type: 'milestone', at: 0, day: DAY0, topic, reached: 'lit' })
    const log = [...baselineEvents, lit('method'), lit('table')]
    expect(lamps(log, replay(mini, log)).map((l) => l.topic)).toEqual(['method', 'table'])
  })

  it('темы больше нет: огонёк не ломает экран', () => {
    const log: LogEvent[] = [{ type: 'milestone', at: 0, day: DAY0, topic: 'исчезла', reached: 'lit' }]
    expect(lamps(log, replay(mini, log))).toEqual([])
  })
})

describe('надписи', () => {
  it.each([[1, '1 день занятий'], [3, '3 дня занятий'], [12, '12 дней занятий'], [21, '21 день занятий'], [111, '111 дней занятий'], [213, '213 дней занятий']])('%d', (n, text) => {
    expect(plain(daysText(n))).toBe(text)
  })

  it('числа и даты по-русски', () => {
    expect(plain(seconds(1940))).toBe('1,9 с')
    expect(withMinus(-7)).toBe('−7')
    const now = new Date(2026, 11, 29).getTime()
    expect(plain(dateText(new Date(2026, 11, 23).getTime(), now))).toBe('23 декабря')
    expect(plain(dateText(new Date(2025, 4, 2).getTime(), now))).toBe('2 мая 2025')
  })

  it('короткие слова держатся за следующее, пример читается вслух', () => {
    expect(glue('ниже нуля на 7')).toBe('ниже нуля на\u00a07')
    expect(glue('было XVI веке')).toBe('было XVI\u00a0веке')
    expect(glue('считали ещё в XV веке')).toBe('считали ещё\u00a0в\u00a0XV\u00a0веке')
    expect(glue('Накрест: 7 − 2 = 5, дальше')).toBe('Накрест: 7\u00a0−\u00a02\u00a0=\u00a05, дальше')
    expect(glue('число 2 027 651 281 и 7 24')).toBe('число 2\u00a0027\u00a0651\u00a0281\u00a0и\u00a07 24')
    expect(glue('осталось 6/4 это 1 1/2')).toContain('1\u00a01/2')
    expect(glue('тогда 27 + 9 + 3 = 39')).toContain('3 =\u00a039')
    expect(speak('−3 × 4')).toBe('минус 3 умножить на 4')
    expect(speak('|−3| + 2 1/3')).toBe('модуль от минус 3 плюс 2 целых 1/3')
  })
})
