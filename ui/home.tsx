import { useEffect, useLayoutEffect, useRef } from 'preact/hooks'
import type { Activity } from '../content/types'
import type { Piece } from '../engine/story'
import far from '../design/nebula/far.webp'
import hole from '../design/nebula/hole.webp'
import { Formula } from './formula'
import { Book, Go, Sliders } from './icons'
import { prepareFall } from './motion'
import { arrive, drawLamps, lampSpots, settle } from './sky'
import { daysText, glue } from './text'

export interface HomeView {
  /** Фраза о себе, если есть что сказать. */
  line: string | null
  days: number | null
  lamps: { topic: string; dim: boolean }[]
  /** Сколько последних огоньков загорелось в этом подходе. */
  fresh: number
  /** Просьба сохранить копию. */
  notice: string | null
  /** Чем можно заняться. Выбор появляется, когда есть из чего. */
  choices: Activity[]
  /** Истории, которые уже можно перечитать. */
  stories: Piece[]
}

/** Насколько слои расходятся, когда небо ведут пальцем. */
const REACH = 26
/** После такого перерыва возвращение в приложение снова начинается с прилёта. */
const AWAY_MS = 5 * 60_000
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const NAMES: Record<Activity, string> = { count: 'Счёт', figures: 'Фигуры' }

export function Home({ view, on, activity, onChoose, onStart, onStories, onSettings }: {
  view: HomeView
  on: boolean
  activity: Activity
  onChoose: (activity: Activity) => void
  onStart: () => void
  onStories: () => void
  onSettings: () => void
}) {
  const scene = useRef<HTMLDivElement>(null)
  const lights = useRef<HTMLCanvasElement>(null)
  const { lamps, fresh } = view
  const old = lamps.slice(0, lamps.length - fresh)

  useLayoutEffect(() => {
    if (!scene.current || !lights.current || !on) return
    const place = scene.current.getBoundingClientRect()
    const app = document.querySelector('#app')!.getBoundingClientRect()
    const bar = document.querySelector('#home .bar')!.getBoundingClientRect()
    const zoom = place.width / 480
    drawLamps(lights.current, old)
    settle((x, y) => {
      const left = place.left + x * zoom - app.left
      return place.top + y * zoom < bar.bottom && (left < 210 || left > app.width - (view.stories.length ? 126 : 70))
    })
  }, [on, view])

  useEffect(() => {
    if (!on || still()) return
    const soon = setTimeout(prepareFall, 900)
    return () => clearTimeout(soon)
  }, [on])

  // Прилёт: при открытии приложения и после долгого перерыва.
  const landed = useRef(false)
  useEffect(() => {
    if (!on || still()) return
    if (!landed.current) {
      landed.current = true
      void arrive()
    }
    let left = 0
    const back = () => {
      if (document.hidden) left = Date.now()
      else if (left && Date.now() - left > AWAY_MS) void arrive()
    }
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [on])

  const lean = (x: number, y: number) => {
    scene.current!.style.setProperty('--dx', `${x}px`)
    scene.current!.style.setProperty('--dy', `${y}px`)
  }
  const from = useRef<{ x: number; y: number } | null>(null)
  const soft = (n: number) => REACH * Math.tanh(n / 120)

  return (
    <main class={`screen ${on ? 'on' : ''}`} id="home">
      <div class="bar">
        <div class="streak">{view.days !== null && daysText(view.days)}</div>
        {view.stories.length > 0 && <button class="round glass" aria-label="Истории" onClick={onStories}><Book /></button>}
        <button class="round glass" aria-label="Настройки" onClick={onSettings}><Sliders /></button>
      </div>
      <div
        class="sky" onPointerDown={(e) => { from.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerMove={(e) => { if (from.current) lean(soft(e.clientX - from.current.x), soft(e.clientY - from.current.y)) }}
        onPointerUp={() => { from.current = null; lean(0, 0) }} onPointerCancel={() => { from.current = null; lean(0, 0) }}
      >
        <div class="scene" aria-hidden="true" ref={scene}>
          <img class="far" alt="" src={far} draggable={false} />
          <canvas class="back" />
          <div class="hole">
            <img alt="" src={hole} draggable={false} />
            <canvas ref={lights} />
            {lampSpots(lamps.length).slice(old.length).map(([x, y], i) => <div class="newlight" key={lamps[old.length + i]!.topic} style={{ left: `${x}px`, top: `${y}px` }} />)}
          </div>
          <canvas class="front" />
        </div>
      </div>
      <div class="desk">
        {view.line && <h1 class={`headline ${view.notice ? '' : 'alone'}`}><Formula text={glue(view.line)} /></h1>}
        {view.notice && <button class="fact" onClick={onSettings}>{glue(view.notice)}<Go /></button>}
        <button class="button" onClick={onStart}>Решать</button>
        {view.choices.length > 1 && (
          <div class="seg glass" role="radiogroup" aria-label="Чем заняться" style={{ '--n': view.choices.length, '--at': view.choices.indexOf(activity) }}>
            <i />
            {view.choices.map((one) => <button key={one} role="radio" aria-checked={one === activity} onClick={() => onChoose(one)}>{NAMES[one]}</button>)}
          </div>
        )}
      </div>
    </main>
  )
}
