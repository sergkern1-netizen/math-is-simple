import type { Topic } from './types'
import schet from './topics/schet.json'

/** Все темы приложения. Новая порция математики — новый файл данных и строка здесь. */
export const topics = [...schet] as unknown as Topic[]
