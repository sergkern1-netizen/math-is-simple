import { describe, expect, it } from 'vitest'
import { baseFor } from '../engine/baseline'
import { isOpen, replay } from '../engine/replay'
import type { LogEvent } from '../engine/types'
import { baselineEvents, DAY0, many, mini, tableAnswer, wrong } from './helpers'

const table = (log: LogEvent[]) => replay(mini, [...baselineEvents, ...log]).topics.table!

describe('личная база', () => {
  it('медиана отдельно для каждой длины ответа, минус считается знаком', () => {
    const p = replay(mini, [
      ...[900, 1000, 5000].map((totalMs): LogEvent => ({ type: 'baseline', at: 0, day: DAY0, shown: '7', firstMs: 400, totalMs })),
      ...[1400, 1500, 1600].map((totalMs): LogEvent => ({ type: 'baseline', at: 0, day: DAY0, shown: '42', firstMs: 400, totalMs })),
    ])
    expect(baseFor(p.baseline, '7')).toBe(1000)
    expect(baseFor(p.baseline, '42')).toBe(1500)
    expect(baseFor(p.baseline, '−7')).toBe(1500)
    expect(baseFor(p.baseline, '365')).toBeGreaterThan(1500)
  })
})

describe('освоение: нужны все условия сразу', () => {
  it('двадцать верных быстрых ответов ровным темпом осваивают тему', () => {
    expect(table(many(19)).status).toBe('learning')
    expect(table(many(20)).status).toBe('mastered')
  })

  it('точность: две ошибки среди последних десяти не дают освоить', () => {
    expect(table([...many(19), wrong(tableAnswer(0)), wrong(tableAnswer(1)), ...many(7, {}, 2)]).status).toBe('learning')
    // Одна ошибка допустима, если факт потом вспомнился спустя восемь других примеров.
    const others = [1, 2, 3, 4, 5, 1, 2, 3].map((i) => tableAnswer(i))
    expect(table([...many(18), wrong(tableAnswer(0)), ...others, tableAnswer(0)]).status).toBe('mastered')
  })

  it('скорость: медленнее цели не осваивает', () => {
    expect(table(many(20, { totalMs: 2500 })).status).toBe('mastered')
    expect(table(many(30, { totalMs: 2600 })).status).toBe('learning')
  })

  it('темп: пока заметно ускоряется, не осваивает', () => {
    expect(table([...many(10, { totalMs: 2400 }), ...many(10, { totalMs: 1500 }, 10)]).status).toBe('learning')
  })

  it('охват: нерешённый факт не даёт освоить', () => {
    const noLast = Array.from({ length: 30 }, (_, i) => tableAnswer(i % 5))
    expect(table(noLast).status).toBe('learning')
    expect(table([...noLast, tableAnswer(5)]).status).toBe('mastered')
  })

  it('прерванный ответ не портит скорость', () => {
    const log = many(20)
    log.splice(12, 0, tableAnswer(0, { totalMs: 600000, interrupted: true }))
    expect(table(log).status).toBe('mastered')
  })

  it('ровный темп чуть выше цели: через 40 ответов и три дня цель сдвигается', () => {
    const slow = { totalMs: 3200 }
    const threeDays = [...many(15, slow), ...many(15, { ...slow, day: DAY0 + 1 }, 15), ...many(16, { ...slow, day: DAY0 + 2 }, 30)]
    expect(table(many(46, slow)).status).toBe('learning')
    expect(table(threeDays).status).toBe('mastered')
    expect(table(threeDays.map((e) => ({ ...e, totalMs: 9000 }))).status).toBe('learning')
  })
})

describe('угадывание', () => {
  const guess = (i: number) => wrong(tableAnswer(i), { firstMs: 200, totalMs: 500 })

  it('два угадывания за пять ответов прячут таймер на десять ответов', () => {
    const log = [...baselineEvents, tableAnswer(0), guess(1), tableAnswer(2), guess(3)]
    expect(replay(mini, log.slice(0, -1)).untimedLeft).toBe(0)
    expect(replay(mini, log).untimedLeft).toBe(10)
    expect(replay(mini, [...log, ...many(9)]).untimedLeft).toBe(1)
    expect(replay(mini, [...log, ...many(10)]).untimedLeft).toBe(0)
  })
})

