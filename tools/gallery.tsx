/**
 * Служебная страница для разработки: любой экран сразу, без прохождения занятий. В приложение не входит.
 * npm run gallery, потом в консоли: lesson('frac', 1), task('linear', 'both-sides', true), check().
 */
import { render, type ComponentChildren } from 'preact'
import { topics } from '../content'
import type { Form, Topic } from '../content/types'
import { evaluate, fill } from '../engine/expr'
import { allVars, makeTaskWith } from '../engine/generate'
import type { Vars } from '../engine/types'
import '../design/fonts/fonts.css'
import '../design/tokens.css'
import '../ui/app.css'
import { LessonView } from '../ui/lesson'
import { Pad } from '../ui/pad'
import type { SolveView } from '../ui/session'
import { Solve } from '../ui/solve'

const root = document.getElementById('root')!
const nothing = () => {}
const find = (id: string) => topics.find((t) => t.id === id)!
const frame = (children: ComponentChildren) => render(
  <div id="app"><main class="screen on" id="solve"><div class="bar" /><div class="strip"><i /></div>{children}</main></div>, root)

/** Знакомство. key заставляет начать его сначала. */
function lesson(id: string, scene = 0) {
  const { lesson: full } = find(id)
  render(null, root)
  frame(<LessonView lesson={{ ...full, scenes: full.scenes.slice(scene) }} again={false} onDone={nothing} />)
}

function task(id: string, formId: string, wrong = false, vars?: Vars, note?: string) {
  const topic = find(id)
  const form = topic.forms.find((f) => f.id === formId)!
  show(topic, form, vars ?? allVars(form)[Math.floor(allVars(form).length / 2)]!, wrong, note ?? form.mistakes[0]?.note)
}

function show(topic: Topic, form: Form, vars: Vars, wrong: boolean, note?: string) {
  const made = { topic: topic.id, activity: topic.activity, ...makeTaskWith(form, vars) }
  const view: SolveView = {
    phase: wrong ? 'wrong' : 'input', lesson: topic.lesson, again: false, task: made, input: wrong ? '' : made.answer.replace('−', '-'), startedAt: 0, goalMs: null,
    untimed: topic.untimed ?? false, tookMs: null, given: wrong ? made.answer.replace('−', '-') : null, hint: null, missed: false,
    note: note ? fill(note, vars) : null, done: 0, wide: true,
  }
  frame(<><Solve view={view} saveFailed={false} onNext={nothing} onRecall={nothing} /><Pad empty={wrong} wide onKey={nothing} /></>)
}

/** Самые длинные тексты каждого вида: сколько точек остаётся до клавиатуры и не вылезает ли что-то вбок. */
function check(least = 8) {
  const problems: string[] = []
  let seen = 0
  const inside = (box: DOMRect, what: string) => { if (box.left < 0 || box.right > innerWidth + 0.5) problems.push(`${what}: за краем экрана`) }
  for (const topic of topics) {
    for (const form of topic.forms) {
      const length = (v: Vars) => [form.prompt, ...form.steps].reduce((n, text) => n + fill(text, v).length, 0)
      const longest = [...allVars(form)].sort((a, b) => length(b) - length(a)).slice(0, 2)
      for (const vars of longest) {
        for (const note of [undefined, ...form.mistakes.map((m) => m.note)]) {
          for (const wrong of note ? [true] : [false]) {
            show(topic, form, vars, wrong, note)
            seen++
            const what = `${topic.id}/${form.id} ${wrong ? 'разбор' : 'пример'} «${fill(form.prompt, vars).replace('\n', ' ')}»`
            const pad = document.querySelector('.pad')!.getBoundingClientRect().top
            const end = document.querySelector('.exam')!.getBoundingClientRect().bottom
            if (pad - end < least) problems.push(`${what}: до клавиатуры ${Math.round(pad - end)}`)
            for (const el of document.querySelectorAll('.eq>span,.tell,.fix li,.fix .why,.figure text')) {
              inside(el.getBoundingClientRect(), what)
              if (el.clientWidth && el.scrollWidth > el.clientWidth + 3) problems.push(`${what}: строка шире места на ${el.scrollWidth - el.clientWidth}`)
            }
          }
        }
      }
    }
  }
  return { seen, problems }
}

