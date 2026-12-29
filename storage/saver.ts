import type { LogEvent } from '../engine/types'

/** Очередь на запись. Неудавшаяся запись остаётся первой и уходит со следующей попыткой, порядок не нарушается. */
export function createSaver(add: (event: LogEvent) => Promise<void>, onChange?: () => void) {
  let queue: LogEvent[] = []
  let busy = false
  let failed = false

  const flush = async (): Promise<void> => {
    if (busy) return
    busy = true
    const before = failed
    try {
      for (let next = queue[0]; next; next = queue[0]) {
        await add(next)
        if (queue[0] === next) queue.shift()
      }
      failed = false
    } catch {
      failed = true
    }
    busy = false
    if (failed !== before) onChange?.()
  }

  return {
    save(events: readonly LogEvent[]) { queue.push(...events); void flush() },
    /** Ещё одна попытка, например когда приложение снова открыли. */
    retry() { if (queue.length) void flush() },
    /** Журнал заменён целиком: ждать больше нечего. */
    clear() { queue = []; failed = false },
    failed: () => failed,
    /** Всё уже записано. */
    settled: () => queue.length === 0,
  }
}

export type Saver = ReturnType<typeof createSaver>
