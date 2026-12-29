import { dayNumber } from '../engine/day'

/** Всё, что приложение узнаёт у телефона: часы, день, случайность. */
export const now = (): number => performance.now()
export const today = (): number => dayNumber(Date.now(), new Date().getTimezoneOffset())
export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0]!

/** Просит телефон не удалять прогресс при нехватке места. Отказ не мешает заниматься. */
export const keepStorage = async (): Promise<boolean> => (await navigator.storage?.persist?.().catch(() => false)) ?? false

/** Включает работу без интернета. Новая версия начнёт действовать со следующего запуска. */
export function workOffline(): void {
  if (import.meta.env.MODE === 'production' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((error: unknown) => console.warn('Работа без интернета не включилась', error))
  }
}
