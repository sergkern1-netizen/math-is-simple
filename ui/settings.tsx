import { useRef } from 'preact/hooks'
import { Check, Cross, Go, Restore, Save, Stopwatch } from './icons'

/** Лист настроек. Закрывается крестиком, касанием мимо или движением вниз. */
export function Settings({ open, saved, onSave, onRestore, onMeasure, onPlace, onClose }: {
  open: boolean
  /** Когда сохранена копия, словами. */
  saved: string
  onSave: () => void
  onRestore: () => void
  onMeasure: () => void
  onPlace: () => void
  onClose: () => void
}) {
  const sheet = useRef<HTMLElement>(null)
  const drag = useRef<{ y: number; at: number; moved: number } | null>(null)

  const end = (e: PointerEvent) => {
    if (!drag.current) return
    const { moved, at } = drag.current
    drag.current = null
    const box = sheet.current!
    void box.offsetHeight
    box.style.transition = box.style.transform = ''
    if (moved > box.offsetHeight * 0.3 || (moved > 24 && moved / (e.timeStamp - at) > 0.5)) onClose()
  }

  return (
    <>
      <div class="shade one" onClick={onClose} />
      <section class="sheet" ref={sheet} role="dialog" aria-modal="true" aria-labelledby="settings-title" aria-hidden={!open}>
        <div
          class="grab"
          onPointerDown={(e) => {
            if ((e.target as Element).closest('button')) return
            drag.current = { y: e.clientY, at: e.timeStamp, moved: 0 }
            e.currentTarget.setPointerCapture(e.pointerId)
            sheet.current!.style.transition = 'none'
          }}
          onPointerMove={(e) => {
            if (!drag.current) return
            const moved = drag.current.moved = e.clientY - drag.current.y
            sheet.current!.style.transform = `translateY(${moved > 0 ? moved : moved / 8}px)`
          }}
          onPointerUp={end} onPointerCancel={end}
        >
          <button class="round" aria-label="Закрыть" onClick={onClose}><Cross /></button>
          <h1 id="settings-title">Настройки</h1>
        </div>
        <div class="group">
          <button class="row" onClick={onSave}><Save /><span>Сохранить копию</span><small aria-live="polite">{saved}</small></button>
          <button class="row" onClick={onRestore}><Restore /><span>Восстановить из копии</span></button>
        </div>
        <p class="foot">Прогресс хранится только на этом телефоне. Копия пригодится, если сменишь телефон или удалишь приложение.</p>
        <div class="group">
          <button class="row" onClick={onPlace}><Check /><span>Проверить, что уже знаю</span><Go /></button>
          <button class="row" onClick={onMeasure}><Stopwatch /><span>Замерить скорость набора</span><Go /></button>
        </div>
        <p class="foot">Проверка пропустит то, что ты помнишь. Замер стоит повторить, если сменился телефон или печатаешь другой рукой.</p>
      </section>
    </>
  )
}

export interface Question {
  title: string
  text: string
  /** Без yes это просто сообщение с одной кнопкой. */
  yes?: { label: string; act: () => void }
}

export function Alert({ question, onClose }: { question: Question | null; onClose: () => void }) {
  // Пока окно растворяется, слова в нём остаются.
  const last = useRef<Question | null>(null)
  if (question) last.current = question
  const shown = last.current
  return (
    <>
      <div class="shade two" />
      <section class="alert" role="alertdialog" aria-modal="true" aria-labelledby="alert-title" aria-describedby="alert-text" aria-hidden={!question}>
        <h2 id="alert-title">{shown?.title}</h2>
        <p id="alert-text">{shown?.text}</p>
        {shown?.yes && <button class="button" onClick={() => { onClose(); shown.yes!.act() }}>{shown.yes.label}</button>}
        <button class="button quiet" onClick={onClose}>{shown?.yes ? 'Оставить как есть' : 'Понятно'}</button>
      </section>
    </>
  )
}
