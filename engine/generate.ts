import type { Form, Mistake, Topic } from '../content/types'
import { evaluate, fill } from './expr'
import { pick, type Rng } from './rng'
import type { Task, Vars } from './types'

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

export function makeTask(topic: Topic, form: Form, rng: Rng, fact?: string): Task {
  const fitting = fact === undefined || !form.fact ? allVars(form) : allVars(form).filter((vars) => factOf(form, vars) === fact)
  const vars = pick(rng, fitting)
  return {
    topic: topic.id,
    form: form.id,
    fact: factOf(form, vars),
    activity: topic.activity,
    vars,
    prompt: fill(form.prompt, vars),
    expected: evaluate(form.answer, vars),
    steps: form.steps.map((step) => fill(step, vars)),
  }
}

/** Узнаёт типичную ошибку по неверному ответу. */
export function findMistake(form: Form, vars: Vars, given: number): Mistake | null {
  if (given === evaluate(form.answer, vars)) return null
  return form.mistakes.find((mistake) => evaluate(mistake.answer, vars) === given && (!mistake.when || evaluate(mistake.when, vars))) ?? null
}
