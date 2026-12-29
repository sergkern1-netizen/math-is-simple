import type { Form, Topic } from '../content/types'
import { addSample, baseFor } from './baseline'
import { answerOf, factOf, findMistake, listFacts, recallGap } from './generate'
import { median } from './median'
import type { AnswerEvent, FactState, LogEvent, Milestone, MilestoneEvent, Progress, Task, TopicState, Vars } from './types'

/** Правила освоения и закрепления. Числа объяснены в дизайне, разделы 4 и 6. */
const SPEED_WINDOW = 10
const ACCURACY_IN_TEN = 9
const ACCURACY_WINDOW = 30
const ACCURACY_MIN_ANSWERS = 20
/** Подзабытое вспоминается быстрее, чем учится: второй раз доказывать всё с нуля не нужно. */
const ACCURACY_MIN_AGAIN = 10
/** Многошаговых задач нужно меньше: одна такая стоит нескольких коротких. */
const ACCURACY_MIN_UNTIMED = 10
const ACCURACY_SHARE = 0.85
const PACE_TOLERANCE = 0.1
/** Каждый вид задач должен получаться сам по себе: дважды без единой ошибки, а после ошибки трижды подряд или четыре раза из пяти. */
const SKILL_WINDOW = 5
const SKILL_CLEAN = 2
const SKILL_STREAK = 3
const SKILL_CORRECT = 4
/** Тему подтвердил тест, а здесь она почти не встречалась: огонёк ждёт, пока вспомнится хотя бы половина. */
const LAMP_SEEN = 0.5
const SOFTEN_AFTER_ANSWERS = 40
const SOFTEN_AFTER_DAYS = 3
/** До этого предела цель подстраивается, чтобы точный, но медленный человек шёл дальше. */
const MAX_SOFT = 4
/** А огонёк загорается только при настоящей беглости. */
const LAMP_SOFT = 2
/** После перерыва вспоминают чуть медленнее, это не повод топтаться на месте. */
const RETURN_TOLERANCE = 1.25
/** Пока огонька нет, повторения не реже раза в неделю: 1, 3, 7. */
const MAX_STAGE_UNLIT = 2
const CHECK_LENGTH = 3
/** Проверку можно растянуть на три дня, если решать по одному примеру. */
const CHECK_MAX_SPAN = 2
const DAYS_TO_FIX = 3
const FAILS_TO_RELEARN = 2
const INTERVALS = [1, 3, 7, 16, 35, 80, 180]
const GUESS_MS = 400
const GUESS_WINDOW = 5
const GUESSES_TO_HIDE_TIMER = 2
const UNTIMED_ANSWERS = 10
const RECENT = 20
const WEAK_EXAMPLES = 2
const MAX_LAPSES = 3

const emptyProgress = (): Progress => ({
  topics: {}, baseline: { samples: {} }, count: 0, lastDay: -1, days: [], activeDays: 0,
  newToday: 0, untimedLeft: 0, recentGuesses: [], recent: [], met: [], told: [], weak: [],
})

const emptyTopic = (): TopicState => ({
  status: 'learning', lit: false, dim: false, stage: 0, dueDay: null, successDays: 0, fails: 0, soft: 1, answered: 0, once: false, placed: false, noveltyCounted: false,
  facts: {}, last: [], times: [], correctTotal: 0, correctDays: 0, lastCorrectDay: -1, check: null, pulledFrom: null,
})

const pushKeeping = <T>(list: T[], item: T, limit: number): void => {
  list.push(item)
  if (list.length > limit) list.shift()
}

export const isKnown = (state: TopicState | undefined): boolean => state?.status === 'mastered' || state?.status === 'fixed'

/**
 * Новая тема открывается, когда все предпосылки освоены. Начатая не закрывается обратно: если предпосылка подзабылась,
 * её вспоминают рядом, а не запирают из-за неё всё, что человек уже решал.
 */
export function isOpen(topic: Topic, progress: Progress): boolean {
  const begun = Object.keys(progress.topics[topic.id]?.facts ?? {}).length > 0
  return topic.requires.every((id) => isKnown(progress.topics[id]) || (begun && progress.topics[id]?.once))
}

/** Перед первым примером новой темы идёт знакомство. Кто тему уже освоил, тому оно не навязывается. */
export const needsLesson = (topic: Topic, progress: Progress): boolean =>
  !topic.deep && !progress.met.includes(topic.id) && !isKnown(progress.topics[topic.id])

