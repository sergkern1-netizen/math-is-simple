import { describe, expect, it } from 'vitest'
import { topics } from '../content'
import type { Scene } from '../content/types'
import { evaluate, fill } from '../engine/expr'
import { allVars, answerOf, findMistake, listFacts, makeTask, makeTaskWith } from '../engine/generate'
import { createRng } from '../engine/rng'
import type { Vars } from '../engine/types'
import { close, equalities, read } from './math'
import { wrongScheme } from './deep/tools'
import { CHECKS, shownAs } from './prompts'
import { KNOWN } from '../ui/scheme'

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

/** Наборы чисел для проверки: все, а если их тысячи, то равномерная выборка. */
const sample = <T>(all: T[], most = 700): T[] => (all.length <= most ? all : Array.from({ length: most }, (_, i) => all[Math.floor(i * all.length / most)]!))
/** Всё, куда можно увести картинку знакомства. */
const placesOf = (scene: Scene): Vars[] => Object.entries(scene.drag).reduce<Vars[]>((sets, [name, { from, to }]) =>
  sets.flatMap((set) => Array.from({ length: to - from + 1 }, (_, i) => ({ ...set, [name]: from + i }))), [{}])
const BANNED = /уров|класс|раздел(?!и|ё)|начальн|базов|школьн|прост(ой|ая|ые|о)(?![а-яё])|осталось пройти|из \d+ тем/i
/** Буквы, при которых тождество обязано выполняться. */
const TRY = [{ x: 3 }, { x: -2 }, { x: 0.7 }]

