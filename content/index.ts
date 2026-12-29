import type { Lesson, Topic } from './types'
import lessons from './lessons.json'
import bukvy from './topics/bukvy.json'
import drobi from './topics/drobi.json'
import figury from './topics/figury.json'
import schet from './topics/schet.json'
import stepeni from './topics/stepeni.json'

/** Все темы приложения. Новая порция математики — новый файл данных, строка здесь и знакомство в lessons.json. */
export const topics = [...schet, ...drobi, ...stepeni, ...bukvy, ...figury]
  .map((topic) => ({ ...topic, lesson: (lessons as unknown as Record<string, Lesson>)[topic.id] })) as unknown as Topic[]