/** С прошлой встречи с фактом прошло достаточно: другие примеры или ночь. Теперь верный ответ значит память. */
export const isSpaced = (topic: Topic, progress: Progress, fact: FactState, day: number): boolean =>
  day > fact.lastDay || progress.count - fact.lastIndex >= recallGap(topic)

/** Личная цель для примера: набор ответа плюс время подумать. */
export function goalMs(topics: Topic[], progress: Progress, task: Task): number {
  const form = topics.find((t) => t.id === task.topic)?.forms.find((f) => f.id === task.form)
  const soft = progress.topics[task.topic]?.soft ?? 1
  return baseFor(progress.baseline, task.answer) + (form?.extraSeconds ?? 0) * 1000 * soft
}

export function replay(topics: Topic[], log: readonly LogEvent[]): Progress {
  const progress = emptyProgress()
  for (const event of log) apply(topics, progress, event)
  return progress
}

/** Добавляет одну запись журнала к состоянию. Возвращает, что достигнуто именно этой записью. */
export function apply(topics: Topic[], progress: Progress, event: LogEvent): Milestone[] {
  if (event.type === 'baseline') addSample(progress.baseline, event.shown, event.totalMs)
  else if (event.type === 'milestone') keepMilestone(topics, progress, event)
  else if (event.type === 'answer') return applyAnswer(topics, progress, event)
  // День с тестом или со знакомством тоже день занятий.
  else if (event.type === 'probe' || event.type === 'lesson') enterDay(progress, event.day)
  if (event.type === 'lesson' && !progress.met.includes(event.topic)) progress.met.push(event.topic)
  if (event.type === 'told') progress.told.push(`${event.topic}/${event.piece}`)
  return []
}

/** Достигнутое однажды не отнимается, даже если содержание темы или правила изменились. */
function keepMilestone(topics: Topic[], progress: Progress, { topic, reached, day, dueDay }: MilestoneEvent): void {
  if (!topics.some((t) => t.id === topic)) return
  const state = (progress.topics[topic] ??= emptyTopic())
  if (reached === 'mastered' && state.status === 'learning') {
    becomeMastered(state, day)
    if (dueDay !== undefined) Object.assign(state, { placed: true, dueDay })
  }
  if (reached === 'lit' && !state.lit) {
    Object.assign(state, { status: 'fixed', once: true, lit: true, dim: false, successDays: DAYS_TO_FIX, stage: DAYS_TO_FIX - 1, dueDay: day + INTERVALS[DAYS_TO_FIX - 1]!, check: null })
  }
}

function becomeMastered(state: TopicState, day: number): void {
  Object.assign(state, { status: 'mastered', once: true, stage: 0, dueDay: day + INTERVALS[0]!, successDays: 1, fails: 0, check: null, pulledFrom: null })
}

/** День записи. Перелёт на день назад сглаживается, а сбившиеся вперёд часы не замораживают занятия. */
function enterDay(progress: Progress, claimed: number): number {
  const day = progress.lastDay - claimed === 1 ? progress.lastDay : claimed
  if (day === progress.lastDay) return day
  if (day < progress.lastDay) {
    progress.days = progress.days.filter((d) => d <= day)
    for (const state of Object.values(progress.topics)) {
      state.pulledFrom = null
      if (state.dueDay !== null) state.dueDay = Math.min(state.dueDay, day + INTERVALS[state.stage]!)
      if (state.check) state.check.day = Math.min(state.check.day, day)
      state.lastCorrectDay = Math.min(state.lastCorrectDay, day)
      for (const fact of Object.values(state.facts)) {
        fact.lapseDay = Math.min(fact.lapseDay, day)
        fact.lastDay = Math.min(fact.lastDay, day)
      }
    }
  }
  progress.lastDay = day
  if (progress.days.at(-1) !== day) progress.days.push(day)
  progress.activeDays = progress.days.length
  progress.newToday = 0
  return day
}

/** Запись сделана при другом содержании: чисел, которые нужны форме сейчас, в ней нет. */
const fits = (form: Form, vars: Vars): boolean => Object.keys(form.vars).every((name) => Number.isFinite(vars[name]))

