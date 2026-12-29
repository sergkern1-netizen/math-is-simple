import { describe, expect, it } from 'vitest'
import { topics } from '../content'
import { evaluate, fill } from '../engine/expr'
import { allVars, findMistake, listFacts, makeTask } from '../engine/generate'
import { createRng } from '../engine/rng'

const forms = topics.flatMap((topic) => topic.forms.map((form) => ({ name: `${topic.id}/${form.id}`, topic, form })))

describe('граф тем', () => {
  const byId = new Map(topics.map((t) => [t.id, t]))

  it('имена не повторяются, предпосылки и слабые места существуют', () => {
    expect(byId.size).toBe(topics.length)
    for (const t of topics) {
      expect(new Set(t.forms.map((f) => f.id)).size).toBe(t.forms.length)
      for (const id of [...t.requires, ...t.forms.flatMap((f) => f.mistakes.flatMap((m) => m.weak ?? []))]) {
        expect(byId.has(id), `${t.id} → ${id}`).toBe(true)
      }
    }
  })

  it('в графе нет кругов', () => {
    const done = new Set<string>()
    const visit = (id: string, path: string[]): void => {
      expect(path, 'круг').not.toContain(id)
      if (done.has(id)) return
      for (const next of byId.get(id)!.requires) visit(next, [...path, id])
      done.add(id)
    }
    for (const t of topics) visit(t.id, [])
  })
})

describe.each(forms)('$name', ({ topic, form }) => {
  const all = allVars(form)

  it('ответ целый, до четырёх знаков, задач достаточно', () => {
    expect(all.length).toBeGreaterThanOrEqual(8)
    for (const vars of all) {
      const answer = evaluate(form.answer, vars)
      expect(Number.isInteger(answer)).toBe(true)
      expect(String(answer).length).toBeLessThanOrEqual(4)
    }
  })

  it('пример на экране считается ровно в записанный ответ', () => {
    for (const vars of all) {
      const shown = fill(form.prompt, vars).replaceAll('−', '-').replaceAll('×', '*').replaceAll(':', '/')
      expect(evaluate(shown, {}), shown).toBe(evaluate(form.answer, vars))
    }
  })

  it('каждое равенство в решении верно', () => {
    for (const vars of all) {
      for (const step of form.steps.map((s) => fill(s, vars))) {
        for (const [, left, right] of step.matchAll(/([−\d][−\d+×:() ]*?) = (−?\d+)/g)) {
          const text = left!.replaceAll('−', '-').replaceAll('×', '*').replaceAll(':', '/')
          expect(evaluate(text, {}), step).toBe(Number(right!.replace('−', '-')))
        }
      }
    }
  })

  it('последний шаг приводит к ответу', () => {
    for (const vars of all) {
      const last = fill(form.steps.at(-1)!, vars)
      expect(last).toContain(String(evaluate(form.answer, vars)).replace('-', '−'))
    }
  })

  it('типичная ошибка почти всегда отличается от верного ответа', () => {
    for (const m of form.mistakes) {
      const same = all.filter((v) => evaluate(m.answer, v) === evaluate(form.answer, v)).length
      expect(same / all.length, m.note).toBeLessThan(0.1)
    }
  })

  it('верный ответ никогда не разбирается как ошибка', () => {
    const rng = createRng(5)
    for (let i = 0; i < 50; i++) {
      const task = makeTask(topic, form, rng)
      expect(findMistake(form, task.vars, task.expected)).toBeNull()
    }
  })

  it('тексты не показывают место на пути', () => {
    const texts = [topic.selfPhrase, ...form.steps, ...form.mistakes.map((m) => m.note)].join(' ')
    expect(texts).not.toMatch(/уров|класс|раздел(?!и)|начальн|базов|школьн|прост(ой|ая|ые|о)(?![а-яё])|осталось пройти|из \d+ тем/i)
  })
})

describe('генератор', () => {
  it('одно зерно даёт одни и те же задачи', () => {
    const run = () => { const rng = createRng(42); return forms.map(({ topic, form }) => makeTask(topic, form, rng).prompt) }
    expect(run()).toEqual(run())
  })

  it('перечисляет таблицу умножения без повторов', () => {
    expect(listFacts(topics.find((t) => t.id === 'mult-easy')!).length).toBe(26)
    expect(listFacts(topics.find((t) => t.id === 'mult-hard')!).length).toBe(10)
  })

  it('даёт задачу именно на заказанный факт', () => {
    const topic = topics.find((t) => t.id === 'mult-hard')!
    const rng = createRng(1)
    for (let i = 0; i < 20; i++) expect([...makeTask(topic, topic.forms[0]!, rng, '7×8').prompt].filter((c) => /\d/.test(c)).sort().join('')).toBe('78')
  })
})
