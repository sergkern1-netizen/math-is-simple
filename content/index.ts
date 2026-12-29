import type { Form, Lesson, Story, Topic } from './types'
import lessons from './lessons.json'
import stories from './stories.json'
import bukvy from './topics/bukvy.json'
import deliteli from './topics/deliteli.json'
import drobi from './topics/drobi.json'
import figury from './topics/figury.json'
import grafiki from './topics/grafiki.json'
import mery from './topics/mery.json'
import mesta from './topics/mesta.json'
import puti from './topics/puti.json'
import ryady from './topics/ryady.json'
import schet from './topics/schet.json'
import stepeni from './topics/stepeni.json'
import stolbik from './topics/stolbik.json'
import ugly from './topics/ugly.json'
import bukvyDeep from './deep/bukvy.json'
import deliteliDeep from './deep/deliteli.json'
import drobiDeep from './deep/drobi.json'
import figuryDeep from './deep/figury.json'
import grafikiDeep from './deep/grafiki.json'
import meryDeep from './deep/mery.json'
import mestaDeep from './deep/mesta.json'
import putiDeep from './deep/puti.json'
import ryadyDeep from './deep/ryady.json'
import schetDeep from './deep/schet.json'
import stepeniDeep from './deep/stepeni.json'
import stolbikDeep from './deep/stolbik.json'
import uglyDeep from './deep/ugly.json'

/** Темы по порядку. Новая порция математики — новый файл данных, строка здесь, знакомство в lessons.json и история в stories.json. */
const plain = [...schet, ...stolbik, ...deliteli, ...drobi, ...mery, ...puti, ...stepeni, ...bukvy, ...figury, ...mesta, ...grafiki, ...ryady, ...ugly]
  .map((topic) => ({
    ...topic,
    lesson: (lessons as unknown as Record<string, Lesson>)[topic.id],
    story: (stories as unknown as Record<string, Story>)[topic.id],
  })) as unknown as Topic[]

/** Углублённые задачи по имени темы. */
const deep = {
  ...schetDeep, ...stolbikDeep, ...deliteliDeep, ...drobiDeep, ...meryDeep, ...putiDeep, ...stepeniDeep,
  ...bukvyDeep, ...figuryDeep, ...mestaDeep, ...grafikiDeep, ...ryadyDeep, ...uglyDeep,
} as unknown as Record<string, Form[]>

/** Своё имя, свои повторения и свой огонёк, а картинка после ошибки та же, что у самой темы. Рассказы остаются за темой. */
const deepOf = (topic: Topic): Topic[] => (deep[topic.id]
  ? [{ ...topic, id: `${topic.id}+`, deep: true, kind: 'method', untimed: true, requires: [topic.id], story: { title: '', pages: [], ways: [], facts: [] }, forms: deep[topic.id]! }]
  : [])

/** Все темы приложения, после них углублённые задачи к ним. */
export const topics: Topic[] = [...plain, ...plain.flatMap(deepOf)]