function applyAnswer(topics: Topic[], progress: Progress, event: AnswerEvent): Milestone[] {
  const day = enterDay(progress, event.day)
  const topic = topics.find((t) => t.id === event.topic)
  const form = topic?.forms.find((f) => f.id === event.form)
  if (!topic || !form || !fits(form, event.vars)) return []

  const state = (progress.topics[topic.id] ??= emptyTopic())
  const was = { known: isKnown(state), lit: state.lit }
  const factId = factOf(form, event.vars)
  const correct = event.given === event.expected
  const timed = !topic.untimed && !event.interrupted && progress.untimedLeft === 0
  const time = { total: event.totalMs, base: baseFor(progress.baseline, answerOf(form, event.vars).text), extra: form.extraSeconds * 1000 }
  const inGoal = topic.untimed || (timed && (time.total - time.base) / time.extra <= state.soft)

  const fresh = !state.facts[factId]
  const fact = (state.facts[factId] ??= { seen: 0, correct: 0, lastCorrect: true, lastIndex: progress.count, solid: false, lapses: 0, lapseDay: -1, lastDay: day, last: [] })
  // Верный и быстрый ответ на новое значит, что человек это уже знал. Если время не считалось, верим ответу.
  // Углублённые задачи нового не вводят: они о том, что уже освоено.
  if (fresh && !topic.deep && !(correct && (inGoal || !timed))) {
    progress.newToday += topic.kind === 'method' && !state.noveltyCounted ? 3 : 1
    state.noveltyCounted = true
  }
  const spaced = isSpaced(topic, progress, fact, day)
  // Верный ответ сразу после показанного решения ещё ничего не доказывает.
  if (fresh || spaced || !correct) pushKeeping(fact.last, correct, SKILL_WINDOW)
  recall(fact, { correct, inGoal, spaced, day })

  progress.count++
  fact.lastIndex = progress.count
  fact.lastDay = day
  state.answered++
  countGuess(progress, !correct && event.firstMs < GUESS_MS)
  // Ошибка в трудной задаче не повод облегчать обычные.
  if (!topic.deep) pushKeeping(progress.recent, { topic: topic.id, fact: factId, correct }, RECENT)
  pushKeeping(state.last, correct, ACCURACY_WINDOW)
  if (correct) {
    state.correctTotal++
    if (state.lastCorrectDay !== day) { state.lastCorrectDay = day; state.correctDays++ }
    if (timed) pushKeeping(state.times, time, SPEED_WINDOW * 2)
  }

  const queued = progress.weak.indexOf(topic.id)
  if (queued >= 0) progress.weak.splice(queued, 1)
  const weak = correct ? undefined : findMistake(form, event.vars, event.given)?.weak
  if (weak && progress.topics[weak]) progress.weak = Array<string>(WEAK_EXAMPLES).fill(weak)

  if (state.status === 'learning') learn(topic, state, day)
  else if (day >= state.dueDay!) review(topic, state, day, factId, correct, timed ? time : null)
  else if (!correct && state.dueDay! > day + 1) {
    // Ошибка вне срока: проверим завтра, а прежний срок запомним.
    state.pulledFrom ??= state.dueDay
    state.dueDay = day + 1
  }

  const reached: Milestone[] = []
  if (!was.known && isKnown(state)) reached.push({ topic: topic.id, reached: 'mastered' })
  if (!was.lit && state.lit) reached.push({ topic: topic.id, reached: 'lit' })
  return reached
}

function recall(fact: FactState, { correct, inGoal, spaced, day }: { correct: boolean; inGoal: boolean; spaced: boolean; day: number }): void {
  fact.seen++
  fact.lastCorrect = correct
  if (!correct) {
    fact.solid = false
    fact.lapses = Math.min(MAX_LAPSES, fact.lapses + 1)
    fact.lapseDay = day
    return
  }
  fact.correct++
  if (!inGoal) return
  if (fact.lapses === 0) fact.solid = true
  else if (spaced) {
    fact.solid = true
    if (day > fact.lapseDay) { fact.lapses--; fact.lapseDay = day }
  }
}

function countGuess(progress: Progress, guess: boolean): void {
  if (progress.untimedLeft > 0) {
    progress.untimedLeft--
    return
  }
  pushKeeping(progress.recentGuesses, guess, GUESS_WINDOW)
  if (progress.recentGuesses.filter(Boolean).length >= GUESSES_TO_HIDE_TIMER) {
    progress.untimedLeft = UNTIMED_ANSWERS
    progress.recentGuesses = []
  }
}

type Time = TopicState['times'][number]
/** Обдумывание относительно отведённого: 1 значит ровно в цель. */
const thinking = (times: Time[]): number => median(times.map((t) => (t.total - t.base) / t.extra))
/** Время относительно полной цели: так сравнимы короткие и длинные примеры. */
const tempo = (times: Time[]): number => median(times.map((t) => t.total / (t.base + t.extra)))

const share = (last: boolean[]): number => last.filter(Boolean).length / last.length

