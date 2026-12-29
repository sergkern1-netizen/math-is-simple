import type { Lesson, Story, Topic } from './types'
import lessons from './lessons.json'
import stories from './stories.json'
import bukvy from './topics/bukvy.json'
import drobi from './topics/drobi.json'
import figury from './topics/figury.json'
import schet from './topics/schet.json'
import stepeni from './topics/stepeni.json'

/** Все темы приложения. Новая порция математики — новый файл данных, строка здесь, знакомство в lessons.json и история в stories.json. */
export const topics = [...schet, ...drobi, ...stepeni, ...bukvy, ...figury]
  .map((topic) => ({
    ...topic,
    lesson: (lessons as unknown as Record<string, Lesson>)[topic.id],
    story: (stories as unknown as Record<string, Story>)[topic.id],
  })) as unknown as Topic[]
