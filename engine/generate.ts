import type { Figure, Form, Mistake, Topic } from '../content/types'
import { evaluate, fill, fraction, show } from './expr'
import { pick, type Rng } from './rng'
import type { Drawing, Task, Vars } from './types'

const varsCache = new WeakMap<Form, Vars[]>()
const factsCache = new WeakMap<Topic, Fact[]>()

export interface Fact { id: string; tier: number; forms: Form[] }

/** Все наборы чисел, которые подходят форме. */
export function allVars(form: Form): Vars[] {
  let result = varsCache.get(form)
  if (!result) {
    result = [{}]
    for (const [name, [from, to]] of Object.entries(form.vars)) {
      result = result.flatMap((vars) => Array.from({ length: to - from + 1 }, (_, i) => ({ ...vars, [name]: from + i })))
    }
    result = result.filter((vars) => (form.where ?? []).every((condition) => evaluate(condition, vars)))
    varsCache.set(form, result)
  }
  return result
}

export const factOf = (form: Form, vars: Vars): string => (form.fact ? fill(form.fact, vars) : form.id)

/** Факты темы от лёгких к трудным, каждый с формами, в которых он встречается. */
export function factsOf(topic: Topic): Fact[] {
  let result = factsCache.get(topic)
  if (!result) {
    const facts = new Map<string, Fact>()
    for (const form of topic.forms) {
      for (const id of form.fact ? new Set(allVars(form).map((vars) => factOf(form, vars))) : [form.id]) {
        const fact = facts.get(id) ?? { id, tier: form.tier, forms: [] }
        fact.tier = Math.min(fact.tier, form.tier)
        fact.forms.push(form)
        facts.set(id, fact)
      }
    }
    result = [...facts.values()].sort((a, b) => a.tier - b.tier)
    factsCache.set(topic, result)
  }
  return result
}

/**
 * Сколько других примеров должно пройти, чтобы верный ответ доказывал память, а не эхо показанного решения.
 * Если видов в теме мало, промежуток короче: иначе при ошибках в каждом виде его нечем набрать.
 */
export const recallGap = (topic: Topic): number => Math.min(8, factsOf(topic).length - 1)

export const listFacts = (topic: Topic): string[] => factsOf(topic).map((fact) => fact.id)

/** Ответ числом для сравнения и строкой для экрана. Считается одним делением целых, поэтому равные дроби равны точно. */
export function answerOf(form: Form, vars: Vars): { value: number; text: string } {
  const [top, bottom] = [evaluate(form.answer, vars), form.over ? evaluate(form.over, vars) : 1]
  const value = top / bottom
  return { value, text: form.decimal || Number.isInteger(value) ? show(value) : fraction(top, bottom) }
}

export function makeTask(topic: Topic, form: Form, rng: Rng, fact?: string): Task {
  const fitting = fact === undefined || !form.fact ? allVars(form) : allVars(form).filter((vars) => factOf(form, vars) === fact)
  return { topic: topic.id, activity: topic.activity, ...makeTaskWith(form, pick(rng, fitting)) }
}

/** Задача с заданными числами. */
export function makeTaskWith(form: Form, vars: Vars): Omit<Task, 'topic' | 'activity'> {
  const { value, text } = answerOf(form, vars)
  return {
    form: form.id,
    fact: factOf(form, vars),
    vars,
    prompt: fill(form.prompt, vars),
    expected: value,
    answer: text,
    steps: form.steps.map((step) => fill(step, vars)),
    ...(form.figure && { figure: drawn(form.figure, vars) }),
  }
}

const each = <T>(record: Record<string, string>, turn: (text: string) => T): Record<string, T> =>
  Object.fromEntries(Object.entries(record).map(([key, text]) => [key, turn(text)]))

const drawn = ({ kind, size, labels, draw }: Figure, vars: Vars): Drawing =>
  ({ kind, size: each(size, (text) => evaluate(text, vars)), labels: each(labels, (text) => fill(text, vars)), ...(draw && { draw }) })

/** Узнаёт типичную ошибку по неверному ответу. */
export function findMistake(form: Form, vars: Vars, given: number): Mistake | null {
  if (given === answerOf(form, vars).value) return null
  const valueOf = ({ answer, over }: Mistake) => evaluate(answer, vars) / (over ? evaluate(over, vars) : 1)
  return form.mistakes.find((mistake) => valueOf(mistake) === given && (!mistake.when || evaluate(mistake.when, vars))) ?? null
}
