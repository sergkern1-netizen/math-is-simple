import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { backupDue, makeBackup, readBackup } from '../storage/backup'
import { openLog } from '../storage/log'
import { baselineEvents, many } from './helpers'

const events = [...baselineEvents, ...many(5)]
let n = 0
const fresh = () => openLog(`test-${n++}`)

describe('журнал', () => {
  it('хранит записи по порядку и переживает повторное открытие', async () => {
    const name = `test-${n++}`
    const log = await openLog(name)
    for (const e of events) await log.add(e)
    log.close()
    expect(await (await openLog(name)).all()).toEqual(events)
  })

  it('замена журнала целиком', async () => {
    const log = await fresh()
    await log.add(events[0]!)
    await log.replaceAll(many(3))
    expect(await log.all()).toEqual(many(3))
  })

  it('помнит, когда делали копию', async () => {
    const log = await fresh()
    expect(await log.lastBackup()).toBeNull()
    await log.markBackup(123)
    expect(await log.lastBackup()).toBe(123)
  })
})

describe('копия', () => {
  it('восстанавливается один в один', () => {
    expect(readBackup(makeBackup(events, 1000))).toEqual({ savedAt: 1000, events })
  })

  it.each([
    ['не JSON', 'привет'],
    ['чужой файл', '{"a":1}'],
    ['будущий формат', JSON.stringify({ app: 'math-is-simple', version: 99, events: [] })],
    ['испорченная запись', JSON.stringify({ app: 'math-is-simple', version: 1, events: [{ type: 'answer', day: 'вчера' }] })],
    ['незнакомая запись', JSON.stringify({ app: 'math-is-simple', version: 1, events: [{ type: 'other' }] })],
    ['обрезанный файл', makeBackup(events, 1000).slice(0, -20)],
  ])('%s: отказ с понятным сообщением', (_, text) => {
    expect(() => readBackup(text)).toThrow(/[а-яё]/i)
  })

  it('напоминает раз в две недели', () => {
    const day = 86_400_000
    expect(backupDue(null, 0, 13 * day)).toBe(false)
    expect(backupDue(null, 0, 15 * day)).toBe(true)
    expect(backupDue(10 * day, 0, 15 * day)).toBe(false)
    expect(backupDue(null, null, 15 * day)).toBe(false)
  })
})
