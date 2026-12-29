import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks'
import { topics } from '../content'
import type { Activity } from '../content/types'
import { lamps, practiceDays, selfLine } from '../engine/insight'
import { needsPlacement, openActivities, placementBegun, placementResult } from '../engine/placement'
import { isKnown, isOpen, replay } from '../engine/replay'
import { createRng } from '../engine/rng'
import { heardStories, type Piece } from '../engine/story'
import type { LogEvent } from '../engine/types'
import { backupDue, makeBackup, readBackup } from '../storage/backup'
import type { Log } from '../storage/log'
import { createSaver } from '../storage/saver'
import { isEmpty, type Key } from './attempt'
import { now, randomSeed, today, workOffline } from './device'
import { askFile, giveFile } from './files'
import { Home, type HomeView } from './home'
import { Cross } from './icons'
import { LessonView } from './lesson'
import { createMeasure, needsMeasure, type Measure } from './measure'
import { Measuring } from './measuring'
import { dive, surface } from './motion'
import { Pad } from './pad'
import { createPlacing, type Placing } from './placing'
import { Invite, PlacingView } from './placing-view'
import { Library, Reader } from './reader'
import { createSession, type Session } from './session'
import { Alert, Settings, type Question } from './settings'
import { Deep } from './deep'
import { Solve } from './solve'
import { StoryView } from './story'
import { backupName, dateText } from './text'

/** Коротких примеров в одном подходе: две-три минуты. */
const SET_LENGTH = 20

type Work =
  | { kind: 'solve'; session: Session; lampsBefore: number }
  | { kind: 'measure'; measure: Measure; again: boolean }
  /** Стартовый тест. Пока placing пуст, на экране приглашение. */
  | { kind: 'place'; placing: Placing | null; again: boolean }

export interface Start { log: Log; events: LogEvent[]; lastBackup: number | null }

