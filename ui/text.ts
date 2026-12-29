/** Мелочи набора: числа, склонения, даты. */
const NBSP = '\u00a0'

export const seconds = (ms: number): string => `${(ms / 1000).toFixed(1).replace('.', ',')}${NBSP}с`

/** Минус вместо дефиса, запятая вместо точки. */
export const withMinus = (value: number | string): string => String(value).replace('-', '−').replace('.', ',')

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

/**
 * Где строку нельзя переносить: после короткого слова, перед тире, между числом и его словом, внутри выражения и большого числа.
 * Длинное равенство может продолжиться на новой строке, но только со знака «=», короткое остаётся целым.
 */
export const glue = (text: string): string => shortWords(shortWords(
  text.replaceAll(' — ', `${NBSP}— `).replace(/([Аа]ль)-/g, '$1-\u2060')
    .replace(/ ([+−×:±]) /g, `${NBSP}$1${NBSP}`).replaceAll(' = ', ` =${NBSP}`)
    .replace(/(^| )([^ ]{1,8}) =\u00a0(?=[^ ]{1,5}( |$))/g, `$1$2${NBSP}=${NBSP}`)
    .replace(/(\d|[IVX]) (?=[а-яё₽])/g, `$1${NBSP}`).replace(/(\d) (?=\d{3}(?!\d)|\d+\/\d)/g, `$1${NBSP}`),
))

/** За один проход из двух коротких слов подряд приклеится только первое, поэтому проходов два. */
const shortWords = (text: string): string => text.replace(/(^|[\s\u00a0(«])([А-Яа-яЁё]{1,2}|на|это|ещё) /g, `$1$2${NBSP}`)

/** Пример словами для озвучивания. */
export const speak = (prompt: string): string =>
  prompt.replace(/\|([^|]+)\|/g, 'модуль от $1').replace(/(\d) (\d+\/\d+)/g, '$1 целых $2').replace(/log_(\d+) /g, 'логарифм по основанию $1 от ').replace(/sin /g, 'синус ').replace(/cos /g, 'косинус ').replace(/tg /g, 'тангенс ')
    .replaceAll(' < ', ' меньше ').replaceAll(' > ', ' больше ').replaceAll(' ≥ ', ' не меньше ').replaceAll(' ≤ ', ' не больше ').replaceAll('…', 'и так далее')
    .replaceAll('^2', ' в квадрате').replaceAll('^3', ' в кубе').replaceAll('^', ' в степени ').replaceAll('√', 'корень из ').replaceAll('□', 'сколько')
    .replaceAll('×', 'умножить на').replaceAll(':', 'разделить на').replace(/−\s?/g, 'минус ').replaceAll('+', 'плюс')

export const backupName = (at: number): string => {
  const d = new Date(at)
  const two = (n: number) => String(n).padStart(2, '0')
  return `math-is-simple-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`
}
