import { useEffect, useLayoutEffect, useRef } from 'preact/hooks'
import type { SolveView } from './session'
import { duration, wait } from './motion'
import { glue, seconds, speak, withMinus } from './text'

/** Необычно длинное число чуть уменьшает пример, а не вылезает за край. */
function fit(line: HTMLElement): void {
  line.style.fontSize = ''
  // У системного шрифта ширина буквы зависит от размера, поэтому с проверкой.
  for (let tries = 0; tries < 4; tries++) {
    const need = [...line.children].reduce((sum, child) => sum + child.getBoundingClientRect().width, 0) + 2
    if (need <= line.clientWidth) return
    line.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(line).fontSize) * line.clientWidth / need)}px`
  }
}

/** Луч сжимается к центру за время личной цели и просто гаснет. */
function Ray({ ms }: { ms: number }) {
  const ray = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const shrink = ray.current!.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, fill: 'forwards' })
    return () => shrink.cancel()
  }, [])
  return <i ref={ray} />
}

export const Typed = ({ input, lit = false }: { input: string; lit?: boolean }) => (
  <><span class={lit ? 'lit' : ''}>{withMinus(input)}</span>{!lit && <span class="caret" />}</>
)

const sizeOf = (prompt: string): string => (prompt.length > 8 ? 'l' : prompt.length > 5 ? 'm' : '')

export function Solve({ view, saveFailed, onNext }: { view: SolveView; saveFailed: boolean; onNext: () => void }) {
  const stage = useRef<HTMLDivElement>(null)
  const line = useRef<HTMLDivElement>(null)
  const { task, phase, goalMs, tookMs, given, missed, note, input } = view
  const right = phase === 'right'

  useLayoutEffect(() => { fit(line.current!) }, [task, input])
  // Запасной шрифт на компьютере может загрузиться после первого примера.
  useEffect(() => { void document.fonts?.ready.then(() => line.current && fit(line.current)) }, [])

  // Верный ответ недолго светится, потом пример сам сменяется следующим.
  useEffect(() => {
    if (!right) return
    let left = false
    void (async () => {
      await wait(duration('--t-hold-right'))
      if (left) return
      stage.current?.classList.add('swap')
      await wait(duration('--t-fade') * 0.6)
      if (left) return
      onNext()
      stage.current?.classList.remove('swap')
    })()
    return () => { left = true }
  }, [right, task])

  return (
    <div class="stage" ref={stage}>
      <div class="exam">
        <div class={`eq ${sizeOf(task.prompt)}`} ref={line}>
          <span role="img" aria-label={`${speak(task.prompt)} равно`}>{task.prompt} =</span>
          <span class="slot"><Typed input={input} lit={right} /></span>
        </div>
        <div class="beam">
          {phase === 'input' && goalMs !== null && <Ray key={task} ms={goalMs} />}
          {right && <i key="full" />}
        </div>
        {given === null
          ? (
            <div class="status" role="status">
              {right ? <><b>Верно{tookMs !== null && ','}</b>{tookMs !== null && ` ${seconds(tookMs)}`}</>
                : saveFailed ? 'Ответы не записываются. Сохрани копию в настройках'
                  : goalMs === null ? 'сейчас время не считается' : `твоя цель ${seconds(goalMs)}`}
            </div>
          )
          : (
            <div class="fix" role="status">
              <div class="why">{glue(`Не ${withMinus(given)}. ${(note ?? 'Вот как посчитать').replace(/\.$/, '')}`)}</div>
              <ol>{task.steps.map((step, i) => <li key={i}>{glue(step)}</li>)}</ol>
              <div class="cue">{missed ? 'Ещё не то. Ответ в последней строке' : 'Теперь набери верный ответ'}</div>
            </div>
          )}
      </div>
    </div>
  )
}