export function App({ start: { log, events, lastBackup: savedBefore } }: { start: Start }) {
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  const saver = useMemo(() => createSaver(log.add, () => redraw(0)), [])
  /** Не состояние, а ссылка: главный экран перечитывается в том же действии, где копия меняется. */
  const lastBackup = useRef(savedBefore)
  const [justSaved, setJustSaved] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [question, setQuestion] = useState<Question | null>(null)
  const [library, setLibrary] = useState(false)
  /** Полная история, открытая поверх рассказа или списка. */
  const [reading, setReading] = useState<Piece | null>(null)
  const moving = useRef(false)
  const [activity, setActivity] = useState<Activity>('count')

  const newMeasure = (again: boolean): Work => ({
    kind: 'measure', again,
    measure: createMeasure({ save: (event) => { events.push(event); saver.save([event]) }, now, today, rng: createRng(randomSeed()), onChange: () => redraw(0) }),
  })
  const deps = () => ({ topics, events, save: saver.save, now, today, rng: createRng(randomSeed()), onChange: () => redraw(0) })
  const newSession = (): Work => ({
    kind: 'solve',
    lampsBefore: lamps(events, replay(topics, events)).length,
    session: createSession({ ...deps(), activity }),
  })
  /** Первое занятие начинается с вопроса, что человек уже помнит. */
  const begin = (): Work => (needsPlacement(events) ? { kind: 'place', placing: null, again: false } : newSession())
  const skipPlacement = () => {
    // Что тест уже успел подтвердить, остаётся подтверждённым.
    const added = placementResult(topics, replay(topics, events), events, Date.now(), today())
    events.push(...added)
    saver.save(added)
    setWork(newSession())
  }
  const [work, setWork] = useState<Work | null>(() => (needsMeasure(events) ? newMeasure(false) : null))

  const readHome = (before?: number): HomeView => {
    const progress = replay(topics, events)
    const lit = lamps(events, progress)
    const due = backupDue(lastBackup.current, events.find((e) => e.type === 'answer')?.at ?? null, Date.now())
    return {
      line: selfLine(topics, events, today()),
      days: practiceDays(progress),
      lamps: lit,
      fresh: before === undefined ? 0 : Math.max(0, lit.length - before),
      choices: openActivities(topics, (topic) => isOpen(topic, progress) || isKnown(progress.topics[topic.id])),
      stories: heardStories(topics, progress),
      notice: saver.failed() ? 'Последние ответы не записались. Сохрани копию' : due ? 'Сохрани копию ответов на случай потери телефона' : null,
    }
  }
  const [home, setHome] = useState(readHome)

  /** Пока идёт переход, второе нажатие ничего не запускает. */
  const move = async (go: () => Promise<void>) => {
    if (moving.current) return
    moving.current = true
    try { await go() } finally { moving.current = false }
  }
  const solve = () => void move(() => dive(() => setWork(begin())))
  const leave = () => void move(async () => {
    if (work && work.kind !== 'solve' && work.again) {
      setHome(readHome())
      setWork(null)
      setSheet(true)
      return
    }
    const view = readHome(work?.kind === 'solve' ? work.lampsBefore : undefined)
    await surface(() => { setHome(view); setWork(null) })
  })

  useEffect(() => {
    const changed = () => {
      if (document.hidden) {
        if (work?.kind === 'solve') work.session.hidden()
        if (work?.kind === 'measure') work.measure.hidden()
        if (work?.kind === 'place') work.placing?.hidden()
      } else {
        saver.retry()
        if (!work) setHome(readHome())
      }
    }
    document.addEventListener('visibilitychange', changed)
    return () => document.removeEventListener('visibilitychange', changed)
  })

  const press = useCallback((key: Key | 'ok') => {
    const target = work?.kind === 'solve' ? work.session : work?.kind === 'measure' ? work.measure : work?.placing
    if (key === 'ok') target?.ok()
    else target?.key(key)
  }, [work])

  const failed = (error: unknown, otherwise: string) =>
    setQuestion({ title: 'Не получилось', text: error instanceof Error && /[а-яё]/i.test(error.message) ? error.message : otherwise })

  const save = async () => {
    const at = Date.now()
    try {
      if (!await giveFile(backupName(at), makeBackup(events, at))) return
    } catch (error) {
      return failed(error, 'Файл не сохранился. Попробуй ещё раз.')
    }
    lastBackup.current = at
    setJustSaved(true)
    setHome((view) => ({ ...view, notice: null }))
    await log.markBackup(at).catch(() => {})
  }

  const restore = async () => {
    try {
      const text = await askFile()
      if (text === null) return
      const copy = readBackup(text)
      // Пробный пересчёт: если копия не читается целиком, нынешний прогресс не трогаем.
      replay(topics, copy.events)
      const hasProgress = events.some((e) => e.type === 'answer')
      setQuestion({
        title: copy.savedAt === null ? 'Вернуть прогресс из копии?' : `Вернуть прогресс от ${dateText(copy.savedAt, Date.now())}?`,
        text: hasProgress
          ? 'Нынешний прогресс заменится копией. Сначала приложение предложит сохранить нынешние ответы в отдельный файл.'
          : 'На этом телефоне примеров ещё не решали, поэтому ничего не потеряется.',
        yes: { label: 'Вернуть', act: () => void replaceWith(copy.events, copy.savedAt, hasProgress) },
      })
    } catch (error) {
      failed(error, 'Файл не открылся. Попробуй ещё раз.')
    }
  }

  const replaceWith = async (copy: LogEvent[], savedAt: number | null, keepCurrent: boolean) => {
    const at = Date.now()
    try {
      if (keepCurrent && !await giveFile(backupName(at), makeBackup(events, at))) {
        return setQuestion({ title: 'Ничего не изменилось', text: 'Всё осталось как было: без файла с нынешними ответами приложение ничего не заменяет.' })
      }
    } catch (error) {
      return failed(error, 'Нынешний прогресс не удалось сохранить в файл, поэтому он остался на месте.')
    }
    try {
      await log.replaceAll(copy)
    } catch {
      return setQuestion({ title: 'Не получилось', text: 'Телефон не смог записать копию. Прежний прогресс на месте.' })
    }
    saver.clear()
    events.length = 0
    for (const event of copy) events.push(event)
    if (savedAt !== null) {
      lastBackup.current = savedAt
      await log.markBackup(savedAt).catch(() => {})
    }
    setJustSaved(false)
    setHome(readHome())
    setSheet(false)
  }

  const solving = work?.kind === 'solve' ? work.session.view() : null
  const measuring = work?.kind === 'measure' ? work.measure.view() : null
  const placing = work?.kind === 'place' ? work.placing?.view() ?? null : null
  const share = solving ? solving.done / SET_LENGTH : measuring?.share ?? placing?.share ?? 0
  const input = solving?.input ?? measuring?.input ?? placing?.input ?? ''
  /** Новая версия открывает страницу заново, поэтому встаёт только на главном экране или до первого набранного числа. */
  const calm = useRef<() => boolean>(() => false)
  calm.current = () => (!work || (events.length === 0 && share === 0 && isEmpty(input))) && !sheet && !library && !reading && !question && !moving.current && saver.settled()
  useEffect(() => workOffline(() => calm.current()), [])
  /** Каждое сделанное дело это точка пути. После ошибки камера ждёт у прежней точки, пока не набран верный ответ. */
  const point = events.reduce((sum, e) => sum + Number(e.type === 'answer' || e.type === 'lesson' || e.type === 'told'), 0)
    - Number(solving?.phase === 'wrong' || (solving?.phase === 'lesson' && solving.again)) + 12 * (measuring?.share ?? placing?.share ?? 0)
  const scene = solving ? `${solving.phase} ${solving.task.topic} ${solving.task.prompt}` : `${work?.kind} ${measuring?.done} ${placing?.task?.prompt}`
  /** Знакомство, рассказ и приглашение занимают экран целиком. */
  const typing = work !== null && solving?.phase !== 'lesson' && solving?.phase !== 'story' && !(work.kind === 'place' && !placing)

  return (
    <div id="app" class={`${sheet ? 'sheeted' : ''} ${question ? 'asked' : ''}`}>
      <div class="layer" inert={sheet || question !== null || library || reading !== null}>
        <Home view={home} on={!work} activity={activity} onChoose={setActivity} onStart={solve} onStories={() => setLibrary(true)} onSettings={() => setSheet(true)} />
        <main class={`screen ${work ? 'on' : ''}`} id="solve">
          <Deep point={point} scene={scene} on={work !== null} />
          <div class="bar">
            {work && !(work.kind === 'measure' && !work.again) && <button class="round glass" aria-label="Закончить" onClick={leave}><Cross /></button>}
          </div>
          <div class="strip" aria-hidden="true"><i style={{ transform: `translateX(${(Math.min(1, share) - 1) * 100}%)` }} /></div>
          {solving?.phase === 'lesson' && work?.kind === 'solve' && (
            <LessonView key={solving.task.topic} lesson={solving.lesson} again={solving.again} onDone={work.session.met} />
          )}
          {solving?.phase === 'story' && solving.piece && work?.kind === 'solve' && (
            <StoryView key={`${solving.piece.topic}/${solving.piece.id}`} piece={solving.piece} onDone={work.session.heard} onMore={setReading} />
          )}
          {solving && solving.phase !== 'lesson' && solving.phase !== 'story' && work?.kind === 'solve' && (
            <Solve
              view={solving} saveFailed={saver.failed()} onRecall={work.session.recall}
              onNext={() => (solving.done >= SET_LENGTH ? leave() : work.session.next())}
            />
          )}
          {measuring && work?.kind === 'measure' && (
            <Measuring view={measuring} again={work.again} onDone={() => (work.again ? leave() : setWork(begin()))} />
          )}
          {work?.kind === 'place' && (work.placing && placing
            ? <PlacingView view={placing} placing={work.placing} again={work.again} onDone={() => (work.again ? leave() : setWork(newSession()))} />
            : <Invite begun={placementBegun(events, today())} onStart={() => setWork({ ...work, placing: createPlacing(deps()) })} onSkip={work.again ? null : skipPlacement} />
          )}
          {typing && <Pad empty={isEmpty(input)} wide={solving?.wide ?? work.kind === 'place'} onKey={press} />}
        </main>
      </div>
      <div class="layer aside">
        <Library open={library} stories={home.stories} onOpen={setReading} onBack={() => setLibrary(false)} />
        <Reader story={reading} onBack={() => setReading(null)} />
      </div>
      <div class="layer over" inert={!sheet || question !== null}>
        <Settings
          open={sheet} saved={justSaved ? 'только что' : lastBackup.current === null ? '' : dateText(lastBackup.current, Date.now())}
          onSave={() => void save()} onRestore={() => void restore()} onClose={() => setSheet(false)}
          onMeasure={() => { setSheet(false); setWork(newMeasure(true)) }}
          onPlace={() => { setSheet(false); setWork({ kind: 'place', placing: null, again: true }) }}
        />
      </div>
      <Alert question={question} onClose={() => setQuestion(null)} />
      <canvas id="fall" aria-hidden="true" />
    </div>
  )
}
