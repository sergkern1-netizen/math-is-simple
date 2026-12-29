import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { loadFull } from '../content/full'
import type { Full } from '../content/types'
import type { Piece } from '../engine/story'
import far from '../design/nebula/far.webp'
import { Formula } from './formula'
import { Back, Go } from './icons'
import { SceneArt } from './scenes'
import { Picture } from './story'
import { glue } from './text'

/** Полоса у левого края, с которой начинается жест «назад». */
const EDGE = 28

/** Экран, который выезжает справа. Уйти с него можно кнопкой или движением пальца от левого края, как везде на iPhone. */
function Pushed({ id, open, title, onBack, children }: { id: string; open: boolean; title: string; onBack: () => void; children: ComponentChildren }) {
  const box = useRef<HTMLElement>(null)
  const drag = useRef<{ x: number; at: number; moved: number } | null>(null)
  const end = (e: PointerEvent) => {
    if (!drag.current) return
    const { moved, at } = drag.current
    drag.current = null
    void box.current!.offsetHeight
    box.current!.style.transition = box.current!.style.transform = ''
    if (moved > box.current!.offsetWidth * 0.4 || (moved > 30 && moved / (e.timeStamp - at) > 0.5)) onBack()
  }
  return (
    <main class={`screen pushed ${open ? 'on' : ''}`} id={id} ref={box} aria-label={title} inert={!open}>
      <img class="mist" alt="" src={far} draggable={false} />
      {children}
      <div class="bar"><button class="round glass" aria-label="Назад" onClick={onBack}><Back /></button></div>
      <div
        class="edge" style={{ width: `${EDGE}px` }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, at: e.timeStamp, moved: 0 }
          e.currentTarget.setPointerCapture(e.pointerId)
          box.current!.style.transition = 'none'
        }}
        onPointerMove={(e) => {
          if (!drag.current) return
          drag.current.moved = Math.max(0, e.clientX - drag.current.x)
          box.current!.style.transform = `translateX(${drag.current.moved}px)`
        }}
        onPointerUp={end} onPointerCancel={end}
      />
    </main>
  )
}

const lines = (text: string) => text.split('\n').map((line, i) => <span key={i}><Formula text={glue(line)} /></span>)

/** Сама статья: история от задачи, с которой всё началось, до того, как это живёт сейчас. */
export const Article = ({ title, full: { parts, unknown, sources } }: { title: string; full: Full }) => (
  <article class="long">
    <h1><Formula text={glue(title)} /></h1>
    {parts.map((part) => (
      <section key={part.title}>
        {part.scene && <SceneArt scene={part.scene} />}
        {part.picture && <Picture {...part.picture} />}
        <h2><Formula text={glue(part.title)} /></h2>
        {part.text.map((text, i) => [
          <p key={i}><Formula text={glue(text)} /></p>,
          // Запись стоит после абзаца, который говорит, на что смотреть.
          i + 1 === (part.after ?? 1) && part.show && <p class="show" key="show">{lines(part.show)}</p>,
        ])}
      </section>
    ))}
    {unknown && <section class="unknown"><h2>Чего не знают</h2><p><Formula text={glue(unknown)} /></p></section>}
    <details class="sources">
      <summary>Откуда это известно<Go /></summary>
      <ul>{sources.map(({ title: name, url }) => <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{name}</a></li>)}</ul>
    </details>
  </article>
)

/** Полная история темы. topic пуст, пока её никто не открыл. */
export function Reader({ story, onBack }: { story: Piece | null; onBack: () => void }) {
  const [all, setAll] = useState<Record<string, Full> | 'failed' | null>(null)
  // Пока экран уезжает, статья на нём остаётся.
  const last = useRef<Piece | null>(null)
  if (story) last.current = story
  const shown = last.current

  useEffect(() => {
    if (!story || (all && all !== 'failed')) return
    setAll(null)
    loadFull().then(setAll, () => setAll('failed'))
  }, [story])

  const full = shown && all && all !== 'failed' ? all[shown.topic] : undefined
  return (
    <Pushed id="read" open={story !== null} title="Полная история" onBack={onBack}>
      <div class="scroll" key={shown?.topic}>
        {shown && full && <Article title={shown.title!} full={full} />}
        {all === 'failed' && <p class="lost">История не открылась. Закрой приложение, открой его заново с интернетом, и она появится.</p>}
      </div>
    </Pushed>
  )
}

/** Уже рассказанные истории: вернуться и перечитать. Сколько их всего и что впереди, здесь не говорится. */
export function Library({ open, stories, onOpen, onBack }: { open: boolean; stories: Piece[]; onOpen: (story: Piece) => void; onBack: () => void }) {
  return (
    <Pushed id="library" open={open} title="Истории" onBack={onBack}>
      <div class="scroll">
        <div class="long">
          <h1>Истории</h1>
          <ul class="group">
            {stories.map((story) => <li key={story.topic}><button class="row" onClick={() => onOpen(story)}><span><Formula text={glue(story.title!)} /></span><Go /></button></li>)}
          </ul>
        </div>
      </div>
    </Pushed>
  )
}
