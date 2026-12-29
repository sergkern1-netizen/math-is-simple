import { Fragment, type ComponentChildren } from 'preact'

/** Дробь, степень, корень, место ответа и буква. Остальное обычный текст. */
const PIECE = /(\([^()]*\)|□|\d+|[a-z])\/(\([^()]*\)|□|\d+|[a-z])|\^(\([^()]*\)|−?\d+|[a-z]|□)|√(\([^()]*\)|\d+|[a-zA-Z])|□|[a-zA-Z]/g

const bare = (text: string) => (text.startsWith('(') ? text.slice(1, -1) : text)

/** Показывает математическую запись из данных: 3/4, x^2, √49, □. Описание записи в engine/expr.ts. */
export function Formula({ text, slot }: { text: string; slot?: ComponentChildren }) {
  const parts: ComponentChildren[] = []
  const inner = (piece: string) => <Formula text={bare(piece)} slot={slot} />
  let from = 0
  for (const match of text.matchAll(PIECE)) {
    const [all, top, bottom, power, root] = match
    parts.push(text.slice(from, match.index))
    from = match.index + all.length
    if (top && bottom) parts.push(<span class="frac"><span>{inner(top)}</span><span>{inner(bottom)}</span></span>)
    else if (power) parts.push(<sup>{inner(power)}</sup>)
    else if (root) parts.push(<span class="root">√<span>{inner(root)}</span></span>)
    else if (all === '□') parts.push(<span class="slot">{slot}</span>)
    else parts.push(<i>{all}</i>)
  }
  parts.push(text.slice(from))
  return <>{parts.map((part, i) => <Fragment key={i}>{part}</Fragment>)}</>
}
