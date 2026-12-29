import { fly, HOLE_Z, settle } from './sky'

/** Движения, которые идут поверх обычной перерисовки: вход в дыру, выход из неё, растворение. */
const FALL = 'cubic-bezier(.6,0,.85,.35)'
const EASE = 'cubic-bezier(.32,.72,0,1)'
/** Радиус круга #iris и место дыры на картинке. */
const IRIS = 61
const HOLE_AT = 420 / 720

export const wait = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms) })

/** Время из tokens.css. При «Уменьшении движения» там нули. */
export function duration(name: string): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000)
}

const el = (selector: string) => document.querySelector<HTMLElement>(selector)!

/** Ставит чёрный круг на дыру и говорит, во сколько раз его раздуть, чтобы закрыть экран. */
function placeIris(): { iris: HTMLElement; cover: number } {
  const app = el('#app').getBoundingClientRect()
  const scene = el('.scene').getBoundingClientRect()
  const x = app.width / 2
  const y = scene.top - app.top + scene.height * HOLE_AT
  const iris = el('#iris')
  iris.style.left = `${x}px`
  iris.style.top = `${y}px`
  iris.style.visibility = 'visible'
  return { iris, cover: Math.hypot(Math.max(x, app.width - x), Math.max(y, app.height - y)) / IRIS }
}

function hideIris(iris: HTMLElement): void {
  iris.getAnimations().forEach((a) => a.cancel())
  iris.style.visibility = 'hidden'
}

/** Экран проваливается в дыру. change меняет экран, пока всё чёрное. */
export async function dive(change: () => void): Promise<void> {
  const time = duration('--t-iris')
  if (!time) return change()
  const { iris, cover } = placeIris()
  void fly(0, -HOLE_Z * 0.62, time, (t) => t * t * t)
  await iris.animate([{ transform: 'scale(1)' }, { transform: `scale(${cover})` }], { duration: time, easing: FALL, fill: 'forwards' }).finished
  change()
  settle()
  await iris.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' }).finished
  hideIris(iris)
}

/** Дыра снова собирается на своём месте. */
export async function surface(change: () => void): Promise<void> {
  const time = duration('--t-iris') * 0.8
  if (!time) return change()
  const { iris, cover } = placeIris()
  // Космос внутри сначала гаснет, потом чернота собирается в дыру.
  await iris.animate([{ transform: `scale(${cover})`, opacity: 0 }, { transform: `scale(${cover})`, opacity: 1 }], { duration: 140, fill: 'forwards' }).finished
  const close = iris.animate([{ transform: `scale(${cover})` }, { transform: 'scale(1)' }], { duration: time, easing: EASE, fill: 'forwards' })
  change()
  await close.finished
  hideIris(iris)
}
