import type { Page, Topic } from '../content/types'
import { isKnown } from './replay'
import type { Progress } from './types'

/** Что рассказать: история целиком, приём не из учебника или один факт. */
export interface Piece { topic: string; id: string; kind: 'story' | 'way' | 'fact'; title: string | null; pages: Page[] }

export const pieceKey = (topic: string, id: string): string => `${topic}/${id}`

/** Сама история записана в журнале как story, приёмы и факты под своими именами. */
export const storyOf = ({ id: topic, story }: Topic): Piece => ({ topic, id: 'story', kind: 'story', title: story.title, pages: story.pages })

/** Всё, что есть о теме, по порядку: история, потом приёмы вперемешку с фактами. */
export function piecesOf(topic: Topic): Piece[] {
  if (topic.deep) return []
  const { ways, facts } = topic.story
  const mixed = Array.from({ length: Math.max(ways.length, facts.length) }, (_, i): Piece[] => [
    ...ways.slice(i, i + 1).map(({ id, title, pages }): Piece => ({ topic: topic.id, id, kind: 'way', title, pages })),
    ...facts.slice(i, i + 1).map(({ id, ...page }): Piece => ({ topic: topic.id, id, kind: 'fact', title: null, pages: [page] })),
  ])
  return [storyOf(topic), ...mixed.flat()]
}

/** Истории, которые человек уже слышал, последняя сверху. К ним можно вернуться. */
export const heardStories = (topics: Topic[], progress: Progress): Piece[] =>
  [...progress.told].reverse().flatMap((key) => topics.filter((t) => key === pieceKey(t.id, 'story')).map(storyOf))

/**
 * Рассказ между примерами. Он о том, что человек только что решал, а когда там всё рассказано, о других знакомых темах.
 * О темах, до которых дело ещё не дошло, приложение молчит. Дважды одно и то же не рассказывает.
 */
export function nextPiece(topics: Topic[], progress: Progress, practised: readonly string[]): Piece | null {
  const familiar = topics.filter((t) => progress.met.includes(t.id) || isKnown(progress.topics[t.id]))
  const here = practised.flatMap((id) => familiar.filter((t) => t.id === id))
  for (const topic of [...here, ...familiar]) {
    const piece = piecesOf(topic).find(({ id }) => !progress.told.includes(pieceKey(topic.id, id)))
    if (piece) return piece
  }
  return null
}
