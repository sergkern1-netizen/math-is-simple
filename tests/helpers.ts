import type { Lesson, Story, Topic } from '../content/types'
import type { AnswerEvent, LogEvent } from '../engine/types'

/** Знакомство, которое проходится одним движением. */
const lesson: Lesson = { hook: 'Вопрос?', rule: 'Правило', scenes: [{ say: 'Подвинь', kind: 'line', drag: { x: { on: 'x', from: 0, to: 5, start: 0 } }, with: { x: 'x' }, live: '{x}', goal: 'x == 3', seen: 'Видно' }] }

const story: Story = { title: 'Заголовок', pages: [{ text: 'Раз' }, { text: 'Два' }], ways: [{ id: 'other', title: 'Иначе', pages: [{ text: 'Так' }, { text: 'И так' }] }], facts: [{ id: 'one', text: 'Факт' }, { id: 'two', text: 'Ещё' }] }

/** Три крошечные темы: таблица из шести фактов, приём, который на ней стоит, и ещё один дальше. */
export const mini: Topic[] = [
  {
    id: 'table', internalName: 'т', activity: 'count', kind: 'fact', requires: [], selfPhrase: 'Умножаешь', lesson, story,
    forms: [{
      id: 'f', tier: 1, vars: { a: [2, 3], b: [4, 6] }, prompt: '{a} × {b}', answer: 'a * b',
      fact: '{a}×{b}', extraSeconds: 1.5, steps: ['{a} × {b} = {a * b}'],
      mistakes: [{ answer: 'a + b', note: 'Это сумма.' }],
    }],
  },
  {
    id: 'method', internalName: 'п', activity: 'count', kind: 'method', requires: ['table'], selfPhrase: 'Считаешь', lesson, story,
    forms: [
      { id: 'm1', tier: 1, vars: { a: [2, 9], b: [2, 9] }, prompt: '{a} + {b}', answer: 'a + b', extraSeconds: 2, steps: ['{a + b}'], mistakes: [{ answer: 'a * b', note: 'Это произведение.', weak: 'table' }] },
      { id: 'm2', tier: 2, vars: { a: [12, 19], b: [2, 9] }, prompt: '{a} + {b}', answer: 'a + b', extraSeconds: 3, steps: ['{a + b}'], mistakes: [] },
    ],
  },
  {
    id: 'far', internalName: 'д', activity: 'count', kind: 'method', requires: ['method'], selfPhrase: 'Решаешь', lesson, story,
    forms: [{ id: 'x', tier: 1, vars: { a: [2, 9] }, prompt: '{a} + 1', answer: 'a + 1', extraSeconds: 2, steps: ['{a + 1}'], mistakes: [] }],
  },
]

export const DAY0 = 20000

/** База ровно 1000 мс для ответа любой длины. */
export const baselineEvents: LogEvent[] = ['7', '42', '365'].flatMap((shown) =>
  [0, 1, 2].map((): LogEvent => ({ type: 'baseline', at: 0, day: DAY0, shown, firstMs: 500, totalMs: 1000 })))

const tableFacts = [2, 3].flatMap((a) => [4, 5, 6].map((b) => ({ a, b })))

export function tableAnswer(i: number, over: Partial<AnswerEvent> = {}): AnswerEvent {
  const vars = tableFacts[i % tableFacts.length]!
  const expected = vars.a * vars.b
  return { type: 'answer', at: 0, day: DAY0, topic: 'table', form: 'f', vars, expected, given: expected, firstMs: 900, totalMs: 2000, interrupted: false, ...over }
}

export const wrong = (e: AnswerEvent, over: Partial<AnswerEvent> = {}): AnswerEvent => ({ ...e, given: e.expected + 1, ...over })

export const many = (n: number, over: Partial<AnswerEvent> = {}, from = 0): AnswerEvent[] =>
  Array.from({ length: n }, (_, i) => tableAnswer(from + i, over))
