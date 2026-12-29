import { openDB, type DBSchema } from 'idb'
import type { LogEvent } from '../engine/types'

interface Schema extends DBSchema {
  log: { key: number; value: LogEvent }
  meta: { key: string; value: number }
}

const LAST_BACKUP = 'lastBackup'

/** Журнал ответов на телефоне. Записи только добавляются, по порядку. */
export async function openLog(name = 'math-is-simple') {
  const db = await openDB<Schema>(name, 1, {
    upgrade(base) {
      base.createObjectStore('log', { autoIncrement: true })
      base.createObjectStore('meta')
    },
  })
  return {
    all: (): Promise<LogEvent[]> => db.getAll('log'),
    add: async (event: LogEvent): Promise<void> => { await db.add('log', event) },
    /** Одной операцией: либо журнал заменён целиком, либо остался прежним. */
    replaceAll: async (events: readonly LogEvent[]): Promise<void> => {
      const tx = db.transaction('log', 'readwrite')
      try {
        // Отмена обрывает и отдельные записи; о неудаче целиком сообщает tx.done.
        tx.store.clear().catch(() => {})
        for (const event of events) tx.store.add(event).catch(() => {})
        await tx.done
      } catch (error) {
        try { tx.abort() } catch { /* уже отменена */ }
        await tx.done.catch(() => {})
        throw error
      }
    },
    lastBackup: async (): Promise<number | null> => (await db.get('meta', LAST_BACKUP)) ?? null,
    markBackup: async (at: number): Promise<void> => { await db.put('meta', at, LAST_BACKUP) },
    close: (): void => db.close(),
  }
}

export type Log = Awaited<ReturnType<typeof openLog>>
