import 'fake-indexeddb/auto'
import { describe, expect, it, vi } from 'vitest'
import { topics } from '../content'
import type { Form, Topic } from '../content/types'
import { baseFor } from '../engine/baseline'
import { evaluate } from '../engine/expr'
import { allVars, answerOf, findMistake } from '../engine/generate'
import { selfLine } from '../engine/insight'
import { nextTask } from '../engine/next'
import { apply, replay } from '../engine/replay'
import { edit, read } from '../ui/attempt'
import { createSession } from '../ui/session'
import { createRng } from '../engine/rng'
import type { AnswerEvent, LogEvent, Task } from '../engine/types'
import { readBackup } from '../storage/backup'
import { openLog } from '../storage/log'
import { choose } from './learners'
import { baselineEvents, DAY0, many, mini, tableAnswer, wrong } from './helpers'

/** Находки независимого проверяющего, 29 декабря 2026. Каждая закреплена здесь, чтобы не вернуться. */

// Месяцы занятий за один прогон.
vi.setConfig({ testTimeout: 60_000 })

const table = (log: LogEvent[], list: Topic[] = mini) => replay(list, [...baselineEvents, ...log]).topics.table!
const learned = many(20)
const visit = (offset: number, over: Partial<AnswerEvent> = {}) => many(3, { day: DAY0 + offset, ...over })
const fixed = [...learned, ...visit(1), ...visit(4)]

/** Ученик, поведение которого задаётся функцией: верно ли и за какую долю отведённого времени. */
function live(days: number, perDay: number, seed: number, answer: (task: Task, form: Form, step: number, day: number) => { correct: boolean; ratio: number }) {
  const rng = createRng(seed)
  const progress = replay(topics, baselineEvents)
  const seen: Record<string, number> = {}
  const mastered: Record<string, number> = {}
  let step = 0
  for (let day = DAY0; day < DAY0 + days; day++) {
    for (let i = 0; i < perDay; i++) {
      const task = nextTask(topics, progress, day, rng, choose(progress, day))
      const form = topics.find((t) => t.id === task.topic)!.forms.find((f) => f.id === task.form)!
      const { correct, ratio } = answer(task, form, step++, day)
      seen[task.topic] = (seen[task.topic] ?? 0) + 1
      const totalMs = 1000 + form.extraSeconds * 1000 * ratio
      const reached = apply(topics, progress, { type: 'answer', at: 0, day, topic: task.topic, form: task.form, vars: task.vars, expected: task.expected, given: correct ? task.expected : task.expected + 1, firstMs: 700, totalMs, interrupted: false })
      for (const m of reached) if (m.reached === 'mastered') mastered[m.topic] ??= day - DAY0
    }
  }
  return { progress, seen, mastered }
}
const seeds = [1, 2, 3, 4, 5]
const status = (l: ReturnType<typeof live>, id: string) => l.progress.topics[id]?.status ?? 'none'

describe('1. огонёк только за то, что человек правда знает', () => {
  it('не знает 7×8, помнит ответ шесть примеров: таблица не закрепляется', () => {
    for (const seed of seeds) {
      // Показанное решение держится в голове шесть примеров, а за ночь стирается.
      let shown = { step: -Infinity, day: -1 }
      const life = live(90, 40, seed, (task, _, step, day) => {
        if (task.fact !== '7×8') return { correct: true, ratio: 0.6 }
        const correct = day === shown.day && step - shown.step <= 6
        shown = { step, day }
        return { correct, ratio: 0.6 }
      })
      expect(life.progress.topics['mult-hard']!.lit, `зерно ${seed}`).toBe(false)
    }
  })

  it('не умеет один вид вычитания: тема не закрепляется', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = createRng(seed + 50)
      const life = live(30, 40, seed, (task) => ({ correct: task.form !== 'sub-two-two' || rng() < 0.1, ratio: 0.6 }))
      expect(life.progress.topics['add-sub']!.lit, `зерно ${seed}`).toBe(false)
    }
  })

  it('факт после ошибки нужно вспомнить не сразу, а спустя другие примеры', () => {
    const slip = [...many(18), wrong(tableAnswer(0))]
    // Верный ответ через три примера после показа решения ещё ничего не доказывает.
    expect(table([...slip, ...many(3, {}, 1), tableAnswer(0), ...many(5, {}, 1)]).facts['2×4']!.solid).toBe(false)
    expect(table([...slip, ...many(5, {}, 1), ...many(4, {}, 1), tableAnswer(0)]).facts['2×4']!.solid).toBe(true)
  })
})

