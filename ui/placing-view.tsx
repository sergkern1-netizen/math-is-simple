import { useEffect } from 'preact/hooks'
import type { Placing } from './placing'
import { Exam } from './solve'
import { glue } from './text'

const READY_MS = 1250

/** Приглашение: о чём тест, и право от него отказаться. */
export function Invite({ begun, onStart, onSkip }: { begun: boolean; onStart: () => void; onSkip: (() => void) | null }) {
  return (
    <div class="invite">
      <div>
        <h1>Что ты уже помнишь?</h1>
        <p>{glue('Несколько задач без оценок и без спешки. То, что ты помнишь, приложение не станет объяснять заново.')}</p>
        <p>{glue('Часть задач может быть незнакомой, так и задумано. Тогда нажимай «Не знаю».')}</p>
      </div>
      <button class="button" onClick={onStart}>{begun ? 'Продолжить' : 'Начать'}</button>
      {onSkip && <button class="button bare" onClick={onSkip}>Пропустить</button>}
    </div>
  )
}

export function PlacingView({ view, placing, again, onDone }: { view: ReturnType<Placing['view']>; placing: Placing; again: boolean; onDone: () => void }) {
  useEffect(() => {
    if (!view.done) return
    const timer = setTimeout(onDone, READY_MS)
    return () => clearTimeout(timer)
  }, [view.done])

  if (!view.task) return <div class="stage"><div class="ready" role="status">{again ? 'Готово' : 'Готово, начинаем'}</div></div>
  return (
    <div class="stage">
      <Exam key={view.task.prompt} task={view.task} input={view.input}>
        <div class="beam" />
        <div class="status" role="status">{view.hint && <b>{view.hint}</b>}</div>
      </Exam>
      <button class="pass" onClick={placing.pass}>Не знаю</button>
    </div>
  )
}
