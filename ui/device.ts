import { dayNumber } from '../engine/day'
import { createUpdater } from './update'

/** Всё, что приложение узнаёт у телефона: часы, день, случайность. */
export const now = (): number => performance.now()
export const today = (): number => dayNumber(Date.now(), new Date().getTimezoneOffset())
export const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0]!

/** Просит телефон не удалять прогресс при нехватке места. Отказ не мешает заниматься. */
export const keepStorage = async (): Promise<boolean> => (await navigator.storage?.persist?.().catch(() => false)) ?? false

/** Включает работу без интернета и следит за новыми версиями. calm говорит, можно ли сейчас открыть страницу заново. */
export function workOffline(calm: () => boolean): void {
  if (import.meta.env.MODE !== 'production' || !('serviceWorker' in navigator)) return
  const container = navigator.serviceWorker
  container.register('./sw.js').then((registration) => {
    const updater = createUpdater({ container, registration, calm, reload: () => location.reload() })
    updater.opened()
    document.addEventListener('visibilitychange', () => { if (!document.hidden) updater.returned() })
  }).catch((error: unknown) => console.warn('Работа без интернета не включилась', error))
}
