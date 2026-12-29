import type { Drawing } from '../engine/types'

const W = 260
const H = 116
const NAMES = { rect: 'Прямоугольник', triangle: 'Треугольник с высотой', right: 'Треугольник с прямым углом', corner: 'Прямоугольник без угла' }

/** Чертёж к задаче: стороны в правдоподобных пропорциях, искомое подписано «?». */
export function Figure({ kind, size, labels }: Drawing) {
  // Слишком узкая фигура не вместит подписи, поэтому пропорция ограничена.
  const ratio = Math.min(2.1, Math.max(0.75, size.w! / size.h!))
  const h = Math.min(H, W / ratio)
  const w = h * ratio
  const x = (W - w) / 2
  const y = (H - h) / 2
  const [right, bottom] = [x + w, y + h]
  const cw = w * (size.cw ?? 0) / size.w!
  const ch = h * (size.ch ?? 0) / size.h!
  const apex = x + w * (size.at ?? 0)

  const shape = {
    rect: `M${x} ${y}H${right}V${bottom}H${x}Z`,
    triangle: `M${x} ${bottom}L${apex} ${y}L${right} ${bottom}Z`,
    right: `M${x} ${y}V${bottom}H${right}Z`,
    corner: `M${x} ${y}H${right - cw}V${y + ch}H${right}V${bottom}H${x}Z`,
  }[kind]
  const side = (name: string, at: [number, number], anchor = 'middle') => labels[name] && (
    <text x={at[0]} y={at[1]} text-anchor={anchor} class={labels[name].includes('?') ? 'ask' : ''}>{labels[name]}</text>
  )
  const mark = (mx: number, my: number, dx: number) => <path class="thin" d={`M${mx + 10 * dx} ${my}v-10h${-10 * dx}`} />

  return (
    <svg class="figure" viewBox={`-34 ${labels.cw ? -24 : -8} ${W + 68} ${H + (labels.cw ? 50 : 34)}`} role="img" aria-label={`${NAMES[kind]}: ${Object.values(labels).join(', ')}`}>
      <path class="shape" d={shape} />
      {kind === 'right' && mark(x, bottom, 1)}
      {kind === 'triangle' && <><path class="dash" d={`M${apex} ${y}V${bottom}`} />{mark(apex, bottom, 1)}</>}
      {kind === 'rect' && labels.d && <path class="dash" d={`M${x} ${bottom}L${right} ${y}`} />}
      {side('w', [x + w / 2, bottom + 20])}
      {kind === 'triangle' ? side('h', [apex - 7, y + h * 0.66], 'end') : side('h', [x - 9, y + h / 2 + 6], 'end')}
      {side('d', kind === 'right' ? [x + w / 2 + 12, y + h / 2 - 6] : [x + w / 2 - 6, y + h / 2 - 8], kind === 'right' ? 'start' : 'end')}
      {kind === 'corner' && <path class="dash" d={`M${right - cw} ${y}H${right}V${y + ch}`} />}
      {side('cw', [right - cw / 2, y - 7])}
      {side('ch', [right + 8, y + ch / 2 + 6], 'start')}
      {side('s', [x + w / 2, y + h / 2 + 6])}
    </svg>
  )
}
