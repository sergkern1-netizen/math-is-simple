import { SCENE, Sky, type SceneShape } from './kit'
import * as more from './more'
import * as all from './places'
import * as science from './science'
import * as things from './things'

/** Сцены к рассказам: имя, а после двоеточия то, что на сцене написано: «book:1631». */
const { ground: _ground, Man: _man, ...places } = all
export const scenes: Record<string, SceneShape> = { ...things, ...places, ...more, ...science }

export const parseScene = (scene: string) => { const cut = scene.indexOf(':'); return cut < 0 ? { name: scene, note: '' } : { name: scene.slice(0, cut), note: scene.slice(cut + 1) } }

export function SceneArt({ scene }: { scene: string }) {
  const { name, note } = parseScene(scene)
  const Shape = scenes[name]!
  return <svg class="art" viewBox={`0 0 ${SCENE.w} ${SCENE.h}`} aria-hidden="true"><Sky seed={scene}><Shape note={note} /></Sky></svg>
}