describe.each(forms)('$name', ({ topic, form }) => {
  const every = allVars(form)
  const all = sample(every)

  it('ответ короткий, и задач достаточно', () => {
    if (!form.fact) expect(every.length).toBeGreaterThanOrEqual(8)
    for (const vars of every) {
      const { value, text } = answerOf(form, vars)
      expect(Number.isFinite(value)).toBe(true)
      expect(text).toMatch(form.decimal ? /^−?\d{1,4}(,\d{1,2})?$/ : form.over ? /^−?\d{1,4}(\/\d{1,4})?$/ : /^−?\d{1,4}$/)
      expect(close(read(text), value), text).toBe(true)
    }
  })

  it('пример на экране верен именно с этим ответом', () => {
    for (const vars of all) {
      const { value, text } = answerOf(form, vars)
      const prompt = fill(form.prompt, vars)
      const own = CHECKS[`${topic.id}/${form.id}`]
      if (own) {
        expect(own(shownAs(prompt, value, makeTaskWith(form, vars).figure)), prompt).toBe(true)
        continue
      }
      const lines = (prompt.includes('□') ? prompt : `${prompt} = □`).split('\n')
      const filled = (line: string) => line.replace('□', text.startsWith('−') ? `(${text})` : text)
      const last = lines.at(-1)!
      if (form.id === 'price' || form.id === 'map') {
        const [a, cost, b] = prompt.match(/\d+/g)!.map(Number)
        expect(cost! / a! * b!, prompt).toBe(value)
      } else if (form.id === 'what') {
        const [part, whole] = prompt.match(/\d+/g)!.map(Number)
        expect(part! / whole! * 100, prompt).toBeCloseTo(value)
      } else if (/ от /.test(prompt)) {
        const [share, whole] = prompt.split(' от ') as [string, string]
        expect(close(share.endsWith('%') ? read(share.slice(0, -1)) / 100 * read(whole) : read(share) * read(whole), value), prompt).toBe(true)
      } else if (/^Цена/.test(prompt)) {
        const [, price, change, percent] = prompt.match(/(\d+) ₽ (выросла|упала) на (\d+)%/)!
        expect(Number(price) * (1 + (change === 'выросла' ? 1 : -1) * Number(percent) / 100), prompt).toBeCloseTo(value)
      } else if (form.figure) {
        expect(topic.activity).toBe('figures')
      } else if (/^D =/.test(last) || /Сколько ответов/.test(last)) {
        // Свободный член, наклон и старший коэффициент находятся по трём значениям левой части.
        const left = lines[0]!.split(' = ')[0]!
        const [y0, y1, y2] = [0, 1, -1].map((x) => read(left, { x })) as [number, number, number]
        const [a, b] = [(y1 + y2) / 2 - y0, (y1 - y2) / 2]
        const d = b * b - 4 * a * y0
        expect(/^D/.test(last) ? d : d > 0 ? 2 : d === 0 ? 1 : 0, prompt).toBeCloseTo(value)
      } else if (/x = □$/.test(last)) {
        const [left, right] = lines[0]!.split(' = ') as [string, string]
        expect(close(read(left, { x: value }), read(right, { x: value })), prompt).toBe(true)
        const others = Array.from({ length: 161 }, (_, i) => i / 2 - 40).filter((x) => !close(x, value) && close(read(left, { x }), read(right, { x })))
        if (/Больший/.test(last)) expect(others.every((x) => x < value) && others.length === 1, prompt).toBe(true)
        else if (/Меньший/.test(last)) expect(others.every((x) => x > value) && others.length === 1, prompt).toBe(true)
        else expect(others, prompt).toEqual([])
      } else {
        const math = lines.filter((line) => !/[а-яё]/i.test(line))
        const given = math.length > 1 && /^x = \d+$/.test(math[0]!) ? { x: Number(math.shift()!.slice(4)) } : null
        const [left, right] = filled(math.join(' ')).split(' = ') as [string, string]
        for (const known of given ? [given] : TRY) expect(close(read(left, known), read(right, known)), prompt).toBe(true)
      }
    }
  })

  it('каждое равенство в решении и в разборе ошибок верно', () => {
    // Искомая буква равна ответу, остальные буквы из примера неизвестны.
    const asked = form.prompt.match(/([a-z]) = □/)?.[1] ?? 'x'
    const strange = new RegExp(`[${'abcdefghijklmnopqrstuvwyzx'.replace(asked, '')}A-Zαπ±]`)
    for (const vars of all) {
      const { value } = answerOf(form, vars)
      const notes = form.mistakes.filter((m) => !m.when || evaluate(m.when, vars)).map((m) => fill(m.note, vars))
      for (const phrase of [...form.steps.map((s) => fill(s, vars)), ...notes]) {
        // «x = 1 или x = 2»: оба ответа сразу не проверить, их проверяет сам пример.
        if (/ или x|, когда x/.test(phrase)) continue
        // «При x = 0» называет другое место, а не ответ.
        for (const sides of equalities(phrase.replace(/[Пп]ри [xt] = −?\d+/g, ''))) {
          // Буквы D, a, b, c и знак ± проверяются в примере, здесь сравнивается то, что считается числом.
          const countable = sides.filter((side) => !strange.test(side.replace(/log_\d+|°/g, '')))
          const values = countable.map((side) => read(side.replaceAll('°', ''), { [asked]: value }))
          for (const v of values) expect(close(v, values[0]!), phrase).toBe(true)
        }
      }
    }
  })

  it('последний шаг приводит к ответу', () => {
    for (const vars of all) {
      const last = fill(form.steps.at(-1)!, vars)
      expect(last).toMatch(new RegExp(`(^|[^\\d,/])${answerOf(form, vars).text.replace('/', '\\/')}($|[^\\d/])`))
    }
  })

  it('типичная ошибка почти всегда отличается от верного ответа', () => {
    for (const m of form.mistakes) {
      const met = all.filter((v) => !m.when || evaluate(m.when, v))
      expect(met.length, m.note).toBeGreaterThan(0)
      const wrongs = met.map((v) => evaluate(m.answer, v) / (m.over ? evaluate(m.over, v) : 1))
      expect(wrongs.every(Number.isFinite), m.note).toBe(true)
      expect(wrongs.filter((w, i) => w === answerOf(form, met[i]!).value).length / met.length, m.note).toBeLessThan(0.1)
    }
  })

  it('верный ответ никогда не разбирается как ошибка', () => {
    const rng = createRng(5)
    for (let i = 0; i < 50; i++) {
      const task = makeTask(topic, form, rng)
      expect(findMistake(form, task.vars, task.expected)).toBeNull()
    }
  })

  it('каждый знак записи экран умеет показать, а тексты не говорят о месте на пути', () => {
    const vars = all[0]!
    const texts = [topic.selfPhrase, form.prompt, ...form.steps, ...form.mistakes.map((m) => m.note)].map((text) => fill(text, vars))
    for (const text of texts) {
      expect(text).not.toMatch(/[{}*]|undefined|NaN| {2}|--/)
      expect(text).not.toMatch(BANNED)
    }
  })
})

describe('чертежи', () => {
  it('подписи сторон совпадают с размерами, а искомое одно', () => {
    // Чертежи новых видов проверяет CHECKS, каждый по своим подписям.
    for (const { name, form } of forms.filter((f) => f.form.figure && !CHECKS[f.name])) {
      for (const vars of sample(allVars(form), 60)) {
        const { figure, prompt } = makeTaskWith(form, vars)
        const { size, labels, kind } = figure!
        for (const side of ['w', 'h', 'cw', 'ch']) if (labels[side] && labels[side] !== '?') expect(Number(labels[side]), `${name} ${side}`).toBe(size[side])
        const asked = Object.values(labels).filter((l) => l.includes('?')).length
        expect(asked, name).toBe(/Сторона|Высота|Диагональ/.test(prompt) ? 1 : 0)
        const { value } = answerOf(form, vars)
        const area = (kind === 'triangle' || kind === 'right' ? 0.5 : 1) * size.w! * size.h! - (size.cw ?? 0) * (size.ch ?? 0)
        const long = Math.hypot(size.w!, size.h!)
        const expected = prompt.startsWith('Площадь') ? area : prompt.startsWith('c^2') ? long ** 2 : labels.h === '?' ? size.h! : long
        expect(value, name).toBeCloseTo(expected)
      }
    }
  })
})

