import { describe, expect, it } from 'vitest'
import { evaluate, fill } from '../engine/expr'

describe('evaluate', () => {
  it.each([
    ['2 + 3 * 4', 14],
    ['(2 + 3) * 4', 20],
    ['10 - 3 - 2', 5],
    ['-a * b', -12],
    ['a - -b', 7],
    ['17 % 5 + 1', 3],
    ['min(a, b) * 10 + max(a, b)', 34],
    ['abs(a - b)', 1],
    ['a + b == 7 && a != b', 1],
    ['a > b || a >= 4', 0],
  ])('%s = %d', (text, result) => {
    expect(evaluate(text, { a: 3, b: 4 })).toBe(result)
  })

  it('не принимает неизвестное имя и мусор', () => {
    expect(() => evaluate('a + z', { a: 1 })).toThrow(/z/)
    expect(() => evaluate('a +', { a: 1 })).toThrow()
    expect(() => evaluate('a b', { a: 1, b: 2 })).toThrow()
    expect(() => evaluate('constructor', {})).toThrow()
  })
})

describe('fill', () => {
  it('подставляет значения и пишет настоящий минус', () => {
    expect(fill('{a} + {b * 2}', { a: 3, b: 4 })).toBe('3 + 8')
    expect([1, 2, 5, 11, 14, 21, 22].map((n) => fill('{n} {n ~ раз|раза|раз}', { n }))).toEqual(['1 раз', '2 раза', '5 раз', '11 раз', '14 раз', '21 раз', '22 раза'])
    expect(fill('{-a} − {b}', { a: 3, b: 4 })).toBe('−3 − 4')
  })

  it('берёт в скобки только отрицательное и только по просьбе', () => {
    expect(fill('{a} − {(-b)}', { a: 3, b: 4 })).toBe('3 − (−4)')
    expect(fill('{a} − {(b)}', { a: 3, b: 4 })).toBe('3 − 4')
    expect(fill('{(a - 5) * b}', { a: 3, b: 4 })).toBe('−8')
  })
})
