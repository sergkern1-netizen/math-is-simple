import type { ComponentChildren } from 'preact'
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks'
import type { Task } from '../engine/types'
import { Figure } from './figure'
import { Formula } from './formula'
import { Go } from './icons'
import type { SolveView } from './session'
import { duration, wait } from './motion'
import { glue, seconds, speak, withMinus } from './text'

/** Необычно длинное число чуть уменьшает пример, а не вылезает за край. */
function fit(line: HTMLElement): void {
  line.style.fontSize = ''
  // У системного шрифта ширина буквы зависит от размера, поэтому с проверкой.
  for (let tries = 0; tries < 4; tries++) {
    const need = [...line.children].reduce((sum, child) => sum + child.getBoundingClientRect().width, 0) + 2
    if (need <= line.clientWidth) return
    line.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(line).fontSize) * line.clientWidth / need)}px`
  }
}

/** Меньше этого слова читать тяжело: такая строка лучше перенесётся. */
const SMALL = 0.88
/** Строки словами задуманы целыми. Если самой длинной чуть не хватает места, все они немного уменьшаются. */
function fitWords(lines: HTMLElement[]): void {
  // Абзац достаётся следующей задаче вместе с размером прошлой, поэтому сначала он сбрасывается.
  for (const el of lines) el.style.cssText = 'white-space:nowrap'
  const share = Math.min(1, ...lines.map((el) => el.clientWidth / (el.firstElementChild!.getBoundingClientRect().width + 1)))
  const size = share < 1 && share >= SMALL ? `${Math.floor(parseFloat(getComputedStyle(lines[0]!).fontSize) * share * 10) / 10}px` : ''
  for (const el of lines) { el.style.whiteSpace = ''; el.style.fontSize = size }
}

/** Строки условия из одних знаков одного размера, и строка с ответом не крупнее их. */
function fitWidth(exam: HTMLElement): void {
  const given = [...exam.querySelectorAll<HTMLElement>('.tell.math')]
  const line = exam.querySelector<HTMLElement>('.eq')!
  fitWords([...exam.querySelectorAll<HTMLElement>('.tell:not(.math)')])
  given.forEach(fit)
  fit(line)
  if (!given.length) return
  const size = (el: HTMLElement) => parseFloat(getComputedStyle(el).fontSize)
  const least = Math.min(...given.map(size))
  for (const el of given) el.style.fontSize = `${least}px`
  if (size(line) > least) line.style.fontSize = `${least}px`
}

/** Сколько оставить до клавиатуры, а в стартовом тесте до кнопки «Не знаю». */
const GAP = 8
const PASS_GAP = 62
/**
 * Длинная задача с разбором помещается над клавиатурой: сначала текст уступает по размеру в два шага,
 * а если и этого мало, условие с разбором прокручиваются.
 */
function settle(exam: HTMLElement): void {
  const stage = exam.parentElement!
  const read = exam.scrollTop
  const room = stage.clientHeight - (stage.querySelector('.pass') ? PASS_GAP : GAP)
  for (const step of ['', '1', '2', 'scroll']) {
    exam.dataset.fit = step
    fitWidth(exam)
    if (step === 'scroll' || exam.offsetTop + exam.offsetHeight <= room) break
  }
  exam.scrollTop = read
}

/** Луч сжимается к центру за время личной цели и просто гаснет. */
function Ray({ ms }: { ms: number }) {
  const ray = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const shrink = ray.current!.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: ms, fill: 'forwards' })
    return () => shrink.cancel()
  }, [])
  return <i ref={ray} />
}

/** Дробь набирается сразу этажами: сначала верх, после черты низ. */
function TypedFraction({ input }: { input: string }) {
  const [top, bottom] = input.replace('-', '').split('/')
  return <>{input.startsWith('-') && '−'}<span class="frac"><span>{top}</span><span>{bottom || '\u2007'}</span></span></>
}

export const Typed = ({ input, lit = false }: { input: string; lit?: boolean }) => (
  <><span class={lit ? 'lit' : ''}>{input.includes('/') ? <TypedFraction input={input} /> : withMinus(input)}</span>{!lit && <span class="caret" />}</>
)

/** Дробь занимает место одного числа, а знаки записи не видны. */
const sizeOf = (text: string): string => {
  const { length } = text.replace(/(\d+)\/\d+/g, '$1').replace(/[\^□]/g, '')
  return length > 8 ? 'l' : length > 5 ? 'm' : ''
}
/** Всё, кроме последней строки, это условие. Без места ответа в тексте он дописывается в конец. */
function linesOf(prompt: string): { given: string[]; line: string } {
  const lines = prompt.split('\n')
  const line = lines.pop()!
  return { given: lines, line: prompt.includes('□') ? line : `${line} = □` }
}

/** Условие, чертёж и строка с ответом. Одинаковы в занятии и в стартовом тесте. */
export function Exam({ task, input, lit = false, children }: { task: Task; input: string; lit?: boolean; children: ComponentChildren }) {
  const exam = useRef<HTMLDivElement>(null)
  const { given, line: last } = linesOf(task.prompt)

  useLayoutEffect(() => settle(exam.current!))
  // Запасной шрифт на компьютере может загрузиться после первого примера.
  useEffect(() => { void document.fonts?.ready.then(() => exam.current && settle(exam.current)) }, [])

  return (
    <div class={`exam ${task.figure ? 'drawn' : ''}`} ref={exam}>
      {task.figure && <Figure {...task.figure} />}
      {given.map((text, i) => <p key={i} class={/[а-яё]/i.test(text) ? 'tell' : 'tell math'}><span><Formula text={glue(text)} /></span></p>)}
      <div class={`eq ${given.length || task.figure ? 's' : sizeOf(last)}`} role="math" aria-label={speak(`${given.join('. ')} ${last}`)}>
        <span><Formula text={glue(last)} slot={<Typed input={input} lit={lit} />} /></span>
      </div>
      {children}
    </div>
  )
}

export function Solve({ view, saveFailed, onNext, onRecall }: { view: SolveView; saveFailed: boolean; onNext: () => void; onRecall: () => void }) {
  const stage = useRef<HTMLDivElement>(null)
  const { task, phase, goalMs, untimed, deep, tookMs, given, hint, missed, note, input } = view
  const right = phase === 'right'

  // Верный ответ недолго светится, потом пример сам сменяется следующим.
  useEffect(() => {
    if (!right) return
    let left = false
    void (async () => {
      await wait(duration('--t-hold-right'))
      if (left) return
      stage.current?.classList.add('swap')
      await wait(duration('--t-fade') * 0.6)
      if (left) return
      onNext()
      stage.current?.classList.remove('swap')
    })()
    return () => { left = true }
  }, [right, task])

  return (
    <div class="stage" ref={stage}>
      <Exam task={task} input={input} lit={right}>
        <div class="beam">
          {phase === 'input' && goalMs !== null && <Ray key={task} ms={goalMs} />}
          {right && <i key="full" />}
        </div>
        {given === null
          ? (
            <div class="status" role="status">
              {right ? <><b>Верно{tookMs !== null && ','}</b>{tookMs !== null && ` ${seconds(tookMs)}`}</>
                : hint ? <b>{hint}</b> : saveFailed ? 'Ответы не записываются. Сохрани копию в настройках'
                  : deep ? 'тут стоит подумать, можно с листком' : untimed ? 'здесь скорость не важна' : goalMs === null ? 'сейчас время не считается' : `твоя цель ${seconds(goalMs)}`}
            </div>
          )
          : (
            <div class="fix" role="status">
              <div class="why"><Formula text={glue(`Не ${withMinus(given)}. ${(note ?? 'Вот как посчитать').replace(/\.$/, '')}`)} /></div>
              <ol>{task.steps.map((step, i) => <li key={i}><Formula text={glue(step)} /></li>)}</ol>
              <div class="cue">
                <span>{hint ?? (missed ? 'Ещё не то. Ответ в последней строке' : 'Теперь набери верный ответ')}</span>
                {!right && <button class="recall" aria-label="Посмотреть на картинке" onClick={onRecall}>Картинка<Go /></button>}
              </div>
            </div>
          )}
      </Exam>
    </div>
  )
}
