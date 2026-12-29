import type { Fact, Story, Topic } from '../content/types'
import { isKnown } from './replay'
import type { Progress } from './types'

/** Что рассказать: история целиком или один факт. */
export interface Piece { topic: string; id: string; story: Story | null; fact: Fact | null }

/** Под таким именем в журнале записана сама история, факты записаны под своими. */
const STORY = 'story'

export const pieceKey = (topic: string, id: string): string => `${topic}/${id}`

export const storyOf = (topic: Topic): Piece => ({ topic: topic.id, id: STORY, story: topic.story, fact: null })

/** Следующее ещё не рассказанное по теме: сначала история, потом факты. */
function untold(topic: Topic, progress: Progress): Piece | null {
  const isNew = (id: string) => !progress.told.includes(pieceKey(topic.id, id))
  if (isNew(STORY)) return storyOf(topic)
  const fact = topic.story.facts.find((f) => isNew(f.id))
  return fact ? { topic: topic.id, id: fact.id, story: null, fact } : null
}

/**
 * Рассказ между примерами. Он о том, что человек только что решал, а когда там всё рассказано, о других знакомых темах.
 * О темах, до которых дело ещё не дошло, приложение молчит. Дважды одно и то же не рассказывает.
 */
export function nextPiece(topics: Topic[], progress: Progress, practised: readonly string[]): Piece | null {
  const familiar = topics.filter((t) => progress.met.includes(t.id) || isKnown(progress.topics[t.id]))
  const here = practised.flatMap((id) => familiar.filter((t) => t.id === id))
  for (const topic of [...here, ...familiar]) {
    const piece = untold(topic, progress)
    if (piece) return piece
  }
  return null
}