describe('чертежи по точкам', () => {
  it('в задачах подписанное совпадает с нарисованным', () => {
    for (const { name, form } of forms.filter((f) => f.form.figure?.kind === 'scheme')) {
      for (const vars of sample(allVars(form), 80)) {
        const { figure, expected } = makeTaskWith(form, vars)
        expect(wrongScheme(figure!.size, figure!.labels, figure!.draw ?? '', KNOWN, expected), `${name} ${JSON.stringify(vars)}`).toEqual([])
      }
    }
  })

  it('и в знакомствах тоже, где бы ни стоял палец', () => {
    for (const topic of topics.filter((t) => !t.deep)) {
      for (const scene of topic.lesson.scenes.filter((s) => s.kind === 'scheme')) {
        for (const vars of sample(placesOf(scene), 80)) {
          const size = Object.fromEntries(Object.entries(scene.with).map(([key, text]) => [key, evaluate(text, vars)]))
          const names = Object.fromEntries(Object.entries(scene.names ?? {}).map(([key, text]) => [key, fill(text, vars)]))
          expect(wrongScheme(size, names, scene.draw ?? '', KNOWN), `${topic.id} ${JSON.stringify(vars)}`).toEqual([])
        }
      }
    }
  })
})

describe.each(topics.filter((t) => !t.deep).map((topic) => ({ name: topic.id, lesson: topic.lesson })))('знакомство: $name', ({ lesson }) => {
  it('есть вопрос, картинка и правило, без слов о месте на пути', () => {
    expect(lesson.scenes.length).toBeGreaterThan(0)
    const texts = [lesson.hook, lesson.rule, ...lesson.scenes.flatMap((s) => [s.say, s.live, s.seen])]
    for (const text of texts) expect(text).not.toMatch(BANNED)
    expect(lesson.hook).toMatch(/\?/)
  })

  it('цель достижима, сначала не достигнута, а числа под картинкой всегда верны', () => {
    for (const scene of lesson.scenes) {
      const places = placesOf(scene)
      const start = Object.fromEntries(Object.entries(scene.drag).map(([name, d]) => [name, d.start]))
      expect(evaluate(scene.goal, start), scene.say).toBeFalsy()
      const reached = places.filter((vars) => evaluate(scene.goal, vars))
      expect(reached.length, scene.say).toBeGreaterThan(0)
      for (const vars of places) {
        for (const text of Object.values(scene.with)) expect(Number.isFinite(evaluate(text, vars)), text).toBe(true)
        const live = fill(scene.live, vars)
        expect(live).not.toMatch(/\d,\d{4}/)
        for (const sides of [...equalities(live), ...(evaluate(scene.goal, vars) ? equalities(fill(scene.seen, vars)) : [])]) {
          const countable = sides.filter((side) => side && !/[a-zA-Z±]/.test(side))
          const values = countable.map((side) => read(side.replaceAll('°', '')))
          for (const v of values) expect(close(v, values[0]!), sides.join(' = ')).toBe(true)
        }
      }
    }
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

describe('углублённые задачи', () => {
  it('у каждого вида своя проверка, решающая задачу с нуля', () => {
    expect(forms.filter((f) => f.topic.deep && !CHECKS[f.name]).map((f) => f.name)).toEqual([])
  })

  it('две на две мысли и две на догадку, с разбором и типичными ошибками', () => {
    for (const { id, forms } of topics.filter((t) => t.deep)) {
      expect(forms.map((f) => f.tier).sort(), id).toEqual([3, 3, 4, 4])
      for (const f of forms) {
        expect(f.steps.length, `${id}/${f.id}`).toBeGreaterThanOrEqual(2)
        expect(f.mistakes.length, `${id}/${f.id}`).toBeGreaterThanOrEqual(2)
      }
    }
  })
})

describe('независимая проверка примеров', () => {
  it('есть у каждого вида с чертежом, и лишних проверок нет', () => {
    const names = new Set(forms.map((f) => f.name))
    expect(Object.keys(CHECKS).filter((name) => !names.has(name))).toEqual([])
    expect(forms.filter((f) => f.form.figure && !CHECKS[f.name] && !['area', 'pythagoras'].includes(f.topic.id)).map((f) => f.name)).toEqual([])
  })
})