describe('2. точный, но медленный человек идёт дальше', () => {
  it.each([2.7, 3.5])('обдумывает в %d раза дольше отведённого', (ratio) => {
    for (const seed of seeds) {
      const rng = createRng(seed + 90)
      const life = live(4 * topics.length, 40, seed, () => ({ correct: rng() < 0.97, ratio: ratio * (0.85 + 0.3 * rng()) }))
      expect(Object.keys(life.mastered).sort(), `зерно ${seed}`).toEqual(topics.map((t) => t.id).sort())
      // Автоматизма ещё нет, поэтому огонёк подождёт, а повторения продолжаются.
      expect(life.progress.topics['add-sub']!.lit).toBe(false)
    }
  })

  it('когда человек ускоряется, цель возвращается к обычной', () => {
    const slow = { totalMs: 5000 }
    const log = [...many(15, slow), ...many(15, { ...slow, day: DAY0 + 1 }, 15), ...many(30, { ...slow, day: DAY0 + 2 }, 30)]
    expect(table(log)).toMatchObject({ status: 'mastered' })
    expect(table(log).soft).toBeGreaterThan(2)
    const fast = { totalMs: 2000 }
    expect(table([...log, ...visit(3, fast), ...visit(6, fast), ...visit(13, fast)]).soft).toBe(1)
  })
})

describe('3. новое содержание не отнимает достигнутого', () => {
  const extra: Topic[] = mini.map((t) => (t.id === 'table' ? { ...t, forms: [{ ...t.forms[0]!, vars: { a: [2, 4], b: [4, 6] } as Form['vars'] }] } : t))
  const marks: LogEvent[] = [{ type: 'milestone', at: 0, day: DAY0, topic: 'table', reached: 'mastered' }]
  const lit: LogEvent = { type: 'milestone', at: 0, day: DAY0 + 4, topic: 'table', reached: 'lit' }

  it('огонёк и освоение остаются', () => {
    const state = table([...learned, ...marks, ...visit(1), ...visit(4), lit], extra)
    expect(state).toMatchObject({ status: 'fixed', lit: true })
  })

  it('добавленный факт всё равно появится', () => {
    const progress = replay(extra, [...baselineEvents, ...learned, ...marks, ...visit(1), ...visit(4), lit])
    const rng = createRng(3)
    const facts = new Set<string>()
    for (let i = 0; i < 60; i++) {
      const task = nextTask(extra, progress, DAY0 + 5, rng)
      facts.add(task.fact)
      apply(extra, progress, { ...tableAnswer(0), day: DAY0 + 5, topic: task.topic, form: task.form, vars: task.vars, expected: task.expected, given: task.expected })
    }
    expect([...facts].filter((f) => f.startsWith('4×')).length).toBeGreaterThan(0)
  })

  it('отметка сообщается ровно в момент достижения', () => {
    const progress = replay(mini, [...baselineEvents, ...many(19)])
    expect(apply(mini, progress, tableAnswer(19))).toEqual([{ topic: 'table', reached: 'mastered' }])
    expect(apply(mini, progress, tableAnswer(20))).toEqual([])
  })
})

describe('4. незнакомая или испорченная запись не роняет пересчёт', () => {
  it('в форме появилась новая переменная', () => {
    const changed = mini.map((t) => (t.id === 'table' ? { ...t, forms: [{ ...t.forms[0]!, vars: { ...t.forms[0]!.vars, c: [1, 2] } as Form['vars'], fact: '{a}×{b}×{c}' }] } : t))
    expect(() => replay(changed, [...baselineEvents, ...learned])).not.toThrow()
  })

  it('пустые числа в записи', () => {
    expect(() => replay(mini, [tableAnswer(0, { vars: {} }), ...learned])).not.toThrow()
  })
})

describe('5. часы ушли вперёд и вернулись', () => {
  it.each([30, 365, 900_000])('на %d дней', (jump) => {
    const log = [tableAnswer(0, { day: DAY0 + jump }), ...many(20, { day: DAY0 + 1 }), ...visit(2), ...visit(5)]
    expect(table(log)).toMatchObject({ status: 'fixed', dueDay: DAY0 + 12 })
  })

  it('сдвиг на день из-за перелёта не считается поломкой часов', () => {
    expect(table([...learned, ...visit(1), ...visit(0)])).toMatchObject({ status: 'mastered', dueDay: DAY0 + 4 })
  })
})