const isAccurate = ({ last }: TopicState, answers: number): boolean =>
  last.length >= answers
  && last.slice(-10).filter(Boolean).length >= ACCURACY_IN_TEN
  && share(last) >= ACCURACY_SHARE

/** У таблицы проверяется каждый пример, а у способа решения каждый вид задач: одной удачи на вид мало. */
export function isReliable(form: Form, fact: FactState | undefined): boolean {
  if (form.fact || !fact) return true
  const { last } = fact
  const right = last.filter(Boolean).length
  return (right === last.length && right >= SKILL_CLEAN) || right >= SKILL_CORRECT
    || (last.length >= SKILL_STREAK && last.slice(-SKILL_STREAK).every(Boolean))
}

const allReliable = (topic: Topic, { facts }: TopicState): boolean => topic.forms.every((form) => isReliable(form, facts[form.id]))

function learn(topic: Topic, state: TopicState, day: number): void {
  const covered = () => listFacts(topic).every((id) => state.facts[id]?.solid) && allReliable(topic, state)
  // Над такой задачей думают, и первые ошибки в ней обычны. Довольно, что каждый вид в итоге получается уверенно.
  if (topic.deep) {
    if (covered()) becomeMastered(state, day)
    return
  }
  if (topic.untimed) {
    if (isAccurate(state, ACCURACY_MIN_UNTIMED) && covered()) becomeMastered(state, day)
    return
  }
  if (!isAccurate(state, state.once ? ACCURACY_MIN_AGAIN : ACCURACY_MIN_ANSWERS) || state.times.length < SPEED_WINDOW * 2) return
  const recent = state.times.slice(-SPEED_WINDOW)
  const before = tempo(state.times.slice(0, SPEED_WINDOW))
  const stillSpeedingUp = (before - tempo(recent)) / before >= PACE_TOLERANCE
  if (stillSpeedingUp) return

  // Темп ровный, но цель не даётся: она подстраивается под человека, а не держит его на месте.
  if (thinking(recent) > state.soft && state.correctTotal >= SOFTEN_AFTER_ANSWERS && state.correctDays >= SOFTEN_AFTER_DAYS) {
    state.soft = Math.min(MAX_SOFT, thinking(recent) * 1.05)
  }
  if (thinking(recent) <= state.soft && covered()) becomeMastered(state, day)
}

function review(topic: Topic, state: TopicState, day: number, factId: string, correct: boolean, time: Time | null): void {
  if (!correct) {
    Object.assign(state, { check: null, pulledFrom: null, stage: 0, successDays: 1, dueDay: day + INTERVALS[0]!, fails: state.fails + 1, status: 'mastered', dim: state.lit })
    if (state.fails >= FAILS_TO_RELEARN) Object.assign(state, { status: 'learning', dueDay: null, fails: 0, last: [] })
    return
  }

  if (!state.check || day - state.check.day > CHECK_MAX_SPAN) state.check = { day, facts: [], times: [] }
  state.check.facts.push(factId)
  state.check.times.push(time)
  if (state.check.times.length < CHECK_LENGTH) return

  const times = state.check.times.filter((t) => t !== null)
  const pace = topic.untimed ? 0 : times.length ? thinking(times) : Infinity
  const ownGoal = Math.max(state.soft, RETURN_TOLERANCE)
  const early = state.pulledFrom !== null && day < state.pulledFrom
  Object.assign(state, { check: null, fails: 0 })
  if (early) {
    state.dueDay = Math.max(state.pulledFrom!, day + 1)
  } else {
    // Удачная проверка бывает и везением, поэтому для огонька тема и в целом должна решаться верно.
    const firm = () => (topic.deep || share(state.last) >= ACCURACY_SHARE) && allReliable(topic, state)
      && Object.keys(state.facts).length >= listFacts(topic).length * LAMP_SEEN
    if (pace <= Math.min(ownGoal, LAMP_SOFT) && ++state.successDays >= DAYS_TO_FIX && firm()) Object.assign(state, { status: 'fixed', lit: true, dim: false })
    if (pace <= ownGoal) state.stage = Math.min(state.stage + 1, state.lit ? INTERVALS.length - 1 : MAX_STAGE_UNLIT)
    state.dueDay = day + INTERVALS[state.stage]!
  }
  state.pulledFrom = null
  // Человек ускорился: цель возвращается к обычной. Судим по десяти ответам, а не по одной удачной проверке.
  if (state.times.length) state.soft = Math.max(1, Math.min(state.soft, thinking(state.times.slice(-SPEED_WINDOW)) * 1.05))
}