describe('повторения', () => {
  const learned = many(20)
  const visit = (offset: number, over = {}) => many(3, { day: DAY0 + offset, ...over })

  it('сроки растут: 1, 3, 7, 16, а закрепляется на третий успешный день', () => {
    expect(table(learned)).toMatchObject({ status: 'mastered', dueDay: DAY0 + 1, lit: false })
    expect(table([...learned, ...visit(1)])).toMatchObject({ status: 'mastered', dueDay: DAY0 + 4 })
    expect(table([...learned, ...visit(1), ...visit(4)])).toMatchObject({ status: 'fixed', dueDay: DAY0 + 11, lit: true })
    expect(table([...learned, ...visit(1), ...visit(4), ...visit(11)])).toMatchObject({ status: 'fixed', dueDay: DAY0 + 27 })
  })

  it('решать раньше срока можно, но срок от этого не двигается', () => {
    expect(table([...learned, ...visit(1), ...visit(2), ...visit(3)])).toMatchObject({ status: 'mastered', dueDay: DAY0 + 4 })
  })

  it('верно, но медленно: интервал прежний, успех не засчитан', () => {
    expect(table([...learned, ...visit(1), ...visit(4, { totalMs: 4000 })])).toMatchObject({ status: 'mastered', dueDay: DAY0 + 7 })
  })

  it('ошибка возвращает к одному дню, огонёк тускнеет, но не гаснет', () => {
    const fixed = [...learned, ...visit(1), ...visit(4)]
    expect(table([...fixed, wrong(tableAnswer(0, { day: DAY0 + 11 }))])).toMatchObject({ status: 'mastered', dueDay: DAY0 + 12, lit: true, dim: true })
  })

  it('две неудачи подряд возвращают в изучение, и одним ответом обратно не выйти', () => {
    const log = [...learned, wrong(tableAnswer(0, { day: DAY0 + 1 })), wrong(tableAnswer(1, { day: DAY0 + 2 }))]
    expect(table(log).status).toBe('learning')
    expect(table([...log, tableAnswer(2, { day: DAY0 + 2 })]).status).toBe('learning')
    expect(table([...log, ...[2, 3, 4, 5, 2, 3, 4, 5, 0, 1, 2, 3, 4, 5, 2, 3, 4, 5, 0, 1].map((i) => tableAnswer(i, { day: DAY0 + 2 }))]).status).toBe('mastered')
  })

  it('подзабытое вспоминается за десять ответов, а не за двадцать, как в первый раз', () => {
    const forgotten = [...learned, wrong(tableAnswer(0, { day: DAY0 + 1 })), wrong(tableAnswer(1, { day: DAY0 + 2 }))]
    const again = [2, 3, 4, 5, 2, 3, 4, 5, 0, 1].map((i) => tableAnswer(i, { day: DAY0 + 2 }))
    expect(table([...forgotten, ...again.slice(0, 9)]).status).toBe('learning')
    expect(table([...forgotten, ...again]).status).toBe('mastered')
  })

  it('по одному примеру в день проверка всё равно завершается', () => {
    const one = (offset: number) => tableAnswer(offset, { day: DAY0 + offset })
    expect(table([...learned, one(1), one(2), one(3)])).toMatchObject({ dueDay: DAY0 + 6 })
  })

  it('часы, переведённые назад, ничего не отнимают', () => {
    const state = table([...learned, ...visit(1), ...visit(-5)])
    expect(state.status).toBe('mastered')
    expect(state.dueDay!).toBeLessThanOrEqual(DAY0 + 4)
  })
})

describe('открытие тем и счёт нового', () => {
  it('зависимая тема открывается после освоения, а не после закрепления', () => {
    expect(isOpen(mini[1]!, replay(mini, [...baselineEvents, ...many(19)]))).toBe(false)
    expect(isOpen(mini[1]!, replay(mini, [...baselineEvents, ...many(20)]))).toBe(true)
  })

  it('начатая тема не закрывается обратно, когда предпосылка подзабылась, а новая ждёт', () => {
    const forgotten: LogEvent[] = [...baselineEvents, ...many(20), wrong(tableAnswer(0, { day: DAY0 + 1 })), wrong(tableAnswer(1, { day: DAY0 + 2 }))]
    const begun = tableAnswer(0, { topic: 'method', form: 'm1', vars: { a: 2, b: 3 }, expected: 5, given: 5 })
    expect(replay(mini, forgotten).topics.table).toMatchObject({ status: 'learning', once: true })
    expect(isOpen(mini[1]!, replay(mini, forgotten))).toBe(false)
    expect(isOpen(mini[1]!, replay(mini, [...forgotten, begun]))).toBe(true)
  })

  it('уже известное не тратит дневную норму нового', () => {
    expect(replay(mini, [...baselineEvents, ...many(6)]).newToday).toBe(0)
    expect(replay(mini, [...baselineEvents, ...many(6, { totalMs: 5000 })]).newToday).toBe(6)
    expect(replay(mini, [...baselineEvents, ...many(6, { totalMs: 5000 }), tableAnswer(0, { day: DAY0 + 1 })]).newToday).toBe(0)
  })

  it('ответы на удалённую тему не ломают пересчёт', () => {
    const p = replay(mini, [...baselineEvents, tableAnswer(0, { topic: 'gone' }), tableAnswer(1, { form: 'gone' }), ...many(20)])
    expect(p.topics.table!.status).toBe('mastered')
    expect(p.activeDays).toBe(1)
  })
})