describe('6. везение не заменяет знание', () => {
  it.each([0.5, 0.6, 0.7])('точность %d: ни одного огонька за 90 дней', (accuracy) => {
    let lights = 0
    for (const seed of seeds) {
      const rng = createRng(seed + 7)
      const life = live(90, 40, seed, () => ({ correct: rng() < accuracy, ratio: 0.6 }))
      lights += Object.values(life.progress.topics).filter((t) => t.lit).length
    }
    expect(lights).toBe(0)
  })
})

describe('7–9. проверка при возвращении', () => {
  it('верные прерванные ответы завершают проверку, но успехом не считаются', () => {
    expect(table([...learned, ...visit(1, { interrupted: true })])).toMatchObject({ status: 'mastered', dueDay: DAY0 + 2, successDays: 1 })
  })

  it('растянутая дольше трёх дней проверка начинается заново', () => {
    const one = (offset: number, i: number) => tableAnswer(i, { day: DAY0 + offset })
    expect(table([...learned, one(1, 0), one(1, 1), one(41, 2)]).dueDay).toBe(DAY0 + 1)
    expect(table([...learned, one(1, 0), one(2, 1), one(3, 2)]).dueDay).toBe(DAY0 + 6)
  })
})

describe('11. трудная тема не закрывает соседнюю', () => {
  it('порядок действий не даётся, а отрицательные числа приходят', () => {
    const life = live(60, 40, 2, (task) => ({ correct: true, ratio: task.topic === 'order' ? 6 : 0.6 }))
    expect(life.seen.negatives ?? 0).toBeGreaterThan(40)
    expect(['mastered', 'fixed']).toContain(status(life, 'negatives'))
  })
})

describe('13. ошибка вне срока приближает проверку', () => {
  it('на завтра, и удачная проверка возвращает прежний ход', () => {
    const slip = [...fixed, wrong(tableAnswer(0, { day: DAY0 + 6 }))]
    expect(table(slip)).toMatchObject({ status: 'fixed', dueDay: DAY0 + 7 })
    // Прежний срок был одиннадцатого дня, он и остаётся.
    expect(table([...slip, ...visit(7)])).toMatchObject({ status: 'fixed', dueDay: DAY0 + 11 })
  })
})

describe('мелкие', () => {
  it('верный прерванный ответ на новое не тратит дневную норму', () => {
    expect(replay(mini, [...baselineEvents, tableAnswer(0, { interrupted: true })]).newToday).toBe(0)
  })

  it('давняя ошибка не повод говорить «теперь помнишь»', () => {
    const log = [wrong(tableAnswer(2)), ...Array.from({ length: 30 }, (_, i) => tableAnswer(2, { day: DAY0 + 30 + i }))]
    expect(selfLine(mini, [...baselineEvents, ...log], DAY0 + 59)).toBeNull()
  })

  it('неудачная замена журнала оставляет прежний', async () => {
    const log = await openLog('replace-fail')
    for (const e of baselineEvents) await log.add(e)
    await expect(log.replaceAll([tableAnswer(0), { ...tableAnswer(1), at: (() => 0) as unknown as number }])).rejects.toThrow()
    expect(await log.all()).toEqual(baselineEvents)
  })

  it('непонятная версия копии не выдаётся за более новую', () => {
    expect(() => readBackup(JSON.stringify({ app: 'math-is-simple', events: [] }))).toThrow(/повреждён|не копия/i)
  })

  it('занятие без тем не роняет приложение', () => {
    expect(nextTask(mini, replay(mini, []), DAY0, createRng(1), 'figures').topic).toBe('table')
  })
})

