import { useEffect, useLayoutEffect, useRef } from 'preact/hooks'
import a from '../design/nebula/inside-0.webp'
import b from '../design/nebula/inside-1.webp'
import c from '../design/nebula/inside-2.webp'
import d from '../design/nebula/inside-3.webp'
import { drawPath, skyAt, type View } from './voyage'

const PICTURES = [a, b, c, d]
/** Перелёт к следующей точке. Заканчивается, когда новый пример уже читают, поэтому к концу почти стоит. */
const HOP_MS = 1150
/** Вход из дыры: издалека и подольше. */
const ENTRY = 3.2
const ENTRY_MS = 1900
const ease = (t: number) => 1 - (1 - t) ** 3

/**
 * Космос под примерами. point это число пройденных точек за всё время: полёт продолжается с того места, где закончился в прошлый раз.
 * scene меняется вместе с тем, что стоит на экране: пыль уходит из-под текста.
 */
export function Deep({ point, scene, on }: { point: number; scene: string; on: boolean }) {
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const at = useRef(point)
  const flight = useRef(0)

  const measure = (): View => {
    const { width: w, height: h, top } = box.current!.getBoundingClientRect()
    const screen = box.current!.parentElement!
    const pad = screen.querySelector('.pass, .pad')?.getBoundingClientRect().top
    const text = screen.querySelector('.exam')?.getBoundingClientRect().bottom
    return { w, h, aim: pad === undefined ? h * 0.5 : pad - top - 76, text: text === undefined ? h : text - top + 6 }
  }

  const draw = (view: View, trail = 0, rush = 0) => {
    const { w, h } = view
    const g = canvas.current?.getContext('2d')
    if (!g || !w) return
    const scale = Math.min(devicePixelRatio || 1, 2)
    if (canvas.current!.width !== Math.round(w * scale) || canvas.current!.height !== Math.round(h * scale)) {
      canvas.current!.width = Math.round(w * scale)
      canvas.current!.height = Math.round(h * scale)
    }
    g.setTransform(scale, 0, 0, scale, 0, 0)
    drawPath(g, view, at.current, trail, rush)
    box.current!.querySelectorAll<HTMLElement>('.veil').forEach((veil, layer) => {
      const sky = skyAt(at.current, layer as 0 | 1)
      const picture = String(sky.picture)
      if (veil.dataset.picture !== picture) {
        veil.dataset.picture = picture
        veil.style.backgroundImage = `url('${PICTURES[sky.picture]}')`
      }
      veil.style.transform = `scale(${sky.mirror ? -sky.scale : sky.scale}, ${sky.scale})`
      veil.style.opacity = String(sky.opacity)
    })
  }

  const fly = (to: number, ms: number) => {
    const mine = ++flight.current
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      at.current = to
      return draw(measure())
    }
    const from = at.current
    let view = measure()
    let began: number | null = null
    const step = (now: number) => {
      if (mine !== flight.current) return
      began ??= now
      const t = Math.min(1, (now - began) / ms)
      const last = at.current
      at.current = from + (to - from) * ease(t)
      // Посреди полёта пример сменяется другим.
      if (t > 0.45) view = measure()
      draw(view, at.current - last, (1 - t) ** 2)
      if (t < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  const shown = useRef(false)
  useLayoutEffect(() => {
    if (!on) {
      shown.current = false
      return
    }
    if (!shown.current) {
      shown.current = true
      at.current = point - ENTRY
      return fly(point, ENTRY_MS)
    }
    if (Math.abs(point - at.current) > 0.01) {
      if (Math.abs(point - at.current) > 6) at.current = point - 1
      return fly(point, HOP_MS)
    }
    draw(measure())
  }, [on, point, scene])

  useEffect(() => {
    const again = () => { if (shown.current) draw(measure()) }
    addEventListener('resize', again)
    return () => {
      flight.current++
      removeEventListener('resize', again)
    }
  }, [])

  return (
    <div class="deep" aria-hidden="true" ref={box}>
      <div class="veil" />
      <div class="veil" />
      <canvas ref={canvas} />
    </div>
  )
}
