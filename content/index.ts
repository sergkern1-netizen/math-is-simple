import type { Lesson, Story, Topic } from './types'
import lessons from './lessons.json'
import stories from './stories.json'
import bukvy from './topics/bukvy.json'
import drobi from './topics/drobi.json'
import figury from './topics/figury.json'
import grafiki from './topics/grafiki.json'
import ryady from './topics/ryady.json'
import schet from './topics/schet.json'
import stepeni from './topics/stepeni.json'
import ugly from './topics/ugly.json'

/** Все темы приложения. Новая порция математики — новый файл данных, строка здесь, знакомство в lessons.json и история в stories.json. */
export const topics = [...schet, ...drobi, ...stepeni, ...bukvy, ...figury, ...grafiki, ...ryady, ...ugly]
  .map((topic) => ({
    ...topic,
    lesson: (lessons as unknown as Record<string, Lesson>)[topic.id],
    story: (stories as unknown as Record<string, Story>)[topic.id],
  })) as unknown as Topic[]
