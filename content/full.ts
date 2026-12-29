import type { Full } from './types'

/** Полные истории весят больше всех остальных слов вместе, поэтому читаются отдельно, когда их открыли. */
export const loadFull = async (): Promise<Record<string, Full>> => (await import('./full.json')).default as Record<string, Full>
