import { useEffect } from 'preact/hooks'
import type { ComponentChildren } from 'preact'
import type { Key } from './attempt'
import { Bar, Erase, Minus } from './icons'

type PadKey = Key | 'ok'
const KEYS: { key: PadKey; area: string; label?: string; class?: string; face?: ComponentChildren }[] = [
  ...'1234567890'.split('').map((d) => ({ key: d, area: `k${d}` })),
  { key: ',', area: 'com', label: 'Запятая', class: 'more' },
  { key: '/', area: 'bar', label: 'Черта дроби', class: 'more', face: <Bar /> },
  { key: 'minus', area: 'neg', label: 'Минус', face: <Minus /> },
  { key: 'del', area: 'del', label: 'Стереть', class: 'aux', face: <Erase /> },
  { key: 'ok', area: 'ok', label: 'Проверить', class: 'ok', face: <span>OK</span> },
]
/** Нажатие уже сработало по касанию, а щелчок, который приходит следом, лишний. */
const SAME_TOUCH_MS = 700
const TYPED: Record<string, PadKey> = { '-': 'minus', Backspace: 'del', Enter: 'ok', ',': ',', '.': ',', '/': '/' }

/**
 * Клавиатура отвечает по касанию, а не по отпусканию.
 * wide: рядом с нулём запятая и черта дроби, остальные клавиши от этого не сдвигаются.
 */
export function Pad({ empty, wide, onKey }: { empty: boolean; wide: boolean; onKey: (key: PadKey) => void }) {
  useEffect(() => {
    const typed = (e: KeyboardEvent) => {
      const key = /^\d$/.test(e.key) ? e.key : TYPED[e.key]
      if (!key || e.repeat && key === 'ok' || key === 'ok' && (e.target as Element).closest('button')) return
      onKey(key)
    }
    addEventListener('keydown', typed)
    return () => removeEventListener('keydown', typed)
  }, [onKey])

  return (
    <div class={`pad ${empty ? 'empty' : ''} ${wide ? 'wide' : ''}`}>
      {KEYS.filter((k) => wide || k.class !== 'more').map(({ key, ...rest }) => <Button key={key} name={key} {...rest} onKey={onKey} />)}
    </div>
  )
}

function Button({ name, area, label, class: extra = '', face, onKey }: { name: PadKey; area: string; label?: string; class?: string; face?: ComponentChildren; onKey: (key: PadKey) => void }) {
  const release = (e: PointerEvent) => (e.currentTarget as HTMLElement).classList.remove('down')
  return (
    <button
      type="button" class={`key ${extra}`} aria-label={label ?? name} style={{ gridArea: area }}
      onPointerDown={(e) => {
        e.preventDefault()
        e.currentTarget.classList.add('down')
        e.currentTarget.dataset.touched = String(performance.now())
        onKey(name)
      }}
      onPointerUp={release} onPointerCancel={release} onPointerLeave={release}
      // Озвучивание и клавиша «пробел» присылают только щелчок.
      onClick={(e) => { if (performance.now() - Number(e.currentTarget.dataset.touched ?? -Infinity) > SAME_TOUCH_MS) onKey(name) }}
    >
      {face ?? <span>{name}</span>}
    </button>
  )
}
