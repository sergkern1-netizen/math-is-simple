import { useState } from 'preact/hooks'
import type { Picture as Still } from '../content/types'
import type { Piece } from '../engine/story'
import { drawings } from './drawings'
import { Formula } from './formula'
import { VIEW } from './grip'
import { models } from './models'
import { SceneArt } from './scenes'
import { glue } from './text'

export const Picture = ({ kind, with: numbers, names = {}, draw }: Still) => {
  const Model = models[kind]
  return <svg class="model still-life" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true"><Model v={numbers} hold={{}} names={names} {...(draw && { draw })} onRest={() => {}} /></svg>
}

const Drawing = ({ name }: { name: string }) => {
  const Shape = drawings[name]!
  return <svg class="model still-life" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true"><Shape /></svg>
}

/**
 * Рассказ: история темы, приём не из учебника или один факт. Уйти к примерам можно с любой страницы.
 * В конце истории кнопка «Подробнее» открывает полную.
 */
export function StoryView({ piece, onDone, onMore }: { piece: Piece; onDone: (finished: boolean) => void; onMore: (piece: Piece) => void }) {
  const [at, setAt] = useState(0)
  const { kind, title, pages } = piece
  const page = pages[at]!
  const last = at === pages.length - 1

  return (
    <div class={`story ${kind}`}>
      <div class="page" key={at} aria-live="polite">
        {page.scene && <SceneArt scene={page.scene} />}
        {at === 0 && kind !== 'story' && <p class="aside">{kind === 'way' ? 'Не из учебника' : 'Кстати'}</p>}
        {at === 0 && title && <h1><Formula text={glue(title)} /></h1>}
        {page.show && <p class="show">{page.show.split('\n').map((line, i) => <span key={i}><Formula text={glue(line)} /></span>)}</p>}
        {page.picture && <Picture {...page.picture} />}
        {page.drawing && <Drawing name={page.drawing} />}
        <p class="read"><Formula text={glue(page.text)} /></p>
      </div>
      <div class="foot-button">
        <button class="button" onClick={() => (last ? onDone(true) : setAt(at + 1))}>{last ? 'К примерам' : 'Дальше'}</button>
        {pages.length > 1 && (at > 0
          ? (
            <div class="pair">
              <button class="button bare" onClick={() => setAt(at - 1)}>Назад</button>
              {last && kind === 'story' && <button class="button soft" onClick={() => onMore(piece)}>Подробнее</button>}
            </div>
          )
          : <button class="button bare" onClick={() => onDone(false)}>Сразу к примерам</button>)}
      </div>
    </div>
  )
}
