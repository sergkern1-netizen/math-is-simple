/**
 * Полёт внутри дыры. Камера стоит у точки с номером at и смотрит на следующие.
 * Решённый пример переносит её на одну точку вперёд. Точек бесконечно много: место каждой считается из её номера.
 */
const TURN = 2 * Math.PI
const noise = (n: number, salt: number): number => {
  const x = Math.sin(n * 127.1 + salt * 311.7) * 43758.5453
  return x - Math.floor(x)
}

/** За сколько точек одна туманность полностью сменяется другой. */
const SKY_LENGTH = 14
export const SKIES = 4

export interface Sky { picture: number; mirror: boolean; scale: number; opacity: number }
/** Две туманности сразу: одна наплывает и тает, другая проступает за ней. Вместе они всегда одинаково яркие. */
export function skyAt(at: number, layer: 0 | 1): Sky {
  const along = at / SKY_LENGTH + layer / 2
  const cycle = Math.floor(along)
  const part = along - cycle
  return {
    picture: (2 * cycle + SKIES + (layer ? 1 : 2)) % SKIES, mirror: noise(cycle, layer + 5) > 0.5,
    scale: 1.04 * 1.6 ** part, opacity: Math.sin(Math.PI * part) ** 2,
  }
}

/** В какую сторону от середины уходит точка: по очереди влево и вправо и всегда немного вниз, под клавиши, а не через пример. */
export function sideOf(point: number): { x: number; y: number } {
  const angle = 0.12 + 0.75 * noise(point, 1)
  return { x: (point % 2 ? 1 : -1) * Math.cos(angle), y: Math.sin(angle) }
}

const DUST = 170
/** На столько точек вперёд видна пыль. Дальше она та же самая, но под другим углом, поэтому повтора не видно. */
const SIGHT = 5

/** Насколько ближайшая точка отстоит от середины, пока камера стоит. */
const APART = 62

export interface View { w: number; h: number; /** Куда летим, по высоте. */ aim: number; /** До какой высоты сверху стоит текст. */ text: number }

function dot(g: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
  g.beginPath()
  g.arc(x, y, radius, 0, TURN)
  g.fill()
}

/** Рисует пыль и точки пути. trail: сколько пройдено с прошлого кадра, rush: 0 стоим, 1 самый разгон. */
export function drawPath(g: CanvasRenderingContext2D, { w, h, aim, text }: View, at: number, trail: number, rush: number): void {
  g.clearRect(0, 0, w, h)
  const middle = w / 2
  const reach = w * 0.34
  /** Точка рядом с числом читалась бы как запятая: там, где стоит текст, пыль видна только на лету. */
  const calm = (x: number, y: number) => (x < w * 0.04 || x > w * 0.96 || y > text ? 1 : 0.45 * rush)

  g.fillStyle = g.strokeStyle = '#FFD9CF'
  g.lineCap = 'round'
  for (let i = 0; i < DUST; i++) {
    const far = noise(i, 2) * SIGHT - at
    const lap = Math.ceil(-far / SIGHT)
    const z = far + lap * SIGHT
    if (z < 0.06) continue
    const angle = TURN * noise(i + 0.5 * lap, 3)
    const wide = 0.35 + 2.4 * Math.sqrt(noise(i, 4))
    const x = middle + Math.cos(angle) * wide * reach / z
    const y = aim + Math.sin(angle) * wide * reach / z
    if (x < -30 || x > w + 30 || y < -30 || y > h + 30) continue
    const size = noise(i, 6) ** 3
    const seen = Math.min(1, (SIGHT - z) / 1.2) * Math.min(1, z / 0.25) * calm(x, y)
    if (seen <= 0.01) continue
    g.globalAlpha = (0.2 + 0.55 * size) * seen
    const radius = (0.45 + 0.6 * size) * Math.min(2.4, Math.max(0.7, 1.5 / z))
    const before = z + trail
    const [fromX, fromY] = [middle + (x - middle) * z / before, aim + (y - aim) * z / before]
    if (Math.hypot(x - fromX, y - fromY) > 1.5) {
      g.lineWidth = radius * 1.6
      g.beginPath()
      g.moveTo(fromX, fromY)
      g.lineTo(x, y)
      g.stroke()
    } else dot(g, x, y, radius)
  }

  // Следующие точки пути и нить между ними. Дальняя рисуется первой.
  const next = Math.floor(at + 1e-6) + 1
  const ahead = [next + 3, next + 2, next + 1, next].map((point) => {
    const z = point - at
    const side = sideOf(point)
    const [x, y] = [middle + side.x * APART / z, aim + side.y * APART / z]
    // Стоять под текстом точка не может, пролетать мимо может.
    const room = Math.max(0, Math.min(1, (y - text - 6) / 18))
    return { x, y, z, seen: Math.max(room, 0.6 * rush) * Math.min(1, 1.15 / z ** 1.3) * Math.min(1, z / 0.16) }
  })
  g.strokeStyle = '#FF9C86'
  g.lineWidth = 1
  for (let i = 1; i < ahead.length; i++) {
    const [a, b] = [ahead[i - 1]!, ahead[i]!]
    g.globalAlpha = 0.42 * Math.min(a.seen, b.seen)
    g.beginPath()
    g.moveTo(a.x, a.y)
    g.lineTo(b.x, b.y)
    g.stroke()
  }
  for (const { x, y, z, seen } of ahead) {
    if (seen <= 0.01) continue
    const glow = Math.min(130, 21 / z)
    const halo = g.createRadialGradient(x, y, 0, x, y, glow)
    halo.addColorStop(0, 'rgba(255,196,158,.75)')
    halo.addColorStop(0.3, 'rgba(255,128,104,.24)')
    halo.addColorStop(1, 'rgba(230,70,80,0)')
    g.globalAlpha = seen
    g.fillStyle = halo
    g.fillRect(x - glow, y - glow, 2 * glow, 2 * glow)
    g.fillStyle = '#FFE8D8'
    dot(g, x, y, Math.min(11, 2.4 / z))
  }
  g.globalAlpha = 1
}