/** Вторая проверка, после исправлений. */
describe('вторая проверка', () => {
  it('форму переименовали, а отметка в журнале осталась: приложение открывается', () => {
    const renamed = mini.map((t) => (t.id === 'table' ? { ...t, forms: [{ ...t.forms[0]!, id: 'f-v2' }] } : t))
    const progress = replay(renamed, [...baselineEvents, ...learned, { type: 'milestone', at: 0, day: DAY0, topic: 'table', reached: 'mastered' }])
    for (let seed = 1; seed < 20; seed++) expect(nextTask(renamed, progress, DAY0 + 1, createRng(seed)).prompt).toMatch(/×|\+/)
  })

  it.each([1, 2, 3])('тема из %d видов задач осваивается и без соседних тем', (kinds) => {
    const lone: Topic[] = [{ ...mini[1]!, id: 'lone', requires: [], forms: Array.from({ length: kinds }, (_, i) => ({ ...mini[1]!.forms[0]!, id: `k${i}`, mistakes: [] })) }]
    for (const seed of seeds) {
      const rng = createRng(seed)
      const progress = replay(lone, baselineEvents)
      const met = new Set<string>()
      let steps = 0
      while (progress.topics.lone?.status !== 'mastered' && steps++ < 150) {
        const task = nextTask(lone, progress, DAY0, rng)
        const correct = met.has(task.form)
        met.add(task.form)
        apply(lone, progress, { type: 'answer', at: 0, day: DAY0, topic: 'lone', form: task.form, vars: task.vars, expected: task.expected, given: correct ? task.expected : -1, firstMs: 700, totalMs: 1800, interrupted: false })
      }
      expect(steps, `зерно ${seed}`).toBeLessThan(150)
    }
  })

  it('одна удачно быстрая проверка не делает цель строже', () => {
    const slow = { totalMs: 1000 + 1500 * 1.7 }
    const log = [...many(15, slow), ...many(15, { ...slow, day: DAY0 + 1 }, 15), ...many(30, { ...slow, day: DAY0 + 2 }, 30)]
    const lucky = [...log, ...visit(3, { totalMs: 2500 })]
    expect(table(lucky).soft).toBeGreaterThan(1.6)
    expect(table([...lucky, ...visit(6, slow)])).toMatchObject({ status: 'fixed', lit: true })
  })

  it.each([40, 100, 200])('кто решает %d в день с точностью 90%, тоже зажигает огоньки', (perDay) => {
    let lights = 0
    for (const seed of seeds) {
      const rng = createRng(seed + 300)
      const life = live(2 * topics.length, perDay, seed, () => ({ correct: rng() < 0.9, ratio: 0.6 }))
      lights += Object.values(life.progress.topics).filter((t) => t.lit).length
    }
    expect(lights).toBeGreaterThanOrEqual(0.7 * seeds.length * topics.length)
  })

  it('у медленного повторения не занимают всё время', () => {
    const slow = { totalMs: 1000 + 1500 * 2.7 }
    const log = [...many(15, slow), ...many(15, { ...slow, day: DAY0 + 1 }, 15), ...many(30, { ...slow, day: DAY0 + 2 }, 30)]
    const later = [...log, ...visit(3, slow), ...visit(6, slow), ...visit(13, slow)]
    // Интервалы растут, но не дальше недели, пока нет беглости. Огонька нет.
    expect(table(later)).toMatchObject({ status: 'mastered', lit: false, dueDay: DAY0 + 20 })
  })

  it('начатая вчера проверка заканчивается первой', () => {
    const rng = createRng(8)
    const both = mini.map((t) => ({ ...t, requires: [] }))
    const progress = replay(both, [...baselineEvents, ...learned, { type: 'milestone', at: 0, day: DAY0, topic: 'method', reached: 'mastered' }, { type: 'milestone', at: 0, day: DAY0, topic: 'far', reached: 'mastered' }, tableAnswer(0, { day: DAY0 + 1 })])
    for (let i = 0; i < 20; i++) expect(nextTask(both, progress, DAY0 + 2, rng).topic).toBe('table')
  })

  it('отвлёкся во время замера: база не портится', () => {
    const log: LogEvent[] = [...baselineEvents, ...[40_000, 41_000, 42_000].map((totalMs): LogEvent => ({ type: 'baseline', at: 0, day: DAY0, shown: '42', firstMs: 500, totalMs }))]
    expect(baseFor(replay(mini, log).baseline, '42')).toBe(1000)
  })

  it('день с неверной датой не добавляется к счётчику', () => {
    expect(replay(mini, [tableAnswer(0), tableAnswer(1, { day: DAY0 + 30 }), tableAnswer(2), tableAnswer(3, { day: DAY0 + 1 })]).activeDays).toBe(2)
  })
})

