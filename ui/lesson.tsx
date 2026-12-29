import { useEffect, useRef, useState } from 'preact/hooks'
import type { Lesson, Scene } from '../content/types'
import { evaluate, fill } from '../engine/expr'
import type { Vars } from '../engine/types'
import { Formula } from './formula'
import { VIEW, type Control } from './grip'
import { models, Slider } from './models'
import { glue } from './text'

/** Столько палец стоит на месте, чтобы считать, что человек остановился именно здесь. */
const REST_MS = 450

const startOf = (scene: Scene): Vars => Object.fromEntries(Object.entries(scene.drag).map(([name, { start }]) => [name, start]))
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

/** Знакомство с темой: вопрос, картинка, которую двигают до цели, и правило, которое стало видно. */
export function LessonView({ lesson, again, onDone }: { lesson: Lesson; again: boolean; onDone: (withStory: boolean) => void }) {
  const [at, setAt] = useState(0)
  const scene = lesson.scenes[at]!
  const last = at === lesson.scenes.length - 1
  const [vars, setVars] = useState(() => startOf(scene))
  const [seen, setSeen] = useState<string | null>(null)
  // Палец уводит значение быстрее, чем экран перерисуется, поэтому проверка смотрит в ссылку.
  const now = useRef(vars)
  const change = (name: string, value: number) => {
    if (now.current[name] === value) return
    now.current = { ...now.current, [name]: value }
    setVars(now.current)
  }
  const check = () => {
    if (seen === null && evaluate(scene.goal, now.current)) setSeen(fill(scene.seen, now.current))
  }
  useEffect(() => {
    const timer = setTimeout(check, REST_MS)
    return () => clearTimeout(timer)
  }, [vars])

  const next = () => {
    // После правила идёт история, а вернувшимся от ошибки нужен их пример.
    if (last) return onDone(!again)
    const following = lesson.scenes[at + 1]!
    now.current = startOf(following)
    setAt(at + 1)
    setVars(now.current)
    setSeen(null)
  }

  const given = (values: Vars) => Object.fromEntries(Object.entries(scene.with).map(([name, text]) => [name, evaluate(text, values)]))
  const hold = Object.fromEntries(Object.entries(scene.drag).map(([name, { on, from, to }]): [string, Control] => [on, {
    label: scene.say, now: vars[name]!, from, to,
    // Ручка тянет готовый размер, а меняется число, из которого он сложен: ищем ближайшее.
    pull: (target) => {
      const miss = (value: number) => Math.abs((on === 'slider' ? value : evaluate(scene.with[on]!, { ...now.current, [name]: value })) - target)
      change(name, range(from, to).reduce((best, value) => (miss(value) < miss(best) ? value : best)))
    },
    step: (by) => change(name, Math.min(to, Math.max(from, now.current[name]! + by))),
  }]))
  const Model = models[scene.kind]

  return (
    <div class="lesson">
      <h1><Formula text={glue(lesson.hook)} /></h1>
      <svg class="model" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} key={at}>
        <Model v={given(vars)} hold={hold} names={Object.fromEntries(Object.entries(scene.names ?? {}).map(([name, text]) => [name, fill(text, vars)]))} {...(scene.draw && { draw: scene.draw })} onRest={check} />
        {hold.slider && <Slider control={hold.slider} onRest={check} />}
      </svg>
      <p class="live"><Formula text={fill(scene.live, vars)} /></p>
      <div class="told" aria-live="polite">
        <p class={seen === null ? '' : 'seen'} key={`${at}${seen === null}`}><Formula text={glue(seen ?? fill(scene.say, vars))} /></p>
        {seen !== null && last && <p class="rule"><Formula text={glue(lesson.rule)} /></p>}
      </div>
      <div class="foot-button">
        {seen !== null ? <button class="button" onClick={next}>{last && again ? 'К примеру' : 'Дальше'}</button>
          : <button class="button bare" onClick={() => onDone(false)}>{again ? 'К примеру' : 'Уже знаю'}</button>}
      </div>
    </div>
  )
}
