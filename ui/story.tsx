import { useState } from 'preact/hooks'
import type { Page } from '../content/types'
import type { Piece } from '../engine/story'
import { Formula } from './formula'
import { models, VIEW } from './models'
import { glue } from './text'

const Picture = ({ kind, with: numbers, names = {} }: NonNullable<Page['picture']>) => {
  const Model = models[kind]
  return <svg class="model still-life" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`} aria-hidden="true"><Model v={numbers} hold={{}} names={names} onRest={() => {}} /></svg>
}

/** Рассказ: история темы по страницам или один факт. Уйти к примерам можно с любой страницы. */
export function StoryView({ piece, onDone }: { piece: Piece; onDone: (finished: boolean) => void }) {
  const [at, setAt] = useState(0)
  const pages: Page[] = piece.story?.pages ?? [piece.fact!]
  const page = pages[at]!
  const last = at === pages.length - 1

  return (
    <div class="story">
      <div class="page" key={at} aria-live="polite">
        {at === 0 && (piece.story ? <h1><Formula text={glue(piece.story.title)} /></h1> : <p class="aside">Кстати</p>)}
        {page.show && <p class="show">{page.show.split('\n').map((line, i) => <span key={i}><Formula text={glue(line)} /></span>)}</p>}
        {page.picture && <Picture {...page.picture} />}
        <p class="read"><Formula text={glue(page.text)} /></p>
      </div>
      <div class="foot-button">
        <button class="button" onClick={() => (last ? onDone(true) : setAt(at + 1))}>{last ? 'К примерам' : 'Дальше'}</button>
        {pages.length > 1 && (at > 0
          ? <button class="button bare" onClick={() => setAt(at - 1)}>Назад</button>
          : <button class="button bare" onClick={() => onDone(false)}>Сразу к примерам</button>)}
      </div>
    </div>
  )
}
