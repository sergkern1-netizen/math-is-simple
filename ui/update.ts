/** То немногое, что нужно от браузера. Настоящие объекты подходят сюда сами, в проверках стоят подставные. */
interface Browser {
  container: { controller: unknown; addEventListener(type: 'controllerchange', act: () => void): void }
  registration: { waiting: { postMessage(message: unknown): void } | null; update(): Promise<unknown> }
  /** Можно ли сейчас открыть страницу заново: человек на главном экране и всё записано. */
  calm: () => boolean
  reload: () => void
}

/**
 * Новая версия скачивается сама и ждёт. На iPhone приложение обычно сворачивают, а не закрывают, и ждать она может неделями.
 * Поэтому она встаёт на место при запуске или возвращении, но только если терять нечего.
 */
export function createUpdater({ container, registration, calm, reload }: Browser) {
  let asked = false
  container.addEventListener('controllerchange', () => {
    if (!asked) return
    asked = false
    if (calm()) reload()
  })
  const apply = () => {
    if (!registration.waiting || !container.controller || !calm()) return
    asked = true
    registration.waiting.postMessage({ type: 'SKIP_WAITING' })
  }
  return {
    opened: apply,
    returned() {
      apply()
      registration.update().catch(() => {})
    },
  }
}
