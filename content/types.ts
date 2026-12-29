/** Формат учебного содержания. Здесь только данные: ни экрана, ни алгоритма. */

/** Занятие, которое человек выбирает на главном экране. */
export type Activity = 'count' | 'figures'

export interface Topic {
  id: string
  /** Название для составителей. На экран не выводится никогда. */
  internalName: string
  activity: Activity
  /** fact: набор отдельных фактов, каждый нужно помнить. method: приём с несколькими видами задач. */
  kind: 'fact' | 'method'
  requires: string[]
  /** Начало фразы о себе: «Умножаешь» + «быстрее, чем неделю назад». */
  selfPhrase: string
  /** Об отдельных фактах темы главный экран молчит: похвала за 2 × 2 взрослому обидна. */
  quiet?: boolean
  /** Решается в несколько шагов: скорость не меряется, важна только верность. */
  untimed?: boolean
  /** Углублённые задачи к теме, стоящей в requires. Открываются, когда она освоена, и ничего за собой не держат. */
  deep?: boolean
  /** Знакомство с темой: идёт перед первым примером. */
  lesson: Lesson
  /** Откуда это взялось: идёт после правила и между примерами. */
  story: Story
  forms: Form[]
}

/** Кто, зачем и как до этого додумался. Не доказательство. Источники лежат в sources.json. */
export interface Story {
  /** Заголовок с неожиданностью, ради которой хочется читать. */
  title: string
  pages: Page[]
  ways: Way[]
  facts: Fact[]
}

/** Не из учебника: чужой или забытый приём, как это делает компьютер, куда мысль ведёт дальше. */
export interface Way {
  id: string
  title: string
  pages: Page[]
}

/** Неподвижная картинка знакомства. draw только для scheme, запись описана в ui/scheme.tsx. */
export interface Picture { kind: Scene['kind']; with: Record<string, number>; names?: Record<string, string>; draw?: string }

/** Одна страница рассказа: то, на что смотрят, и две-три фразы. */
export interface Page {
  text: string
  /** Запись крупно: как это выглядело тогда или выглядит сейчас. Перенос строки разделяет строки. */
  show?: string
  /** Неподвижная картинка из тех же, что в знакомстве. */
  picture?: Picture
  /** Неподвижный рисунок к приёму, имя из ui/drawings.tsx. */
  drawing?: string
  /** Сцена к рассказу: имя из ui/scenes и, после двоеточия, надпись на ней. */
  scene?: string
}

/** Полная история темы: то, что за кнопкой «Подробнее». Собирается из docs/stories/full, правила в docs/full.md. */
export interface Full {
  /** after: после какого абзаца стоит запись show, обычно после первого. picture вместо сцены там, где нужен чертёж. */
  parts: { title: string; text: string[]; show?: string; after?: number; scene?: string; picture?: Picture }[]
  /** Чего не знают или о чём спорят. */
  unknown?: string
  sources: { title: string; url: string }[]
}

/** Факт на одну-две фразы. */
export interface Fact extends Page { id: string }

/** Вопрос, живая картинка и правило, которое человек увидел сам. */
export interface Lesson {
  hook: string
  scenes: Scene[]
  rule: string
}

/** Одна картинка: человек двигает её, пока не достигнет цели. */
export interface Scene {
  /** Что сделать. */
  say: string
  kind: 'line' | 'twin' | 'grid' | 'bar' | 'folds' | 'chain' | 'tiles' | 'balance' | 'parabola' | 'triangle' | 'pyth' | 'tilt'
    | 'plot' | 'pairs' | 'stairs' | 'halves' | 'corners' | 'fan' | 'wheel' | 'slices' | 'grow' | 'cubes' | 'swing'
    | 'places' | 'rows' | 'hops' | 'cover' | 'columns' | 'scheme' | 'digits' | 'cutcube' | 'dial' | 'pay' | 'venn' | 'marks' | 'dice'
  /** Что двигается: имя, границы, начало и ручка картинки. slider: обычный ползунок под картинкой. */
  drag: Record<string, { on: string; from: number; to: number; start: number }>
  /** Из чего собрана картинка: формулы от того, что двигается. */
  with: Record<string, string>
  /** Только для scheme: что провести между точками, запись описана в ui/scheme.tsx. */
  draw?: string
  /** Подписи на картинке, если они нужны. */
  names?: Record<string, string>
  /** Числа под картинкой, меняются вместе с ней. */
  live: string
  /** Когда цель достигнута. */
  goal: string
  /** Что человек только что увидел. */
  seen: string
}

