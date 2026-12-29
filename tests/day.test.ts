import { describe, expect, it } from 'vitest'
import { dayNumber } from '../engine/day'

const at = (iso: string) => Date.parse(iso)

describe('номер дня', () => {
  it('меняется в четыре утра по местному времени', () => {
    // Киев зимой: UTC+2, getTimezoneOffset = -120.
    expect(dayNumber(at('2026-12-30T01:59:00Z'), -120) + 1).toBe(dayNumber(at('2026-12-30T02:01:00Z'), -120))
    // Без минуты полночь и минута первого — один и тот же день занятий.
    expect(dayNumber(at('2026-12-29T21:59:00Z'), -120)).toBe(dayNumber(at('2026-12-29T22:01:00Z'), -120))
  })

  it('соседние даты отличаются на единицу и при переводе часов', () => {
    // 28 марта 2027, переход на летнее время: сдвиг меняется с -120 на -180.
    expect(dayNumber(at('2027-03-29T09:00:00Z'), -180) - dayNumber(at('2027-03-27T10:00:00Z'), -120)).toBe(2)
  })
})
