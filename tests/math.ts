import type { Vars } from '../engine/types'

/**
 * Считает запись так, как её видит человек: 3/4 дробь, 2x умножение, x^2 степень, √49 корень.
 * Написан отдельно от приложения, чтобы проверять его, а не повторять.
 */
export function read(text: string, known: Vars = {}): number {
  const tokens = text.match(/\d+(?:,\d+)?|[a-zA-Z]|\S/g) ?? []
  let at = 0
  const fail = (): never => { throw new Error(`Не прочитать «${text}» у знака ${at + 1}`) }

  const sum = (): number => {
    let value = product()
    for (;;) {
      if (tokens[at] === '+') { at++; value += product() }
      else if (tokens[at] === '−') { at++; value -= product() }
      else return value
    }
  }
  const product = (): number => {
    let value = signed()
    for (;;) {
      const token = tokens[at]
      if (token === '×') { at++; value *= signed() }
      else if (token === ':') { at++; value /= signed() }
      else if (token !== undefined && /^[a-zA-Z(√\d]/.test(token)) value *= power()
      else return value
    }
  }
  const signed = (): number => (tokens[at] === '−' ? (at++, -signed()) : power())
  const power = (): number => {
    const base = fraction()
    if (tokens[at] !== '^') return base
    at++
    return base ** (tokens[at] === '−' ? (at++, -atom()) : atom())
  }
  const fraction = (): number => {
    const top = atom()
    if (tokens[at] !== '/') return top
    at++
    return top / atom()
  }
  const atom = (): number => {
    const token = tokens[at++]
    if (token === undefined) return fail()
    if (/^\d/.test(token)) return Number(token.replace(',', '.'))
    if (token === '√') return Math.sqrt(atom())
    if (token === '(') { const value = sum(); if (tokens[at++] !== ')') fail(); return value }
    const value = known[token]
    return value === undefined ? fail() : value
  }
  const value = sum()
  if (at !== tokens.length) fail()
  return value
}

/** Цепочки равенств внутри фразы: «5 × 8 = 40». Слова вокруг отбрасываются. */
export const equalities = (phrase: string): string[][] =>
  phrase.split(/[а-яё₽%][а-яё₽%\s]*|;\s|(?<!\s):\s|,\s|\.(?:\s|$)| — /i)
    .filter((part) => part.includes('=')).map((part) => part.replace(/^[\s:]+|[\s:]+$/g, '').split('=').map((side) => side.trim()))

export const close = (a: number, b: number) => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a))
