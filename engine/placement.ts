import type { Activity, Topic } from '../content/types'
import { factOf, factsOf, makeTask, type Fact } from './generate'
import { isKnown } from './replay'
import { pick, type Rng } from './rng'
import type { LogEvent, MilestoneEvent, ProbeEvent, Progress, Task } from './types'

/**
 * Стартовый тест. Темы связаны: кто решает уравнения, тот уже умеет делить. Поэтому каждый ответ говорит сразу о многих темах,
 * и достаточно спрашивать посередине неизвестного. Вся память теста лежит в журнале, прерванный тест продолжается с того же места.
 */
const VOTES = 2
/** После стольких верных быстрых ответов без единой ошибки удача исключена: дальше на тему хватает одного. */
const TRUST = 5
/** Обычный предел. Кто и к этому месту отвечает верно, продолжает: каждый такой ответ избавляет от целого знакомства. */
const MAX_PROBES = 30
const MAX_WHILE_RIGHT = 40
/** Столько последних ответов должны быть верными, чтобы тест пошёл дальше обычного предела. */
const LAST_RIGHT = 2
/** Вес среднего случая рядом с худшим. Чем пестрее знания, тем больше задач: от пятнадцати до предела. */
const BOLDNESS = 0.6
/** Знакомое решают хотя бы вчетверо медленнее цели. Ещё медленнее значит, что человек выводил ответ заново. */
export const PROBE_PACE = 4
/** Подтверждённые темы проверяются на деле не все сразу, а в течение двух недель. */
const CHECK_SPREAD_DAYS = 14
/** Первая задача посильная: перед её темой не больше стольких других. Тест не должен начинаться с «Не знаю». */
const FIRST_DEPTH = 2

/** Брошенный тест можно продолжить назавтра. Позже он начинается заново: человек успел измениться. */
const KEEP_DAYS = 1

/** Ответы нынешнего теста: всё, что после прошлого законченного. */
const probesOf = (log: readonly LogEvent[], today: number): ProbeEvent[] =>
  log.slice(log.findLastIndex((e) => e.type === 'placement') + 1).filter((e): e is ProbeEvent => e.type === 'probe' && today - e.day <= KEEP_DAYS)

/** Предлагается один раз, пока приложение о человеке ничего не знает. */
export const needsPlacement = (log: readonly LogEvent[]): boolean => !log.some((e) => e.type === 'placement' || e.type === 'milestone')
export const placementBegun = (log: readonly LogEvent[], today: number): boolean => probesOf(log, today).length > 0

function related(topics: Topic[]): { before: Map<string, Set<string>>; after: Map<string, Set<string>> } {
  const before = new Map<string, Set<string>>()
  const collect = (topic: Topic): Set<string> => {
    let all = before.get(topic.id)
    if (!all) {
      all = new Set(topic.requires.flatMap((id) => [id, ...collect(topics.find((t) => t.id === id)!)]))
      before.set(topic.id, all)
    }
    return all
  }
  topics.forEach(collect)
  return { before, after: new Map(topics.map((t) => [t.id, new Set(topics.filter((o) => before.get(o.id)!.has(t.id)).map((o) => o.id))])) }
}

export interface PlacementState { known: Set<string>; next: Topic | null; probes: ProbeEvent[]; share: number }

