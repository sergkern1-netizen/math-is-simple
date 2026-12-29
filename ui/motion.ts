import { createFall, INSIDE, type Fall } from './fall'
import { settle } from './sky'

/** Движения, которые идут поверх обычной перерисовки: падение в дыру и возвращение из неё. */

export const wait = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms) })

/** Время из tokens.css. При «Уменьшении движения» там нули. */
export function duration(name: string): number {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  return parseFloat(value) * (value.endsWith('ms') ? 1 : 1000)
}

const drawn = (): Promise<number> => new Promise((resolve) => { requestAnimationFrame(resolve) })

let ready: { canvas: HTMLCanvasElement; fall: Fall | null } | null = null
/** Видеокарту лучше разбудить заранее, иначе первый вход запнётся. */
export function prepareFall(): Fall | null {
  const canvas = document.querySelector<HTMLCanvasElement>('#fall')
  if (!canvas) return null
  if (ready?.canvas !== canvas) {
    ready = { canvas, fall: createFall(canvas) }
    // Телефон может отобрать видеокарту у свёрнутого приложения: тогда всё собирается заново на свежем холсте.
    canvas.addEventListener('webglcontextlost', () => {
      canvas.replaceWith(canvas.cloneNode())
      ready = null
    }, { once: true })
  }
  return ready.fall
}

/** Ведёт падение от одной доли пути до другой. */
async function travel(fall: Fall, from: number, to: number, ms: number, ease: (t: number) => number): Promise<void> {
  const began = await drawn()
  for (let now = began; ;) {
    const t = Math.min(1, Math.max(0, (now - began) / ms))
    fall.frame(from + (to - from) * ease(t))
    if (t === 1) return
    now = await drawn()
  }
}

/** Надписи и кнопки главного экрана: дыра их не втягивает, они гаснут. */
const words = () => [...document.querySelectorAll<HTMLElement>('#home .bar, #home .desk')]
const dissolve = (parts: HTMLElement[], from: number, to: number, ms: number) =>
  parts.map((part) => part.animate([{ opacity: from }, { opacity: to }], { duration: ms, fill: 'both', easing: 'ease-out' }))

/** Без видеокарты: экран гаснет и загорается уже другим. */
async function blink(change: () => void): Promise<void> {
  const app = document.querySelector<HTMLElement>('#app')!
  const out = dissolve([app], 1, 0, 180)
  await out[0]!.finished
  change()
  await drawn()
  out[0]!.cancel()
  await dissolve([app], 0, 1, 220)[0]!.finished.then((done) => done.cancel())
}

/** Падение в дыру. change меняет экран, когда главного уже не видно. */
export async function dive(change: () => void): Promise<void> {
  const time = duration('--t-fall')
  if (!time) return change()
  const fall = prepareFall()
  if (!fall) return blink(change)
  fall.shoot()
  const gone = dissolve(words(), 1, 0, 160)
  await travel(fall, 0, INSIDE, time * INSIDE, (t) => t)
  change()
  settle()
  await travel(fall, INSIDE, 1, time * (1 - INSIDE), (t) => t)
  fall.hide()
  gone.forEach((one) => one.cancel())
}

/** Возвращение: глубина отпускает, край смыкается, и дыра снова стоит на своём месте. */
export async function surface(change: () => void): Promise<void> {
  const time = duration('--t-fall')
  if (!time) return change()
  const fall = prepareFall()
  if (!fall) return blink(change)
  fall.shoot()
  await travel(fall, 1, INSIDE, time * 0.2, (t) => t)
  change()
  // Главный экран уже новый: следующий огонёк попадает в снимок.
  await drawn()
  fall.shoot()
  const back = dissolve(words(), 0, 1, time * 0.6)
  await travel(fall, INSIDE, 0, time * 0.6, (t) => 1 - (1 - t) ** 2.2)
  fall.hide()
  back.forEach((one) => one.cancel())
}
