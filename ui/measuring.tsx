import { useEffect } from 'preact/hooks'
import type { Measure } from './measure'
import { Typed } from './solve'

const READY_MS = 1250

/** Замер скорости набора: человек повторяет число, которое видит. */
export function Measuring({ view, again, onDone }: { view: ReturnType<Measure['view']>; again: boolean; onDone: () => void }) {
  useEffect(() => {
    if (!view.done) return
    const timer = setTimeout(onDone, READY_MS)
    return () => clearTimeout(timer)
  }, [view.done])

  if (view.done) return <div class="stage"><div class="ready" role="status">{again ? 'Готово' : 'Готово, начинаем'}</div></div>
  return (
    <div class="stage">
      <div class="exam me">
        <p>Набери число и нажми OK</p>
        <p>Это на полминуты. Приложение узнает, как быстро ты набираешь, и{'\u00a0'}учтёт это в{'\u00a0'}примерах.</p>
        <div class="copy" aria-label={`Число ${view.shown}`}>{view.shown}</div>
        <div class="copy" aria-live="polite"><Typed input={view.input} /></div>
        <div class="beam" />
        <div class="status" role="status">{view.typo && 'Опечатка, набери ещё раз'}</div>
      </div>
    </div>
  )
}
