import { useLayoutEffect, useRef } from 'preact/hooks'
import type { Activity } from '../content/types'
import cosmos from '../design/nebula/cosmos.webp'
import { Formula } from './formula'
import { Go, Sliders } from './icons'
import { drawSky, lampSpots } from './sky'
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
}

const NAMES: Record<Activity, string> = { count: 'Счёт', figures: 'Фигуры' }

export function Home({ view, on, activity, onChoose, onStart, onSettings }: {
  view: HomeView
  on: boolean
  activity: Activity
  onChoose: (activity: Activity) => void
  onStart: () => void
  onSettings: () => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const { lamps, fresh } = view
  const old = lamps.slice(0, lamps.length - fresh)

  useLayoutEffect(() => {
    if (!canvas.current || !on) return
    const scene = canvas.current.getBoundingClientRect()
    const app = document.querySelector('#app')!.getBoundingClientRect()
    const bar = document.querySelector('#home .bar')!.getBoundingClientRect()
    const zoom = scene.width / 480
    drawSky(canvas.current, old, (x, y) => {
      const left = scene.left + x * zoom - app.left
      return scene.top + y * zoom < bar.bottom && (left < 210 || left > app.width - 70)
    })
  }, [on, view])

  return (
    <main class={`screen ${on ? 'on' : ''}`} id="home">
      <div class="bar">
        <div class="streak">{view.days !== null && daysText(view.days)}</div>
        <button class="round glass" aria-label="Настройки" onClick={onSettings}><Sliders /></button>
      </div>
      <div class="sky">
        <div class="scene" aria-hidden="true">
          <img alt="" src={cosmos} />
          <canvas ref={canvas} />
          {lampSpots(lamps.length).slice(old.length).map(([x, y], i) => <div class="newlight" key={lamps[old.length + i]!.topic} style={{ left: `${x}px`, top: `${y}px` }} />)}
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
