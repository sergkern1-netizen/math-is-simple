import type { Form, Lesson, Story, Topic } from './types'
import stories from './stories.json'
import schet from './topics/schet.json'
import stolbik from './topics/stolbik.json'
import deliteli from './topics/deliteli.json'
import drobi from './topics/drobi.json'
import mery from './topics/mery.json'
import puti from './topics/puti.json'
import stepeni from './topics/stepeni.json'
import bukvy from './topics/bukvy.json'
import figury from './topics/figury.json'
import mesta from './topics/mesta.json'
import grafiki from './topics/grafiki.json'
import ryady from './topics/ryady.json'
import ugly from './topics/ugly.json'
import chisla from './topics/chisla.json'
import vyrazheniya from './topics/vyrazheniya.json'
import uravneniya from './topics/uravneniya.json'
import krivye from './topics/krivye.json'
import treugolniki from './topics/treugolniki.json'
import okruzhnosti from './topics/okruzhnosti.json'
import sluchay from './topics/sluchay.json'
import schetLessons from './lessons/schet.json'
import stolbikLessons from './lessons/stolbik.json'
import deliteliLessons from './lessons/deliteli.json'
import drobiLessons from './lessons/drobi.json'
import meryLessons from './lessons/mery.json'
import putiLessons from './lessons/puti.json'
import stepeniLessons from './lessons/stepeni.json'
import bukvyLessons from './lessons/bukvy.json'
import figuryLessons from './lessons/figury.json'
import mestaLessons from './lessons/mesta.json'
import grafikiLessons from './lessons/grafiki.json'
import ryadyLessons from './lessons/ryady.json'
import uglyLessons from './lessons/ugly.json'
import chislaLessons from './lessons/chisla.json'
import vyrazheniyaLessons from './lessons/vyrazheniya.json'
import uravneniyaLessons from './lessons/uravneniya.json'
import krivyeLessons from './lessons/krivye.json'
import treugolnikiLessons from './lessons/treugolniki.json'
import okruzhnostiLessons from './lessons/okruzhnosti.json'
import sluchayLessons from './lessons/sluchay.json'
import schetDeep from './deep/schet.json'
import stolbikDeep from './deep/stolbik.json'
import deliteliDeep from './deep/deliteli.json'
import drobiDeep from './deep/drobi.json'
import meryDeep from './deep/mery.json'
import putiDeep from './deep/puti.json'
import stepeniDeep from './deep/stepeni.json'
import bukvyDeep from './deep/bukvy.json'
import figuryDeep from './deep/figury.json'
import mestaDeep from './deep/mesta.json'
import grafikiDeep from './deep/grafiki.json'
import ryadyDeep from './deep/ryady.json'
import uglyDeep from './deep/ugly.json'
import chislaDeep from './deep/chisla.json'
import vyrazheniyaDeep from './deep/vyrazheniya.json'
import uravneniyaDeep from './deep/uravneniya.json'
import krivyeDeep from './deep/krivye.json'
import treugolnikiDeep from './deep/treugolniki.json'
import okruzhnostiDeep from './deep/okruzhnosti.json'
import sluchayDeep from './deep/sluchay.json'

/** Темы по порядку. Новая порция математики — новый файл в topics, lessons и deep, строки здесь и история в stories.json. */
const plain = [
  ...schet, ...stolbik, ...deliteli, ...drobi, ...mery, ...puti, ...stepeni, ...bukvy, ...figury, ...mesta, ...grafiki, ...ryady,
  ...ugly, ...chisla, ...vyrazheniya, ...uravneniya, ...krivye, ...treugolniki, ...okruzhnosti, ...sluchay,
] as unknown as Topic[]

const lessons = {
  ...schetLessons, ...stolbikLessons, ...deliteliLessons, ...drobiLessons, ...meryLessons, ...putiLessons, ...stepeniLessons,
  ...bukvyLessons, ...figuryLessons, ...mestaLessons, ...grafikiLessons, ...ryadyLessons, ...uglyLessons, ...chislaLessons,
  ...vyrazheniyaLessons, ...uravneniyaLessons, ...krivyeLessons, ...treugolnikiLessons, ...okruzhnostiLessons, ...sluchayLessons,
} as unknown as Record<string, Lesson>

/** Углублённые задачи по имени темы. */
const deep = {
  ...schetDeep, ...stolbikDeep, ...deliteliDeep, ...drobiDeep, ...meryDeep, ...putiDeep, ...stepeniDeep, ...bukvyDeep,
  ...figuryDeep, ...mestaDeep, ...grafikiDeep, ...ryadyDeep, ...uglyDeep, ...chislaDeep, ...vyrazheniyaDeep, ...uravneniyaDeep,
  ...krivyeDeep, ...treugolnikiDeep, ...okruzhnostiDeep, ...sluchayDeep,
} as unknown as Record<string, Form[]>

/** Своё имя, свои повторения и свой огонёк, а картинка после ошибки та же, что у самой темы. Рассказы остаются за темой. */
const deepOf = (topic: Topic): Topic[] => (deep[topic.id]
  ? [{ ...topic, id: `${topic.id}+`, deep: true, kind: 'method', untimed: true, requires: [topic.id], story: { title: '', pages: [], ways: [], facts: [] }, forms: deep[topic.id]! }]
  : [])

const complete = plain.map((topic) => ({ ...topic, lesson: lessons[topic.id]!, story: (stories as unknown as Record<string, Story>)[topic.id]! }))
/** Все темы приложения, после них углублённые задачи к ним. */
export const topics: Topic[] = [...complete, ...complete.flatMap(deepOf)]
