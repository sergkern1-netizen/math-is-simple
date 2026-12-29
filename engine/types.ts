import type { Activity, Figure } from '../content/types'

export type Vars = Record<string, number>

/** Один ответ человека. Из таких записей вычисляется всё остальное. */
export interface AnswerEvent {
  type: 'answer'
  /** Момент ответа, миллисекунды. */
  at: number
  /** Номер дня по местному времени. */
  day: number
  topic: string
  form: string
  vars: Vars
  expected: number
  given: number
  /** До первого нажатия. */
  firstMs: number
  /** До «OK», включая набор. */
  totalMs: number
  /** Приложение сворачивали во время примера: время не считается. */
  interrupted: boolean
}

/** Замер скорости набора готового числа. */
export interface BaselineEvent {
  type: 'baseline'
  at: number
  day: number
  shown: string
  firstMs: number
  totalMs: number
}

/** Отметка о достигнутом. Нужна, чтобы новое содержание или новые правила ничего не отняли. */
export interface MilestoneEvent {
  type: 'milestone'
  at: number
  day: number
  topic: string
  reached: 'mastered' | 'lit'
  /** Тему подтвердил стартовый тест, а не занятия: проверить её на деле в этот день. */
  dueDay?: number
}

/** Ответ в стартовом тесте. На освоение тем сам по себе не влияет. */
export interface ProbeEvent {
  type: 'probe'
  at: number
  day: number
  topic: string
  form: string
  vars: Vars
  expected: number
  /** null: «Не знаю». */
  given: number | null
  /** Уложился ли в разумное время. */
  quick: boolean
}

/** Знакомство с темой пройдено. */
export interface LessonEvent {
  type: 'lesson'
  at: number
  day: number
  topic: string
}

/** Рассказана история темы или один факт. */
export interface ToldEvent {
  type: 'told'
  at: number
  day: number
  topic: string
  /** story или имя факта. */
  piece: string
}

/** Стартовый тест закончен или пропущен. */
export interface PlacementEvent {
  type: 'placement'
  at: number
  day: number
}

export type Milestone = Pick<MilestoneEvent, 'topic' | 'reached'>
export type LogEvent = AnswerEvent | BaselineEvent | MilestoneEvent | LessonEvent | ToldEvent | ProbeEvent | PlacementEvent

export interface Task {
  topic: string
  form: string
  fact: string
  activity: Activity
  vars: Vars
  prompt: string
  expected: number
  /** Ответ так, как его пишут: «3/4», «0,35». */
  answer: string
  steps: string[]
  figure?: Drawing
}

/** Чертёж с подставленными числами. */
export interface Drawing {
  kind: Figure['kind']
  size: Record<string, number>
  labels: Record<string, string>
  draw?: string
}

export interface Baseline {
  /** Замеры по длине ответа: сколько знаков, какие времена. */
  samples: Record<number, number[]>
}

export interface FactState {
  seen: number
  correct: number
  lastCorrect: boolean
  /** Порядковый номер последнего ответа на этот факт. */
  lastIndex: number
  /** Решён верно и в пределах цели. После ошибки снова становится твёрдым, только если вспомнился спустя другие примеры. */
  solid: boolean
  /** Сколько за фактом числится ошибок, от 0 до 3. Списываются по одной в день удачным ответом. */
  lapses: number
  /** День последней ошибки или последнего списания. */
  lapseDay: number
  /** День последней встречи. */
  lastDay: number
  /** Последние ответы, не больше пяти. Верный ответ сразу после разбора сюда не попадает. */
  last: boolean[]
}

interface Timed {
  total: number
  base: number
  extra: number
}

export interface TopicState {
  status: 'learning' | 'mastered' | 'fixed'
  /** Огонёк у чёрной дыры: зажигается один раз и больше не гаснет. */
  lit: boolean
  /** Тема была закреплена, но подзабылась. */
  dim: boolean
  stage: number
  dueDay: number | null
  successDays: number
  /** Неудачные проверки подряд. */
  fails: number
  /** Во сколько раз смягчена надбавка ко времени, от 1 до 4. */
  soft: number
  /** Сколько всего ответов дано по теме. */
  answered: number
  /** Тема была освоена хотя бы однажды, даже если потом подзабылась. */
  once: boolean
  /** Тему подтвердил стартовый тест: её задания ещё не встречались, но новыми не считаются. */
  placed: boolean
  /** Новизна темы уже посчитана в дневную норму. */
  noveltyCounted: boolean
  facts: Record<string, FactState>
  /** Последние ответы, верно или нет, не больше тридцати. */
  last: boolean[]
  /** Времена последних верных ответов, не больше двадцати. */
  times: Timed[]
  correctTotal: number
  correctDays: number
  lastCorrectDay: number
  /** Идущая проверка при возвращении. time равно null, если время не считалось. */
  check: { day: number; facts: string[]; times: (Timed | null)[] } | null
  /** Прежний срок, если ошибка в свободной практике перенесла проверку ближе. */
  pulledFrom: number | null
}

export interface Progress {
  topics: Record<string, TopicState>
  baseline: Baseline
  /** Сколько ответов дано всего. */
  count: number
  lastDay: number
  /** Дни занятий по возрастанию. */
  days: number[]
  /** Сколько разных дней были занятия. */
  activeDays: number
  /** Нового за последний день, в фактах. */
  newToday: number
  /** Сколько ближайших ответов идут без таймера. */
  untimedLeft: number
  recentGuesses: boolean[]
  /** Последние ответы по всем темам, не больше двадцати. */
  recent: { topic: string; fact: string; correct: boolean }[]
  /** Темы, с которыми человек уже познакомился. */
  met: string[]
  /** Уже рассказанные истории и факты: «тема/имя». */
  told: string[]
  /** Темы, которые стоит подкрепить после ошибки. */
  weak: string[]
}
