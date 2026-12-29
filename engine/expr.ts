import type { Vars } from './types'

/**
 * Считает формулы, записанные в учебных данных строкой: «a * b», «a % 10 + b > 10».
 * Свой маленький разбор вместо eval: данные не могут выполнить код, а правила легко повторить на Swift.
 */
type Node = (vars: Vars) => number

const FUNCTIONS: Record<string, (...args: number[]) => number> = { min: Math.min, max: Math.max, abs: Math.abs, floor: Math.floor }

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

/** Число для экрана: с настоящим минусом, а не с дефисом. */
export const show = (value: number): string => String(value).replace('-', '−')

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

/** Подставляет значения в текст: «{a} − {(-b)}» превращается в «3 − (−4)». */
export function fill(template: string, vars: Vars): string {
  return template.replace(/\{([^}]+)\}/g, (_, raw: string) => {
    const value = evaluate(raw, vars)
    return isWrapped(raw.trim()) && value < 0 ? `(${show(value)})` : show(value)
  })
}
