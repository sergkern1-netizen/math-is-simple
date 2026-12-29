/** Мелочи набора: числа, склонения, даты. */
const NBSP = '\u00a0'

export const seconds = (ms: number): string => `${(ms / 1000).toFixed(1).replace('.', ',')}${NBSP}с`

/** Минус вместо дефиса. */
export const withMinus = (value: number | string): string => String(value).replace('-', '−')

export function plural(n: number, one: string, few: string, many: string): string {
  const tens = n % 100
  const units = n % 10
  if (tens > 10 && tens < 20) return many
  if (units === 1) return one
  return units > 1 && units < 5 ? few : many
}

export const daysText = (n: number): string => `${n}${NBSP}${plural(n, 'день', 'дня', 'дней')} занятий`

/** «23 декабря», а если год другой, то с годом. */
export function dateText(at: number, now: number): string {
  const date = new Date(at)
  const sameYear = date.getFullYear() === new Date(now).getFullYear()
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', ...(sameYear ? {} : { year: 'numeric' }) }).replace(/ г\.$/, '').replaceAll(' ', NBSP)
}

/** Короткие слова не остаются в конце строки. */
export const glue = (text: string): string => text.replace(/(^|[\s\u00a0(«])([А-Яа-яЁё]{1,2}|на|это|ещё) /g, `$1$2${NBSP}`)

/** Пример словами для озвучивания. */
export const speak = (prompt: string): string =>
  prompt.replaceAll('×', 'умножить на').replaceAll(':', 'разделить на').replace(/−\s?/g, 'минус ').replaceAll('+', 'плюс')

export const backupName = (at: number): string => {
  const d = new Date(at)
  const two = (n: number) => String(n).padStart(2, '0')
  return `math-is-simple-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`
}
