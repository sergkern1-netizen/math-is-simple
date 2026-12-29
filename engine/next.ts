import type { Activity, Topic } from '../content/types'
import { factsOf, makeTask, type Fact } from './generate'
import { isKnown, isOpen, isReliable, isSpaced } from './replay'
import { pick, pickWeighted, type Rng } from './rng'
import type { FactState, Progress, Task } from './types'

const NEW_PER_DAY = 7
/** Столько других примеров проходит, прежде чем факт появится снова. */
const GAP = 3
const TOO_HARD = 0.78
const TOO_EASY = 0.92
const JUDGE_AFTER = 10
/** Доля примеров из уже освоенного вперемешку с новым. */
const MIX = 0.25
/** Пока столько фактов ещё шатается, новый не добавляется. */
const MAX_SHAKY = 4
/** Если накопилось больше тем на повторение, часть примеров всё равно отдаётся новому. */
const DUE_CROWD = 5
/** Чем больше ответов уже ушло на тему, тем чаще очередь уступается соседней. */
const PATIENCE = 60
/** Столько тем осваивается одновременно. Следующая ждёт, чтобы знакомства не шли одно за другим. */
const MAX_LEARNING = 2
/** Набор углублённых задач сверх этого один, и попадается он реже нового. */
const MAX_DEEP = 1
const DEEP_SHARE = 0.6