describe('разбор ошибки не противоречит ответу', () => {
  const cases = topics.flatMap((t) => t.forms.flatMap((f) => f.mistakes.map((m) => ({ name: `${t.id}/${f.id}: ${m.answer}`, form: f, mistake: m }))))

  it.each(cases.filter((c) => c.mistake.note.startsWith('Знак верный')))('$name: знак и правда верный', ({ form, mistake }) => {
    for (const vars of allVars(form)) {
      const given = evaluate(mistake.answer, vars)
      if (findMistake(form, vars, given) === mistake) expect(Math.sign(given), JSON.stringify(vars)).toBe(Math.sign(evaluate(form.answer, vars)))
    }
  })

  it('ошибка в умножении ведёт к той таблице, где стоит эта клетка', () => {
    const order = topics.find((t) => t.id === 'order')!.forms.find((f) => f.id === 'plus-times')!
    expect(findMistake(order, { a: 17, b: 3, c: 6 }, 17 + 18 + 6)?.weak).toBe('mult-easy')
    expect(findMistake(order, { a: 17, b: 7, c: 6 }, 17 + 42 + 6)?.weak).toBe('mult-hard')
  })
})

describe('третья проверка: новые темы', () => {
  const reached = (id: string, how: 'mastered' | 'lit' = 'mastered', dueDay?: number): LogEvent => ({ type: 'milestone', at: 0, day: DAY0, topic: id, reached: how, ...(dueDay !== undefined && { dueDay }) })

  it('предпосылка откатилась, а освоенная тема пришла на повторение: запятая и черта на месте', () => {
    const events = [...baselineEvents, ...['add-sub', 'mult-easy', 'decimals', 'frac-add'].map((id) => reached(id))]
    for (let seed = 1; seed <= 20; seed++) {
      const { task, wide } = createSession({ topics, events: [...events], save: () => {}, now: () => 0, today: () => DAY0 + 1, rng: createRng(seed) }).view()
      expect(wide || !/[,/]/.test(task.answer), task.prompt).toBe(true)
    }
  })

  it('фигуры не пропадают, пока в них есть что повторить', () => {
    const progress = replay(topics, [...baselineEvents, reached('area')])
    expect(nextTask(topics, progress, DAY0 + 1, createRng(1), 'figures').topic).toBe('area')
  })

  it('вид задач, который угадывают через раз, тему не закрывает ни с первой удачи, ни сразу после ошибки', () => {
    const method = (form: 'm1' | 'm2', correct: boolean): AnswerEvent => {
      const vars = form === 'm1' ? { a: 3, b: 4 } : { a: 12, b: 5 }
      const expected = vars.a + vars.b
      return { type: 'answer', at: 0, day: DAY0, topic: 'method', form, vars, expected, given: correct ? expected : expected + 1, firstMs: 500, totalMs: 1500, interrupted: false }
    }
    const state = (log: LogEvent[]) => replay(mini, [...baselineEvents, ...log]).topics.method!.status
    const easy = Array.from({ length: 22 }, () => method('m1', true))
    expect(state([...easy, method('m2', true), method('m1', true)])).toBe('learning')
    expect(state([...easy, method('m2', true), method('m1', true), method('m2', true)])).toBe('mastered')
    const slipped = [...easy, method('m2', false), method('m1', true), method('m2', true), method('m1', true), method('m2', true), method('m1', true)]
    expect(state(slipped)).toBe('learning')
    expect(state([...slipped, method('m2', true)])).toBe('mastered')
  })

  it('тема подтверждена тестом: огонёк ждёт, пока вспомнится хотя бы половина таблицы', () => {
    const placed = reached('table', 'mastered', DAY0 + 1)
    const same = (offset: number) => Array.from({ length: 3 }, (_, i) => tableAnswer(i % 2, { day: DAY0 + offset }))
    expect(table([placed, ...same(1), ...same(4), ...same(11)]).lit).toBe(false)
    expect(table([placed, ...visit(1), ...visit(4), ...visit(11)]).lit).toBe(true)
  })

  it('каждый ответ можно набрать клавишами, и он засчитывается', () => {
    for (const topic of topics) for (const form of topic.forms) for (const vars of allVars(form)) {
      const { text, value } = answerOf(form, vars)
      const typed = [...text].reduce((input, c) => edit(input, c === '−' || c === '-' ? 'minus' : c), '')
      if (read(typed)?.value !== value) expect.fail(`${topic.id}/${form.id} ${JSON.stringify(vars)}: ${text}`)
    }
  })
})