export function placementState(all: Topic[], progress: Progress, log: readonly LogEvent[], today: number): PlacementState {
  // Углублённое тест не спрашивает: оно открывается само вслед за своей темой.
  const topics = all.filter((t) => !t.deep)
  const { before, after } = related(topics)
  const probes = probesOf(log, today)
  const votes = new Map<string, { yes: number; slow: number; no: number; refusals: number }>()
  let row = 0
  for (const { topic, given, expected, quick } of probes) {
    const sure = row >= TRUST
    // Честное «Не знаю» доверия не сбивает: так не угадывают.
    if (given !== null) row = given === expected && quick ? row + 1 : 0
    if (!before.has(topic)) continue
    const vote = votes.get(topic) ?? { yes: 0, slow: 0, no: 0, refusals: 0 }
    votes.set(topic, vote)
    if (given === expected) vote[quick ? 'yes' : 'slow'] += quick && sure ? VOTES : 1
    else vote[given === null ? 'refusals' : 'no']++
  }

  const known = new Set<string>()
  for (const topic of topics) if (isKnown(progress.topics[topic.id]) || (votes.get(topic.id)?.yes ?? 0) >= VOTES) for (const id of [topic.id, ...before.get(topic.id)!]) known.add(id)

  // «Не знаю» закрывает тему сразу, ошибка со второго раза: ошибиться можно и случайно.
  const failed = topics.filter(({ id }) => !known.has(id) && votes.has(id) && votes.get(id)!.no + votes.get(id)!.refusals * VOTES >= VOTES).map((t) => t.id)
  /** Одного отказа мало, чтобы закрыть и всё, что дальше: мог сбиться. Нужен второй, в этой же теме или на том же пути. */
  const isSure = (id: string) => votes.get(id)!.no + votes.get(id)!.refusals >= VOTES || failed.some((other) => before.get(id)!.has(other) || after.get(id)!.has(other))
  const unknown = new Set<string>()
  for (const id of failed) for (const one of [id, ...(isSure(id) ? after.get(id)! : [])]) if (!known.has(one)) unknown.add(one)
  // Верно, но долго: саму тему стоит потренировать, а о том, что дальше, это ничего не говорит.
  for (const [id, { slow }] of votes) if (slow >= VOTES && !known.has(id)) unknown.add(id)

  const open = topics.filter((t) => !known.has(t.id) && !unknown.has(t.id))
  const isOpen = new Set(open.map((t) => t.id))
  const inOpen = (ids: Set<string>) => [...ids].filter((id) => isOpen.has(id)).length
  /** Чем лучше идёт, тем смелее следующий вопрос: доля подтверждённого среди уже решённых тем. */
  const luck = (known.size + 1) / (known.size + unknown.size + 2)
  /** Сколько тем решит вопрос об этой: важнее худший случай, при равенстве средний. */
  const worth = (t: Topic) => {
    const [yes, no] = [inOpen(before.get(t.id)!), inOpen(after.get(t.id)!)]
    return Math.min(yes, no) + BOLDNESS * (luck * yes + (1 - luck) * no)
  }
  const mostUseful = (list: Topic[]) => list.reduce<Topic | null>((a, b) => (a && worth(a) >= worth(b) ? a : b), null)
  const begun = open.find((t) => votes.has(t.id))
  /** После отказа сначала проще: то, на чём эта тема стоит. */
  const easier = open.filter((t) => failed.some((id) => !isSure(id) && before.get(id)!.has(t.id)))
  const near = probes.length ? [] : open.filter((t) => before.get(t.id)!.size <= FIRST_DEPTH)
  const goesOn = probes.slice(-LAST_RIGHT).every((p) => p.given === p.expected)
  const next = probes.length >= (goesOn ? MAX_WHILE_RIGHT : MAX_PROBES) ? null : begun ?? mostUseful([easier, near, open].find((list) => list.length) ?? [])
  return { known, next, probes, share: next ? Math.max(1 - open.length / topics.length, probes.length / MAX_WHILE_RIGHT) : 1 }
}

/** Задача теста: каждый раз другой вид, сначала те, что показывают больше. */
export function probeTask(topic: Topic, probes: ProbeEvent[], rng: Rng): Task {
  const mine = probes.filter((p) => p.topic === topic.id)
  const asked = mine.map((p) => p.form)
  const askedFacts = new Set(mine.map((p) => factOf(topic.forms.find((f) => f.id === p.form)!, p.vars)))
  const facts = factsOf(topic)
  const top = Math.max(...facts.map((f) => f.tier))
  const strong = facts.filter((f) => f.tier >= Math.min(2, top))
  const isNew = (f: Fact) => !askedFacts.has(f.id)
  const pool = [strong.filter(isNew), facts.filter(isNew), strong].find((list) => list.length)!
  const fact = pick(rng, pool)
  const fresh = fact.forms.filter((form) => !asked.includes(form.id))
  return makeTask(topic, pick(rng, fresh.length ? fresh : fact.forms), rng, fact.id)
}

/** Чем тест закончился: подтверждённые темы и дни, когда они проверятся на деле. */
export function placementResult(topics: Topic[], progress: Progress, log: readonly LogEvent[], at: number, day: number): LogEvent[] {
  const { known } = placementState(topics, progress, log, day)
  const found = topics.filter((t) => known.has(t.id) && !isKnown(progress.topics[t.id]))
  return [
    ...found.map((topic, i): MilestoneEvent => ({
      type: 'milestone', at, day, topic: topic.id, reached: 'mastered', dueDay: day + 1 + Math.floor(i * CHECK_SPREAD_DAYS / found.length),
    })),
    { type: 'placement', at, day },
  ]
}

/** Чем можно заняться: занятие появляется вместе со своей первой открытой темой. */
export const openActivities = (topics: Topic[], isOpen: (topic: Topic) => boolean): Activity[] =>
  (['count', 'figures'] as const).filter((activity) => topics.some((t) => t.activity === activity && isOpen(t)))
