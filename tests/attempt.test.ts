import { describe, expect, it } from 'vitest'
import { interrupt, newAttempt, press, retypeMatches, settle, toEvent } from '../ui/attempt'
import type { Task } from '../engine/types'

const task: Task = { topic: 't', form: 'f', fact: 'f', activity: 'count', vars: { a: 7, b: 8 }, prompt: '7 × 8', expected: 56, answer: '56', steps: [] }
const type = (keys: string, at = 1000, attempt = newAttempt(task, 0)) => [...keys].reduce((a, k, i) => press(a, k === '<' ? 'del' : k === '-' ? 'minus' : k, at + i * 200), attempt)

describe('набор ответа', () => {
  it('цифры, стирание и минус, который включается и выключается', () => {
    expect(type('56').input).toBe('56')
    expect(type('57<6').input).toBe('56')
    expect(type('5-').input).toBe('-5')
    expect(type('5--').input).toBe('5')
    expect(type('-').input).toBe('-')
  })

  it('не больше четырёх цифр и без нулей впереди', () => {
    expect(type('123456').input).toBe('1234')
    expect(type('-12345').input).toBe('-1234')
    expect(type('05').input).toBe('5')
    expect(type('0').input).toBe('0')
  })

  it('пустой ответ не отправляется', () => {
    expect(toEvent(type(''), 3000, 5)).toBeNull()
    expect(toEvent(type('-'), 3000, 5)).toBeNull()
  })
})

describe('время', () => {
  it('до первого нажатия отдельно от полного', () => {
    expect(toEvent(type('56'), 1700, 5)).toMatchObject({ type: 'answer', topic: 't', form: 'f', vars: { a: 7, b: 8 }, expected: 56, given: 56, day: 5, firstMs: 1000, totalMs: 1700, interrupted: false })
  })

  it('свернули приложение или ушли больше чем на минуту: время не считается', () => {
    expect(toEvent(interrupt(type('56')), 1700, 5)!.interrupted).toBe(true)
    expect(toEvent(type('56'), 61_000, 5)!.interrupted).toBe(true)
  })

  it('верное число в другой записи останавливает время: поправить её можно не спеша', () => {
    const settled = settle(type('56'), 1500)
    expect(settled.input).toBe('')
    expect(toEvent(type('56', 9000, settle(settled, 8000)), 12_000, 5)).toMatchObject({ firstMs: 1000, totalMs: 1500, interrupted: false })
  })

  it('стирание не сбрасывает первое нажатие', () => {
    expect(toEvent(type('9<56'), 3000, 5)!.firstMs).toBe(1000)
  })
})

it('после ошибки дальше ведёт только набранный верный ответ', () => {
  expect(retypeMatches(type('5'))).toBe(false)
  expect(retypeMatches(type('56'))).toBe(true)
})
