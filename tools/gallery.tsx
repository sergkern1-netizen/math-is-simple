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
import { Deep } from '../ui/deep'
import { drawings } from '../ui/drawings'
import { createFall } from '../ui/fall'
import { Home } from '../ui/home'
import { SceneArt } from '../ui/scenes'
import { LessonView } from '../ui/lesson'
import { Pad } from '../ui/pad'
import type { SolveView } from '../ui/session'
import { Solve } from '../ui/solve'
import { StoryView } from '../ui/story'
import { Library, Reader } from '../ui/reader'
import { piecesOf, storyOf } from '../engine/story'
import { loadFull } from '../content/full'

/** Где стоит камера: hop() переносит её к следующей точке, как после верного ответа. */
let point = 7
let shots = 0
const root = document.getElementById('root')!
const nothing = () => {}
const find = (id: string) => topics.find((t) => t.id === id)!
const frame = (children: ComponentChildren) => render(
  <div id="app"><main class="screen on" id="solve"><Deep point={point} scene={String(shots++)} on /><div class="bar" /><div class="strip"><i /></div>{children}</main></div>, root)

/** Знакомство. key заставляет начать его сначала. */
function lesson(id: string, scene = 0) {
  const { lesson: full } = find(id)
  render(null, root)
  frame(<LessonView lesson={{ ...full, scenes: full.scenes.slice(scene) }} again={false} onDone={nothing} />)
}

/** Страница рассказа: номер страницы истории или имя приёма или факта. */
function story(id: string, which = '0') {
  const pieces = piecesOf(find(id))
  const [name, page = '0'] = /^\d+$/.test(which) ? ['story', which] : which.split('.') as [string, string?]
  render(null, root)
  frame(<StoryView piece={pieces.find((p) => p.id === name)!} onDone={nothing} onMore={nothing} />)
  for (let i = 0; i < Number(page); i++) setTimeout(() => document.querySelector<HTMLElement>('.story .button')!.click(), 10 * (i + 1))
}

function task(id: string, formId: string, wrong = false, vars?: Vars, note?: string) {
  const topic = find(id)
  const form = topic.forms.find((f) => f.id === formId)!
  show(topic, form, vars ?? allVars(form)[Math.floor(allVars(form).length / 2)]!, wrong, note ?? form.mistakes[0]?.note)
}

function show(topic: Topic, form: Form, vars: Vars, wrong: boolean, note?: string) {
  const made = { topic: topic.id, activity: topic.activity, ...makeTaskWith(form, vars) }
  const view: SolveView = {
    phase: wrong ? 'wrong' : 'input', lesson: topic.lesson, piece: null, again: false, task: made, input: wrong ? '' : made.answer.replace('−', '-'), startedAt: 0, goalMs: null,
    untimed: topic.untimed ?? false, deep: topic.deep ?? false, tookMs: null, given: wrong ? made.answer.replace('−', '-') : null, hint: null, missed: false,
    note: note ? fill(note, vars) : null, done: 0, wide: true,
  }
  frame(<><Solve view={view} saveFailed={false} onNext={nothing} onRecall={nothing} /><Pad empty={wrong} wide onKey={nothing} /></>)
}

