import type { Vars } from './types'

/**
 * Считает формулы, записанные в учебных данных строкой: «a * b», «a % 10 + b > 10».
 * Свой маленький разбор вместо eval: данные не могут выполнить код, а правила легко повторить на Swift.
 */
type Node = (vars: Vars) => number

export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))

const FUNCTIONS: Record<string, (...args: number[]) => number> = {
  min: Math.min, max: Math.max, abs: Math.abs, floor: Math.floor, round: Math.round, pow: Math.pow, gcd: (a, b) => gcd(a!, b!),
  sqrt: Math.sqrt,
  /** Углы в градусах. */
  sin: (a) => Math.sin(a! * Math.PI / 180), cos: (a) => Math.cos(a! * Math.PI / 180), tan: (a) => Math.tan(a! * Math.PI / 180),
  acos: (a) => Math.acos(a!) * 180 / Math.PI, atan: (a) => Math.atan(a!) * 180 / Math.PI,
}

const LEVELS: Record<string, (a: number, b: number) => number>[] = [
  { '||': (a, b) => (a || b ? 1 : 0) },
  { '&&': (a, b) => (a && b ? 1 : 0) },
  { '==': (a, b) => (a === b ? 1 : 0), '!=': (a, b) => (a !== b ? 1 : 0) },
  { '<=': (a, b) => (a <= b ? 1 : 0), '>=': (a, b) => (a >= b ? 1 : 0), '<': (a, b) => (a < b ? 1 : 0), '>': (a, b) => (a > b ? 1 : 0) },
  { '+': (a, b) => a + b, '-': (a, b) => a - b },
  { '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => a % b },
]

const cache = new Map<string, Node>()

function parse(text: string): Node {
  const tokens = text.match(/\d+(?:\.\d+)?|[a-z]\w*|\|\||&&|[=!<>]=|\S/gi) ?? []
  let at = 0
  const fail = (): never => { throw new Error(`Не разобрать формулу «${text}»`) }
  const expect = (token: string) => { if (tokens[at++] !== token) fail() }

  const level = (depth: number): Node => {
    const operators = LEVELS[depth]
    if (!operators) return unary()
    let left = level(depth + 1)
    for (;;) {
      const token = tokens[at]
      if (token === undefined || !Object.hasOwn(operators, token)) return left
      at++
      const [a, b, run] = [left, level(depth + 1), operators[token]!]
      left = (vars) => run(a(vars), b(vars))
    }
  }

  const unary = (): Node => {
    if (tokens[at] !== '-') return atom()
    at++
    const inner = unary()
    return (vars) => 0 - inner(vars)
  }

  const atom = (): Node => {
    const token = tokens[at++]
    if (token === undefined) return fail()
    if (/^\d/.test(token)) { const value = Number(token); return () => value }
    if (token === '(') { const inner = level(0); expect(')'); return inner }
    if (!/^[a-z]/i.test(token)) return fail()
    if (tokens[at] === '(' && Object.hasOwn(FUNCTIONS, token)) {
      at++
      const args = [level(0)]
      while (tokens[at] === ',') { at++; args.push(level(0)) }
      expect(')')
      return (vars) => FUNCTIONS[token]!(...args.map((arg) => arg(vars)))
    }
    return (vars) => {
      if (!Object.hasOwn(vars, token)) throw new Error(`Неизвестное имя «${token}» в формуле «${text}»`)
      return vars[token]!
    }
  }

  const root = level(0)
  if (at !== tokens.length) fail()
  return root
}

export function evaluate(text: string, vars: Vars): number {
  let node = cache.get(text)
  if (!node) cache.set(text, (node = parse(text)))
  return node(vars)
}

/** Число для экрана: с настоящим минусом, а не с дефисом, и с запятой, а не с точкой. */
export const show = (value: number): string => String(value).replace('-', '−').replace('.', ',')

/** Сокращённая дробь: 6 и 8 превращаются в «3/4», 6 и 3 в «2». */
export function fraction(top: number, bottom: number): string {
  const common = gcd(top, bottom) * Math.sign(bottom)
  return bottom === common ? show(top / common) : `${show(top / common)}/${bottom / common}`
}

/** Форма слова рядом с числом: 1 раз, 2 раза, 5 раз, 11 раз, 21 раз. */
function plural(n: number, [one, few, many]: string[]): string {
  const [last, two] = [Math.abs(n) % 10, Math.abs(n) % 100]
  if (two > 10 && two < 20) return many!
  return last === 1 ? one! : last > 1 && last < 5 ? few! : many!
}

/** Всё выражение целиком взято в одни скобки: «(-b)», но не «(a - 5) * b». */
function isWrapped(text: string): boolean {
  if (!text.startsWith('(')) return false
  let depth = 0
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++
    else if (text[i] === ')' && --depth === 0) return i === text.length - 1
  }
  return false
}

/**
 * Подставляет значения в текст.
 *   {a + b}       число
 *   {(a)}         число, отрицательное в скобках: «3 − (−4)»
 *   {+a}          слагаемое со знаком: «+ 5» или «− 5»
 *   {a // b}      сокращённая дробь
 *   {a => b}      дробь и, если она сокращается, равенство: «6/8 = 3/4»
 *   {a ~ раз|раза|раз}  слово в нужной форме: «1 раз», «2 раза», «5 раз»
 * Остальная запись достаётся экрану как есть: 3/4 дробь, x^2 степень, √49 корень, log_2 8 логарифм, □ место ответа.
 */
export function fill(template: string, vars: Vars): string {
  return template.replace(/\{([^}]+)\}/g, (_, raw: string) => {
    const text = raw.trim()
    const [amount, words] = text.split('~')
    if (words !== undefined) return plural(evaluate(amount!, vars), words.trim().split('|'))
    const [top, bottom] = text.split(/\/\/|=>/).map((part, i, all) => (all.length > 1 || i ? evaluate(part, vars) : 0))
    if (bottom !== undefined) {
      const short = fraction(top!, bottom)
      const full = `${show(top!)}/${bottom}`
      return text.includes('//') || short === full ? short : `${full} = ${short}`
    }
    if (text.startsWith('+')) {
      const value = evaluate(text.slice(1), vars)
      return value < 0 ? `− ${show(-value)}` : `+ ${show(value)}`
    }
    const value = evaluate(text, vars)
    return isWrapped(text) && value < 0 ? `(${show(value)})` : show(value)
  // Единица перед буквой не пишется: x, а не 1x.
  }).replace(/(^|[^\d,])1(?=[a-z])/g, '$1')
}
