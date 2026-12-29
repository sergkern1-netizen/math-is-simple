/** Звёзды и огоньки поверх картинки. Рисуются один раз, когда меняется число огоньков. */
const W = 480
const H = 720
const CX = 240
const CY = 420

const sequence = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

/**
 * Места огоньков. Каждый встаёт в самое свободное из четырёх случайных мест, порядок всегда один и тот же:
 * прежние не сдвигаются, а пустых мест под будущие не видно.
 */
export function lampSpots(count: number): [number, number][] {
  const random = sequence(20261)
  const spots: [number, number][] = []
  while (spots.length < count) {
    let best: [number, number] = [CX, CY]
    let widest = -1
    for (let tries = 0; tries < 4;) {
      const angle = random() * 2 * Math.PI
      const radius = 118 + 66 * Math.sqrt(random())
      const x = Math.cos(angle) * radius
      const y = Math.sin(angle) * radius * 0.82
      if (Math.abs(y) < 14 || Math.hypot(x, y) < 112) continue
      const free = Math.min(1000, ...spots.map(([a, b]) => Math.hypot(a - CX - x, b - CY - y)))
      tries++
      if (free > widest) { widest = free; best = [CX + x, CY + y] }
    }
    spots.push(best)
  }
  return spots
}

/** hidden: точка попала под надпись, звезда за буквой испортила бы чтение. */
export function drawSky(canvas: HTMLCanvasElement, lamps: { dim: boolean }[], hidden: (x: number, y: number) => boolean): void {
  const scale = Math.min(devicePixelRatio || 1, 3)
  canvas.width = W * scale
  canvas.height = H * scale
  const g = canvas.getContext('2d')
  if (!g) return
  g.scale(scale, scale)

  const random = sequence(7)
  for (let i = 0; i < 190; i++) {
    const x = random() * W
    const y = random() * H
    const size = random() ** 5
    const fade = Math.max(0, 1 - Math.max(0, y - CY - 95) / 120)
    if (Math.hypot(x - CX, y - CY) < 112 || Math.abs(y - CY) < 9 || !fade || hidden(x, y)) continue
    g.globalAlpha = (0.16 + 0.62 * size) * fade
    g.fillStyle = '#FFE6DE'
    dot(g, x, y, 0.42 + 0.5 * size)
  }

  lampSpots(lamps.length).forEach(([x, y], i) => {
    const size = 0.34 + 0.66 * ((i * 0.381966 + 0.4) % 1) ** 1.6
    const reach = 5 + 4 * size
    const strength = lamps[i]!.dim ? 0.4 : 1
    const halo = g.createRadialGradient(x, y, 0, x, y, reach)
    halo.addColorStop(0, 'rgba(255,196,158,.60)')
    halo.addColorStop(0.35, 'rgba(255,140,112,.16)')
    halo.addColorStop(1, 'rgba(255,120,100,0)')
    g.globalAlpha = size * strength
    g.fillStyle = halo
    g.fillRect(x - reach, y - reach, 2 * reach, 2 * reach)
    g.globalAlpha = (0.5 + 0.5 * size) * strength
    g.fillStyle = '#FFE8D8'
    dot(g, x, y, 0.75 + 0.6 * size)
  })
}

function dot(g: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  g.beginPath()
  g.arc(x, y, radius, 0, 2 * Math.PI)
  g.fill()
}