export interface Form {
  id: string
  /** 1 легче, 3 труднее. В углублённых задачах 3: две мысли сразу, 4: нужна догадка. Правила в docs/deep.md. */
  tier: 1 | 2 | 3 | 4
  /** Имя переменной и границы, включая концы. */
  vars: Record<string, [number, number]>
  /** Условия, которые должны выполняться все сразу. */
  where?: string[]
  /** Текст примера, запись описана в engine/expr.ts. □ это место ответа; если его нет, в конце встаёт «= □». */
  prompt: string
  answer: string
  /** Знаменатель: ответ равен answer/over. Дробь приложение сокращает само. */
  over?: string
  /** Нецелый ответ пишется с запятой, а не дробью с чертой. */
  decimal?: boolean
  figure?: Figure
  /** Что считается одним фактом. Если не задано, фактом считается сама форма. */
  fact?: string
  /** Сколько секунд сверх набора ответа отводится на обдумывание. Если скорость не меряется, это обычная длительность. */
  extraSeconds: number
  /** Решение по шагам, показывается после ошибки. */
  steps: string[]
  mistakes: Mistake[]
}

export interface Mistake {
  /** Какой неверный ответ получается, answer/over. */
  answer: string
  over?: string
  /** Условие, при котором этот разбор уместен. */
  when?: string
  /** Что произошло, одной фразой для человека. Числа подставляются так же, как в шагах. */
  note: string
  /** Тема, которую стоит подкрепить. */
  weak?: string
}

/** Чертёж к задаче. Рисуется по размерам, поэтому похож на правду. Искомое подписано «?». */
export interface Figure {
  /**
   * rect прямоугольник, triangle треугольник с высотой, right треугольник с прямым углом, corner прямоугольник без угла:
   *   размеры w ширина, h высота, cw и ch вырезанный угол, at где стоит высота (доля ширины);
   *   подписи w, h, cw, ch, d (наклонная сторона или диагональ), s (внутри фигуры), a (острый угол внизу).
   * angles треугольник по нижним углам A и B, same: боковые стороны равны; outside он же с продолженным низом и углом D снаружи;
   * beside два угла вдоль линии; parallel линия поперёк двух параллельных: A наверху, D внизу.
   * circle круг с радиусом r или поперечником d; slice кусок круга с углом g; ring кольцо, share: радиус дырки к радиусу круга.
   * pair две одинаковые формы: w и h у маленькой, W и H у большой; cut треугольник с линией вдоль низа: t и u части стороны, s линия, W низ.
   * plot прямая на клетках через точки (x1; y1) и (x2; y2), подписи p и q отмечают сами точки.
   * points до трёх точек на клетках с именами p, q, r; join 1: соединить по порядку, 2: ещё и замкнуть.
   * plot с over: кривая y = over/x, точка (x1; y1) подписана p.
   * scheme любая фигура по точкам: в size места точек Ax, Ay, в draw что провести, подписи по именам точек. Запись описана в ui/scheme.tsx.
   *   Масштаб один на весь рисунок: подписанные длины и углы сверяет тест. Если рисунок нарочно не в масштабе, поставь в size free: "1".
   * chart четыре столбика высотой a, b, c, d до 10 с подписями снизу; box коробка: w ширина, d глубина, h высота.
   */
  kind: 'rect' | 'triangle' | 'right' | 'corner' | 'angles' | 'outside' | 'beside' | 'parallel' | 'circle' | 'slice' | 'ring' | 'pair' | 'cut' | 'plot'
    | 'points' | 'chart' | 'box' | 'scheme'
  size: Record<string, string>
  draw?: string
  labels: Record<string, string>
}
