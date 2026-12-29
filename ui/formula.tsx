import { Fragment, type ComponentChildren } from 'preact'

/** Дробь, степень, корень, логарифм, место ответа и буква. Остальное обычный текст: номер века, sin и lg, названия вроде A4, HP и Excel. */
const PIECE = /([IVX]+(?=\sвек)|[A-Z]{2,}|A4|0x[0-9a-f]+|[A-Za-z]{4,}(?!_)|\b(?:sin|cos|tg|lg|ln)(?![a-z]))|(\((?:[^()]|\([^()]*\))*\)|□|\d+|[a-z])\/(\((?:[^()]|\([^()]*\))*\)|□|\d+|[a-z])|\^(\((?:[^()]|\([^()]*\))*\)|−?\d+|[a-z]|□)|√(\((?:[^()]|\([^()]*\))*\)|\d+(?:,\d+)?|[a-zA-Z])|log_(\d+|[a-z])|□|[a-zA-Z]/g

/** Знак корня, который тянется вместе с дробью под ним. */
const Hook = () => <svg viewBox="0 0 10 20" preserveAspectRatio="none" role="img" aria-label="корень из"><path d="M.5 12.5 3 11 5.6 19 10 .4" vector-effect="non-scaling-stroke" /></svg>

const bare = (text: string) => (text.startsWith('(') ? text.slice(1, -1) : text)

/** Показывает математическую запись из данных: 3/4, x^2, √49, log_2 8, □. Описание записи в engine/expr.ts. */
export function Formula({ text, slot }: { text: string; slot?: ComponentChildren }) {
  const parts: ComponentChildren[] = []
  /** Знак препинания после дроби не уезжает от неё на новую строку. */
  const held = (piece: ComponentChildren) => {
    const [marks] = /^[.,;:)»%]*/.exec(text.slice(from))!
    from += marks.length
    return marks ? <span class="held">{piece}{marks}</span> : piece
  }
  const inner = (piece: string) => <Formula text={bare(piece)} slot={slot} />
  let from = 0
  for (const match of text.matchAll(PIECE)) {
    const [all, name, top, bottom, power, root, base] = match
    parts.push(text.slice(from, match.index))
    from = match.index + all.length
    if (name) parts.push(name)
    else if (top && bottom) parts.push(held(<span class="frac"><span>{inner(top)}</span><span>{inner(bottom)}</span></span>))
    else if (power) parts.push(<sup>{inner(power)}</sup>)
    else if (root?.includes('/')) parts.push(<span class="root tall"><Hook /><span>{inner(root)}</span></span>)
    else if (root) parts.push(<span class="root">√<span>{inner(root)}</span></span>)
    else if (base) parts.push(<span class="log">log<sub>{inner(base)}</sub></span>)
    else if (all === '□') parts.push(<span class="slot">{slot}</span>)
    else parts.push(<i>{all}</i>)
  }
  parts.push(text.slice(from))
  return <>{parts.map((part, i) => <Fragment key={i}>{part}</Fragment>)}</>
}
