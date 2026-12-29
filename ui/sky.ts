/**
 * Космос главного экрана в четыре слоя: туманность, дальние звёзды, дыра с огоньками, ближние звёзды.
 * У каждого своё расстояние до глаза, поэтому при движении видна глубина.
 */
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

/** Чем меньше, тем ближе к глазу. Дыра на HOLE_Z, туманность далеко за ней. */
export const HOLE_Z = 3
const FAR_Z = 22

interface Star { x: number; y: number; z: number; size: number }

/** Во сколько раз расстояние от середины изменилось, когда камера отошла на back. Ближнее меняется сильнее дальнего. */
export const spread = (z: number, back: number): number => (z + back <= 0.02 ? Infinity : z / (z + back))

/** Звёзды занимают больше места, чем видно: на подлёте лишние проносятся мимо. */
function stars(seed: number, count: number, near: number, far: number, wide: number): Star[] {
  const random = sequence(seed)
  return Array.from({ length: count }, () => ({
    x: (random() - 0.5) * W * wide, y: (random() - 0.5) * H * wide, z: near + (far - near) * random(), size: random() ** 5,
  }))
}
const LAYERS = { back: stars(7, 260, 2.4, 7, 1.25), front: stars(19, 120, 0.7, 1.7, 2.6) }

const part = (name: string) => document.querySelector<HTMLElement>(`#home .scene .${name}`)
let hiddenAt: (x: number, y: number) => boolean = () => false
let flight = 0

/** Ставит камеру: back = 0 это обычное место, больше нуля дальше от дыры, меньше нуля ближе. */
function place(back: number, trail = 0): void {
  const [far, hole] = [part('far'), part('hole')]
  if (!far || !hole) return
  far.style.scale = String(spread(FAR_Z, back))
  hole.style.scale = String(spread(HOLE_Z, back))
  for (const [name, list] of Object.entries(LAYERS)) {
    const canvas = part(name) as HTMLCanvasElement | null
    const g = canvas?.getContext('2d')
    if (!canvas || !g) continue
    const scale = Math.min(devicePixelRatio || 1, 2)
    if (canvas.width !== W * scale) { canvas.width = W * scale; canvas.height = H * scale }
    g.setTransform(scale, 0, 0, scale, 0, 0)
    g.clearRect(0, 0, W, H)
    g.fillStyle = g.strokeStyle = '#FFE6DE'
    const front = name === 'front'
    for (const { x, y, z, size } of list) {
      // Под надписью и на самой дыре звёзд нет, внизу под кнопками они гаснут.
      const rest = Math.hypot(x, y)
      const fade = Math.max(0, 1 - Math.max(0, y - 95) / 120)
      if (rest < 112 || Math.abs(y) < 9 || !fade || hiddenAt(CX + x, CY + y)) continue
      const k = spread(z, back)
      const [px, py] = [CX + x * k, CY + y * k]
      if (px < -20 || px > W + 20 || py < -20 || py > H + 20) continue
      const radius = (front ? 0.8 + 0.9 * size : 0.42 + 0.5 * size) * Math.min(2.6, k ** 0.6)
      g.globalAlpha = (front ? 0.34 + 0.5 * size : 0.16 + 0.62 * size) * fade * Math.min(1, k * 1.4)
      const before = spread(z, back + trail)
      if (trail && Math.abs(k - before) * rest > 1.2) {
        g.lineWidth = radius * 1.7
        g.lineCap = 'round'
        g.beginPath()
        g.moveTo(CX + x * before, CY + y * before)
        g.lineTo(px, py)
        g.stroke()
      } else dot(g, px, py, radius)
    }
  }
}

/** Полёт камеры. Новый полёт отменяет прежний. */
export function fly(from: number, to: number, ms: number, ease: (t: number) => number): Promise<void> {
  const mine = ++flight
  return new Promise((done) => {
    let began: number | null = null
    let last = from
    const step = (now: number) => {
      if (mine !== flight) return done()
      began ??= now
      const t = Math.min(1, (now - began) / ms)
      const back = from + (to - from) * ease(t)
      place(back, last - back)
      last = back
      if (t < 1) requestAnimationFrame(step)
      else { place(to); done() }
    }
    place(from)
    requestAnimationFrame(step)
  })
}

/** Космос стоит на месте. hidden: точка попала под надпись, звезда за буквой испортила бы чтение. */
export function settle(hidden: (x: number, y: number) => boolean = hiddenAt): void {
  hiddenAt = hidden
  flight++
  place(0)
}

const START = 8
const ARRIVE_MS = 2600
/** Прилёт при открытии приложения: ближние звёзды проносятся мимо, дыра вырастает из точки. Кнопки в это время уже работают. */
export const arrive = (): Promise<void> => fly(START, 0, ARRIVE_MS, (t) => 1 - (1 - t) ** 4)

/** Огоньки у дыры. Рисуются один раз, когда их число меняется. */
export function drawLamps(canvas: HTMLCanvasElement, lamps: { dim: boolean }[]): void {
  const scale = Math.min(devicePixelRatio || 1, 3)
  canvas.width = W * scale
  canvas.height = H * scale
  const g = canvas.getContext('2d')
  if (!g) return
  g.scale(scale, scale)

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
