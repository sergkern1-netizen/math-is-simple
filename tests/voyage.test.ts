import { describe, expect, it } from 'vitest'
import { HOLE_Z, spread } from '../ui/sky'
import { drawPath, sideOf, SKIES, skyAt } from '../ui/voyage'

describe('глубина главного экрана', () => {
  it('на обычном месте слои стоят как нарисованы, а при отходе ближний меняется сильнее дальнего', () => {
    for (const z of [0.7, HOLE_Z, 22]) expect(spread(z, 0)).toBe(1)
    expect(spread(0.7, 5)).toBeLessThan(spread(HOLE_Z, 5))
    expect(spread(HOLE_Z, 5)).toBeLessThan(spread(22, 5))
    expect(spread(HOLE_Z, -1)).toBeGreaterThan(spread(22, -1))
  })
})

describe('полёт внутри', () => {
  it('две туманности вместе всегда одинаково яркие, картинка меняется только невидимой', () => {
    for (let at = 0; at < 200; at += 0.05) {
      const [a, b] = [skyAt(at, 0), skyAt(at, 1)]
      expect(a.opacity + b.opacity).toBeCloseTo(1, 6)
      expect(a.scale).toBeGreaterThanOrEqual(1.04)
      expect(a.scale).toBeLessThanOrEqual(1.67)
      for (const layer of [0, 1] as const) {
        const [now, soon] = [skyAt(at, layer), skyAt(at + 0.05, layer)]
        if (now.picture !== soon.picture || now.mirror !== soon.mirror) expect(Math.max(now.opacity, soon.opacity)).toBeLessThan(0.001)
      }
    }
  })

  it('по пути встречаются все туманности, и одна не накладывается сама на себя', () => {
    const met = new Set<number>()
    for (let at = -5; at < 100; at++) {
      expect(skyAt(at, 0).picture).not.toBe(skyAt(at, 1).picture)
      met.add(skyAt(at, 0).picture).add(skyAt(at, 1).picture)
    }
    expect([...met].sort()).toEqual(Array.from({ length: SKIES }, (_, i) => i))
  })

  it('точки идут то слева, то справа и никогда не вверх, где стоит пример', () => {
    for (let point = 0; point < 5000; point++) {
      expect(sideOf(point).y).toBeGreaterThan(0)
      expect(Math.sign(sideOf(point).x)).toBe(-Math.sign(sideOf(point + 1).x))
    }
  })

  /** Записывает, где и насколько ярко рисуются точки. */
  const record = (at: number, text: number, rush: number) => {
    const dots: { x: number; y: number; alpha: number }[] = []
    const g = {
      globalAlpha: 1, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {}, fillRect() {},
      createRadialGradient: () => ({ addColorStop() {} }),
      arc(x: number, y: number) { dots.push({ x, y, alpha: g.globalAlpha }) },
    }
    drawPath(g as unknown as CanvasRenderingContext2D, { w: 390, h: 750, aim: 364, text }, at, 0, rush)
    return dots
  }

  it('пока камера стоит, рядом с примером нет ни одной точки: её можно принять за запятую', () => {
    for (let at = 0; at < 300; at++) {
      for (const { x, y } of record(at, 240, 0)) expect(y > 240 || x < 390 * 0.04 || x > 390 * 0.96, `${at}: ${x}, ${y}`).toBe(true)
    }
  })

  it('впереди всегда видна следующая точка, сколько бы ни было пройдено', () => {
    for (const at of [0, 7, 400, 25_000]) expect(record(at, 240, 0).at(-1)!.alpha).toBeGreaterThan(0.9)
  })
})