export function nextTask(topics: Topic[], progress: Progress, today: number, rng: Rng, activity: Activity = 'count'): Task {
  const chosen = topics.filter((t) => t.activity === activity)
  // Занятие, в котором ещё ничего не открыто, заменяется счётом. Освоенное остаётся доступным, даже если его предпосылка подзабылась.
  const mine = chosen.some((t) => isOpen(t, progress) || isKnown(progress.topics[t.id])) ? chosen : topics.filter((t) => t.activity === 'count')
  const day = progress.lastDay - today === 1 ? progress.lastDay : today
  const accuracy = progress.recent.filter((r) => r.correct).length / progress.recent.length
  const judged = progress.recent.length >= JUDGE_AFTER
  const struggling = judged && accuracy < TOO_HARD
  const strong = judged && accuracy > TOO_EASY
  const mayBeNew = !struggling && (day === progress.lastDay ? progress.newToday : 0) < NEW_PER_DAY

  const stateOf = (topic: Topic) => progress.topics[topic.id]
  const factsIn = (topic: Topic): Record<string, FactState> => stateOf(topic)?.facts ?? {}
  /** Давно ли встречался. Из подтверждённого тестом ещё ничего не встречалось. */
  const age = (state: FactState | undefined) => (state ? progress.count - state.lastIndex : Infinity)
  const task = (topic: Topic, fact: Fact): Task => makeTask(topic, pick(rng, fact.forms), rng, fact.id)
  /** Первый непустой список: правила отдыха отступают, если больше показать нечего. */
  const firstFilled = <T>(...lists: T[][]): T[] => lists.find((list) => list.length) ?? []

  /** Знакомый факт темы: чаще те, где ошибались или медлили. */
  const familiar = (topic: Topic): Task | null => {
    const states = factsIn(topic)
    const seen = factsOf(topic).filter((f) => states[f.id] || stateOf(topic)?.placed)
    if (!seen.length) return null
    // Исправленная ошибка ждёт дольше: вспомнить её нужно, а не повторить только что увиденное.
    // Ждёт и вид, который ещё не доказан: повтор раньше срока ничего не доказывает и только отодвигает настоящую проверку.
    // Кому пока трудно, тому виды не разводят: ему нужнее повторить, чем доказать.
    const waiting = (f: Fact) => {
      const s = states[f.id]
      return s !== undefined && s.lastCorrect && ((!s.solid && s.lapses > 0) || (!struggling && !isReliable(f.forms[0]!, s))) && !isSpaced(topic, progress, s, day)
    }
    let pool = firstFilled(
      seen.filter((f) => age(states[f.id]) >= GAP && !waiting(f)),
      seen.filter((f) => age(states[f.id]) >= 1 && !waiting(f)),
      // Ждут все: берём тот, что ждёт дольше других.
      [...seen].sort((a, b) => age(states[b.id]) - age(states[a.id])).slice(0, 1),
    )
    if ((struggling || strong) && rng() < 0.6) {
      const wanted = (struggling ? Math.min : Math.max)(...pool.map((f) => f.tier))
      pool = pool.filter((f) => f.tier === wanted)
    }
    return task(topic, pickWeighted(rng, pool, (f) => {
      const s = states[f.id]
      return s === undefined ? 1 : 1 + 2 * s.lapses + (s.lastCorrect ? 0 : 3) + (s.solid ? 0 : 2) + (isReliable(f.forms[0]!, s) ? 0 : 2)
    }))
  }

  /** Факт для проверки при возвращении: сначала те, что подводили, потом давно не виденные. */
  const forReview = (topic: Topic): Task => {
    const states = factsIn(topic)
    const asked = stateOf(topic)!.check?.facts ?? []
    const seen = factsOf(topic).filter((f) => states[f.id])
    const spaced = seen.filter((f) => !asked.includes(f.id) && isSpaced(topic, progress, states[f.id]!, day))
    // Тему подтвердил стартовый тест или её содержание сменилось: спрашиваем то, чего человек здесь ещё не решал.
    const unseen = factsOf(topic).filter((f) => !states[f.id])
    if (unseen.length && (!spaced.length || stateOf(topic)!.placed)) return task(topic, pick(rng, unseen))
    const pool = firstFilled(
      spaced,
      seen.filter((f) => !asked.includes(f.id)),
      seen.filter((f) => age(states[f.id]) >= 1),
      seen,
    )
    const worst = Math.max(...pool.map((f) => states[f.id]!.lapses))
    if (worst > 0) return task(topic, pick(rng, pool.filter((f) => states[f.id]!.lapses === worst)))
    const oldest = [...pool].sort((a, b) => states[a.id]!.lastIndex - states[b.id]!.lastIndex)
    return task(topic, pick(rng, oldest.slice(0, Math.ceil(oldest.length / 2))))
  }

  /** Тема, которую сейчас учим: новый факт, если есть место, иначе знакомый. */
  const learning = (topic: Topic): Task | null => {
    const states = factsIn(topic)
    const unseen = factsOf(topic).filter((f) => !states[f.id])
    const shaky = Object.values(states).filter((s) => !s.lastCorrect || (!s.solid && s.correct < 3)).length
    if (unseen.length && (topic.deep ? !struggling : mayBeNew) && shaky < MAX_SHAKY && (!Object.keys(states).length || rng() < 0.7)) {
      return task(topic, pick(rng, unseen.filter((f) => f.tier === unseen[0]!.tier)))
    }
    return familiar(topic)
  }

  const known = mine.filter((t) => isKnown(stateOf(t)))
  const hasUnseen = (topic: Topic) => !stateOf(topic)?.placed && factsOf(topic).some((f) => !factsIn(topic)[f.id])
  const isBegun = (topic: Topic) => Object.keys(factsIn(topic)).length > 0
  // Тема, которая долго не даётся, места не занимает: пусть рядом будет что-то ещё.
  // И подзабытая не занимает: её вспоминают рядом с новым, а не вместо него.
  const taking = mine.filter((t) => isBegun(t) && !isKnown(stateOf(t)) && !stateOf(t)!.once && stateOf(t)!.answered < PATIENCE)
  const learningNow = taking.filter((t) => !t.deep).length
  const deepBegun = taking.length - learningNow
  const current = mine.filter((t) => !t.deep && isOpen(t, progress)
    && (isKnown(stateOf(t)) ? mayBeNew && hasUnseen(t) : isBegun(t) || learningNow < MAX_LEARNING))
  // Углублённые задачи идут рядом с новым. Пока обычное не даётся, их нет.
  const deep = struggling ? [] : mine.filter((t) => t.deep && isOpen(t, progress) && !isKnown(stateOf(t)))
  current.push(...deep.filter(isBegun))
  const waiting = deep.filter((t) => !isBegun(t))
  if (deepBegun < MAX_DEEP && waiting.length) current.push(pick(rng, waiting))
  const somethingCurrent = (): Task | null => {
    let left = current
    while (left.length) {
      const topic = pickWeighted(rng, left, (t) => (t.deep ? DEEP_SHARE : 1) * PATIENCE / (PATIENCE + (stateOf(t)?.answered ?? 0)))
      const found = learning(topic)
      if (found) return found
      left = left.filter((t) => t !== topic)
    }
    return null
  }

  // 1. Недавняя ошибка возвращается через три других примера.
  for (const topic of mine) {
    for (const fact of factsOf(topic)) {
      const state = factsIn(topic)[fact.id]
      if (state && !state.lastCorrect && age(state) >= GAP && age(state) <= GAP * 4) return task(topic, fact)
    }
  }

  // 2. Пора повторить: одна из трёх самых просроченных тем, чтобы они перемешивались.
  const due = known.filter((t) => stateOf(t)!.dueDay! <= day).sort((a, b) => stateOf(a)!.dueDay! - stateOf(b)!.dueDay!)
  if (due.length > DUE_CROWD && rng() < MIX) {
    const found = somethingCurrent()
    if (found) return found
  }
  // Проверку, начатую в прошлый раз, сначала заканчиваем.
  const begun = due.find((t) => (stateOf(t)!.check?.day ?? day) < day)
  if (due.length) return forReview(begun ?? pick(rng, due.slice(0, 3)))

  // 3. Слабая предпосылка, на которую указала ошибка.
  const weak = mine.find((t) => progress.weak.includes(t.id))
  const support = weak && familiar(weak)
  if (support) return support

  // 4. Новое, вперемешку с освоенным. 5. Свободная практика.
  const practice = () => (known.length ? familiar(pick(rng, known)) : null)
  const found = (rng() < MIX ? practice() : null) ?? somethingCurrent() ?? practice()
  if (found) return found

  // Сюда можно попасть только на пустом журнале при исчерпанной норме или после смены содержания.
  const first = mine.find((t) => isOpen(t, progress)) ?? mine[0]!
  return task(first, factsOf(first)[0]!)
}