/** Самые длинные тексты каждого вида: сколько точек остаётся до клавиатуры и не вылезает ли что-то вбок. */
function check(least = 8) {
  const problems: string[] = []
  let seen = 0
  /** Какие задачи ужались или прокручиваются. */
  const fits: Record<string, Set<string>> = {}
  const inside = (box: DOMRect, what: string) => { if (box.left < 0 || box.right > innerWidth + 0.5) problems.push(`${what}: за краем экрана`) }
  for (const topic of topics) {
    for (const form of topic.forms) {
      const length = (v: Vars) => [form.prompt, ...form.steps].reduce((n, text) => n + fill(text, v).length, 0)
      const longest = [...allVars(form)].sort((a, b) => length(b) - length(a)).slice(0, 2)
      for (const vars of longest) {
        for (const note of [undefined, ...form.mistakes.filter((m) => !m.when || evaluate(m.when, vars)).map((m) => m.note)]) {
          for (const wrong of note ? [true] : [false]) {
            show(topic, form, vars, wrong, note)
            seen++
            const what = `${topic.id}/${form.id} ${wrong ? 'разбор' : 'пример'} «${fill(form.prompt, vars).replaceAll('\n', ' ')}»`
            const fit = document.querySelector<HTMLElement>('.exam')!.dataset.fit || '0'
            ;(fits[fit] ??= new Set()).add(`${topic.id}/${form.id}${wrong ? '' : ' пример'}`)
            const pad = document.querySelector('.pad')!.getBoundingClientRect().top
            const end = document.querySelector('.exam')!.getBoundingClientRect().bottom
            if (fit !== 'scroll' && pad - end < least - 1) problems.push(`${what}: до клавиатуры ${Math.round(pad - end)}`)
            for (const el of document.querySelectorAll('.eq>span,.tell,.fix li,.fix .why,.figure text')) {
              inside(el.getBoundingClientRect(), what)
              if (!(el instanceof SVGElement) && el.clientWidth && el.scrollWidth > el.clientWidth + 3) problems.push(`${what}: строка «${el.textContent}» шире места на ${el.scrollWidth - el.clientWidth}`)
            }
          }
        }
      }
    }
  }
  return { seen, problems, tight: [...fits['1'] ?? []], tighter: [...fits['2'] ?? []], scroll: [...fits.scroll ?? []] }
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
  for (const topic of topics.filter((t) => !t.deep)) {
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

/** Все страницы всех рассказов: помещается ли текст над кнопкой и в ширину. */
async function checkStories(least = 10) {
  const problems: string[] = []
  const rest = () => new Promise((done) => setTimeout(done, 30))
  let seen = 0
  const look = (what: string) => {
    seen++
    const parts = [...document.querySelector('.page')!.children]
    const [first, end] = [parts[0]!.getBoundingClientRect().top, parts.at(-1)!.getBoundingClientRect().bottom]
    const [top, foot] = [document.querySelector('.bar')!.getBoundingClientRect().bottom, document.querySelector('.foot-button')!.getBoundingClientRect().top]
    if (first < top || foot - end < least) problems.push(`${what}: сверху ${Math.round(first - top)}, до кнопки ${Math.round(foot - end)}`)
    for (const el of document.querySelectorAll('.page h1, .page p, .page span')) if (!(el instanceof SVGElement) && el.clientWidth && el.scrollWidth > el.clientWidth + 1) problems.push(`${what}: шире на ${el.scrollWidth - el.clientWidth}`)
    for (const el of document.querySelectorAll('.page svg text')) {
      const box = el.getBoundingClientRect()
      if (box.left < 0 || box.right > innerWidth) problems.push(`${what}: подпись «${el.textContent}» за краем`)
    }
  }
  for (const topic of topics) {
    for (const piece of piecesOf(topic)) {
      story(topic.id, piece.id)
      for (let n = 0; n < piece.pages.length; n++) {
        if (n) document.querySelector<HTMLElement>('.story .button')!.click()
        await rest()
        look(`${topic.id} ${piece.id} ${n + 1}`)
      }
    }
  }
  return { seen, problems }
}

/** Полная история и список историй: #full/frac, #library */
const full = (id: string) => render(<div id="app"><div class="layer aside"><Reader story={storyOf(find(id))} onBack={nothing} /></div></div>, root)
const library = () => render(<div id="app"><div class="layer aside"><Library open stories={topics.filter((t) => !t.deep && t.story).map(storyOf)} onOpen={nothing} onBack={nothing} /></div></div>, root)

/** Все полные истории: ничего не вылезает вбок. */
async function checkFull() {
  const problems: string[] = []
  const names = Object.keys(await loadFull())
  for (const id of names) {
    full(id)
    await new Promise((done) => setTimeout(done, 60))
    const box = document.querySelector('.long')!.getBoundingClientRect()
    for (const el of document.querySelectorAll('.long :is(h1,h2,p,p span,a)')) {
      const { right } = el.getBoundingClientRect()
      if (right > box.right - 23 || (el.clientWidth && el.scrollWidth > el.clientWidth + 1)) problems.push(`${id}: «${el.textContent!.slice(0, 40)}» за краем`)
    }
    for (const el of document.querySelectorAll('.long svg text')) {
      const { left, right } = el.getBoundingClientRect()
      if (left < 0 || right > innerWidth) problems.push(`${id}: подпись «${el.textContent}» за краем`)
    }
  }
  return { seen: names.length, problems }
}

/** Все рисунки к приёмам сразу: #drawings */
function board() {
  document.documentElement.style.cssText = document.body.style.cssText = 'overflow:auto;background:#1a0a0e'
  render(<div style="display:flex;flex-wrap:wrap;gap:14px;padding:14px">{Object.entries(drawings).map(([name, Shape]) => (
    <figure key={name} style="margin:0;width:300px"><svg class="model still-life" viewBox="0 0 335 236" style="margin:0"><Shape /></svg><figcaption style="font-size:13px">{name}</figcaption></figure>
  ))}</div>, root)
}

/** Падение в дыру кадрами: #fall, а #fall/0.3/0.6 от одной доли пути до другой */
function film(from = 0, to = 1, frames = 12) {
  document.documentElement.style.cssText = document.body.style.cssText = 'overflow:auto;background:#12060a'
  render(<div style="display:flex;flex-wrap:wrap;gap:6px"><div style="position:relative;width:390px;height:844px;transform:translateZ(0)" class="stage"><div id="app" style="position:absolute;inset:0;width:390px;height:844px"><Home view={{ line: 'Сегодня семь точек', days: 3, lamps: topics.slice(0, 9).map((t) => ({ topic: t.id, dim: false })), fresh: 0, notice: null, choices: [], stories: [] }} on activity="count" onChoose={nothing} onStart={nothing} onStories={nothing} onSettings={nothing} /><canvas id="fall" /></div></div><div id="strip" style="display:flex;flex-wrap:wrap;gap:6px;width:1160px" /></div>, root)
  setTimeout(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('#fall')!
    const fall = createFall(canvas)!
    fall.shoot()
    for (let i = 0; i < frames; i++) {
      const x = from + (to - from) * i / (frames - 1)
      fall.frame(x)
      const shot = new Image()
      shot.src = canvas.toDataURL()
      shot.title = x.toFixed(2)
      shot.style.cssText = 'width:'+(frames>8?185:285)+'px;background:#2a3a5a'
      document.querySelector('#strip')!.append(shot)
    }
    fall.hide()
  }, 3500)
}

/** Все сцены к рассказам с их надписями: #scenes, а #scenes/ship только такие */
async function theatre(only?: string) {
  const told = Object.values(await loadFull()).flatMap(({ parts }) => parts.flatMap(({ scene }) => scene ?? []))
  document.documentElement.style.cssText = document.body.style.cssText = 'overflow:auto;background:#12060a'
  const all = new Set([...topics.flatMap((topic) => piecesOf(topic).flatMap((piece) => piece.pages.flatMap((page) => page.scene ?? []))), ...told])
  const shown = [...all].filter((scene) => !only || scene.split(':')[0] === only).sort()
  render(<div style="display:flex;flex-wrap:wrap;gap:4px;padding:4px">{shown.map((scene) => (
    <figure key={scene} style="margin:0;width:190px"><SceneArt scene={scene} /><figcaption style="font-size:11px">{scene}</figcaption></figure>
  ))}</div>, root)
}

const hop = (id: string, form: string, by = 1) => { point += by; task(id, form) }

Object.assign(window, { hop, lesson, task, story, check, checkLessons, checkStories, checkFull, full, library, topics })
const [kind, id, extra] = location.hash.slice(1).split('/')
if (kind === 'sheet') sheet(id!, extra!)
else if (kind === 'drawings') board()
else if (kind === 'scenes') theatre(id)
else if (kind === 'fall') film(Number(id ?? 0), Number(extra ?? 1))
else if (kind === 'story') story(id!, extra)
else if (kind === 'full') full(id!)
else if (kind === 'library') library()
else if (kind === 'task' || kind === 'wrong') task(id!, extra!, kind === 'wrong')
else {
  lesson(id ?? 'add-sub', Number(extra ?? 0))
  if (kind === 'goal') setTimeout(() => reach(), 50)
}