/** Много экранов рядом: #sheet/375x667/frac.0,frac.1,task:linear.brackets */
function sheet(size: string, list: string) {
  const [w, h] = size.split('x').map(Number)
  document.documentElement.style.cssText = document.body.style.cssText = 'overflow:auto;background:#333'
  render(<div style="display:flex;flex-wrap:wrap;gap:10px;padding:10px">{list.split(',').map((one) => {
    const [kind, rest] = one.includes(':') ? one.split(':') as [string, string] : ['lesson', one]
    return <iframe key={one} src={`?${one}#${kind}/${rest!.replace('.', '/')}`} width={w} height={h} style="border:0" />
  })}</div>, root)
}

/** Доводит картинку до цели так же, как это сделал бы человек: стрелками. */
function reach(id = location.hash.split('/')[1]!, n = Number(location.hash.split('/')[2] ?? 0)) {
  const scene = find(id).lesson.scenes[n]!
  const names = Object.keys(scene.drag)
  const sets = names.reduce<Vars[]>((all, name) => all.flatMap((v) => Array.from({ length: scene.drag[name]!.to - scene.drag[name]!.from + 1 }, (_, i) => ({ ...v, [name]: scene.drag[name]!.from + i }))), [{}])
  const goal = sets.find((v) => evaluate(scene.goal, v))!
  const grips = document.querySelectorAll('.grip')
  names.forEach((name, i) => {
    const away = goal[name]! - scene.drag[name]!.start
    // У ручки с двумя размерами второй меняется стрелками вверх и вниз.
    const key = grips.length === 1 && i === 1 ? (away > 0 ? 'ArrowDown' : 'ArrowUp') : away > 0 ? 'ArrowRight' : 'ArrowLeft'
    for (let n = 0; n < Math.abs(away); n++) grips[Math.min(i, grips.length - 1)]!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  })
}

/** Все картинки знакомств: доходят ли до цели, помещаются ли тексты над кнопкой и в ширину. */
async function checkLessons(least = 12) {
  const problems: string[] = []
  const rest = () => new Promise((done) => setTimeout(done, 40))
  let seen = 0
  for (const topic of topics) {
    for (let n = 0; n < topic.lesson.scenes.length; n++) {
      lesson(topic.id, n)
      await rest()
      for (const stage of ['начало', 'цель']) {
        if (stage === 'цель') { reach(topic.id, n); await rest() }
        seen++
        const what = `${topic.id} ${n + 1} ${stage}`
        const buttons = [...document.querySelectorAll<HTMLElement>('.lesson .button')]
        const main = buttons.find((b) => /Дальше|К примерам/.test(b.textContent!))
        if (stage === 'цель' && !main) problems.push(`${what}: цель не засчитана`)
        const texts = [...document.querySelectorAll<HTMLElement>('.lesson h1, .lesson p, .lesson .live')]
        const bottom = Math.max(...texts.map((el) => el.getBoundingClientRect().bottom))
        const top = Math.min(...buttons.map((b) => b.getBoundingClientRect().top))
        if (top - bottom < least) problems.push(`${what}: до кнопки ${Math.round(top - bottom)}`)
        for (const el of texts) if (el.scrollWidth > el.clientWidth + 1) problems.push(`${what}: шире на ${el.scrollWidth - el.clientWidth}`)
        for (const el of document.querySelectorAll('.lesson svg text')) {
          const box = el.getBoundingClientRect()
          if (box.left < 0 || box.right > innerWidth) problems.push(`${what}: подпись «${el.textContent}» за краем`)
        }
      }
    }
  }
  return { seen, problems }
}

Object.assign(window, { lesson, task, check, checkLessons, topics })
const [kind, id, extra] = location.hash.slice(1).split('/')
if (kind === 'sheet') sheet(id!, extra!)
else if (kind === 'task' || kind === 'wrong') task(id!, extra!, kind === 'wrong')
else {
  lesson(id ?? 'add-sub', Number(extra ?? 0))
  if (kind === 'goal') setTimeout(() => reach(), 50)
}
