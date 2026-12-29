import { describe, expect, it } from 'vitest'
import { createUpdater } from '../ui/update'

/** Подставной браузер: одна установленная версия и, если надо, следующая, которая ждёт. */
function setup({ controlled = true, waiting = true, calm = true } = {}) {
  const sent: unknown[] = []
  let changed = () => {}
  let checks = 0
  let reloads = 0
  let refuse = false
  const state = { calm }
  const next = { postMessage: (message: unknown) => { sent.push(message) } }
  const registration = {
    waiting: waiting ? next : null as typeof next | null,
    update: async () => { checks++; if (refuse) throw new Error('нет сети') },
  }
  const updater = createUpdater({
    container: { controller: controlled ? {} : null, addEventListener: (_: 'controllerchange', act: () => void) => { changed = act } },
    registration, calm: () => state.calm, reload: () => { reloads++ },
  })
  return {
    updater, sent, state, registration, next, offline: () => { refuse = true },
    changed: () => changed(), checks: () => checks, reloads: () => reloads,
  }
}
const GO = { type: 'SKIP_WAITING' }

describe('обновление приложения', () => {
  it('версия, которая ждала с прошлого раза, встаёт при запуске, и страница открывается заново один раз', () => {
    const app = setup()
    app.updater.opened()
    expect(app.sent).toEqual([GO])
    expect(app.reloads()).toBe(0)
    app.changed()
    app.changed()
    expect(app.reloads()).toBe(1)
  })

  it('посреди примера ничего не происходит, а при следующем возвращении на главный экран версия встаёт', () => {
    const app = setup({ calm: false })
    app.updater.opened()
    app.updater.returned()
    expect(app.sent).toEqual([])
    app.state.calm = true
    app.updater.returned()
    expect(app.sent).toEqual([GO])
  })

  it('если человек успел начать пример, страница не открывается заново', () => {
    const app = setup()
    app.updater.opened()
    app.state.calm = false
    app.changed()
    expect(app.reloads()).toBe(0)
  })

  it('при возвращении спрашивает, нет ли новой версии, а без интернета молчит', async () => {
    const app = setup({ waiting: false })
    app.updater.returned()
    expect(app.checks()).toBe(1)
    expect(app.sent).toEqual([])
    app.offline()
    app.updater.returned()
    await Promise.resolve()
    expect(app.checks()).toBe(2)
  })

  it('первая установка страницу не трогает', () => {
    const app = setup({ controlled: false })
    app.updater.opened()
    app.changed()
    expect(app.sent).toEqual([])
    expect(app.reloads()).toBe(0)
  })
})
