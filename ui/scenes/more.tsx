import { B, C, chance, G, Light, line, many, N, P, polar, Script, type Point, type SceneShape } from './kit'
import { ground, Man } from './places'

/** Ещё сцены: меры и инструменты, люди за делом, звери. */

/** Десять палочек меняют на один знак десятка. */
export const tally: SceneShape = () => <>{many(10, (i) => <B key={i} x={42 + (i % 5) * 20} y={i < 5 ? 36 : 100} w={7} h={52} r={3.5} c={i % 3 ? 'bd' : 'wm'} />)}<P c="hot-line" d="M160 95H206M206 95l-10 -7M206 95l-10 7" /><P c="thick" d="M232 142V88A28 34 0 0 1 288 88V142" /></>
/** Двое на дороге. */
export const road: SceneShape = ({ note }) => <><P c="md" d="M20 172Q120 96 178 78L190 78Q168 110 214 172Z" /><P c="dash" d="M112 172Q150 112 184 80" /><P c="th" d="M190 78Q250 60 321 74M14 96Q90 60 178 78" /><Light x={246} y={46} r={40} /><C x={246} y={46} r={10} c="pl" /><Man x={92} y={156} k={1.15} /><Man x={152} y={120} k={0.72} c="wm" />{note && <N x={262} y={126} w={100} size={34}>{note}</N>}</>
/** Один у доски, остальные слушают. */
export const lecture: SceneShape = ({ note }) => <><B x={96} y={14} w={184} h={92} r={4} c="dk" />{note ? <N x={188} y={60} w={160} size={32} c="nt hand">{note}</N> : <Script x={122} y={38} w={136} rows={4} gap={14} seed="лекция" />}<Man x={62} y={150} k={1.6} c="wm" /><P d="M74 104L104 78" />{many(6, (i) => <g key={i}><C x={64 + i * 44} y={156 + (i % 2) * 5} r={11} c={i % 2 ? 'bd' : 'md'} /><P c={i % 2 ? 'bd' : 'md'} d={`M${46 + i * 44} 190Q${46 + i * 44} ${168 + (i % 2) * 5} ${64 + i * 44} ${168 + (i % 2) * 5}T${82 + i * 44} 190Z`} /></g>)}</>
/** Микрофон в студии. */
export const mic: SceneShape = ({ note }) => <><Light x={104} y={66} r={70} /><B x={80} y={20} w={48} h={84} r={24} c="bd" /><P c="th" d="M82 40H126M80 54H128M80 68H128M82 82H126" /><P d="M64 66V74A40 40 0 0 0 144 74V66M104 114V152M74 154H134" /><P c="hot-line" d="M158 40Q172 62 158 84M172 28Q194 62 172 96" /><N x={252} y={64} w={96} size={34}>{note}</N></>
/** Линейка; note: что ею отмеряют. */
export const ruler: SceneShape = ({ note }) => <><G x={168} y={122} turn={-4}><B x={-136} y={-22} w={272} h={44} r={4} c="wm" /><P c="ink" d={many(25, (i) => `M${-126 + i * 10.5} -22v${i % 12 === 0 ? 24 : i % 6 === 0 ? 17 : i % 3 === 0 ? 13 : 8}`).join('')} /></G><P c="hot-line" d="M42 88L168 79M42 82v13M168 73v13" /><N x={168} y={42} w={220} size={40}>{note}</N></>
const Die = ({ x, y, turn, dots }: { x: number; y: number; turn: number; dots: number }) => {
  const spots: Point[] = ([[-14, -14], [14, 14], [14, -14], [-14, 14], [-14, 0], [14, 0]] as Point[]).slice(0, dots - (dots % 2))
  return <G x={x} y={y} turn={turn}><P c="dk" d="M-28 28L-18 38H38V-18L28 -28Z" /><B x={-28} y={-28} w={56} h={56} r={9} c="bd" />{spots.map(([a, b], i) => <C key={i} x={a} y={b} r={5} c="pl" />)}{dots % 2 ? <C x={0} y={0} r={5} c="pl" /> : null}</G>
}
/** Кости. */
export const dice: SceneShape = () => <><Die x={78} y={112} turn={-14} dots={3} /><Die x={154} y={74} turn={18} dots={5} /><Die x={246} y={98} turn={-6} dots={6} /><P c="th" d="M30 164H300M110 60q14 -26 34 -30M196 50q20 -14 34 -10" /></>
/** Квадрат, куб, а дальше вопрос. */
export const solid: SceneShape = () => <><B x={36} y={70} w={62} h={62} c="wm" /><P c="bd" d="M134 82h58v58h-58z" /><P c="wm" d="M134 82l20 -18h58l-20 18z" /><P c="md" d="M192 82l20 -18v58l-20 18z" /><rect class="dash" x="246" y="70" width="60" height="60" /><N x={276} y={100} w={40} size={36}>?</N><N x={67} y={158} w={30} size={20}>2</N><N x={172} y={164} w={30} size={20}>3</N><N x={276} y={158} w={30} size={20}>4</N></>
/** Квадрат на диагонали вдвое больше. */
export const diagonal: SceneShape = () => <><P c="md" d="M168 20L244 96L168 172L92 96Z" /><B x={92} y={20} w={76} h={76} c="bd" /><P c="cut" d="M92 96L168 20" /><P c="th" d="M92 96H244M168 20V172" /></>
/** Четыре огранённых камня. */
export const gems: SceneShape = () => <>{(['hot', 'md', 'pl', 'wm'] as const).map((c, i) => <G key={c} x={58 + i * 73} y={92 + (i % 2) * 14}><Light x={0} y={0} r={42} />{i === 2 ? <C x={0} y={0} r={23} c="pl" /> : <><P c={c} d="M-26 -8L-14 -24H14L26 -8L0 30Z" /><P c="ink" d="M-26 -8H26M-14 -24L-8 -8L0 30L8 -8L14 -24" /></>}</G>)}</>
/** Мишень, две стрелы мимо. */
export const target: SceneShape = () => <>{[72, 52, 32, 12].map((r, i) => <C key={r} x={190} y={94} r={r} c={['md', 'bd', 'wm', 'hot'][i]!} />)}{([[158, 68], [212, 128]] as Point[]).map(([x, y]) => <g key={x}><P c="cut" d={`M${x} ${y}L${x - 96} ${y - 14}`} /><P c="pl" d={`M${x - 96} ${y - 14}l-14 -9l6 8l-7 7z`} /><C x={x} y={y} r={3} c="pl" /></g>)}<P d="M156 160L142 182M224 160L238 182" /></>
/** Постамент без статуи. */
export const pedestal: SceneShape = ({ note }) => <><Light x={168} y={52} r={56} /><path class="dash" d="M146 88Q142 58 158 48A13 13 0 1 1 178 48Q194 58 190 88" /><B x={110} y={88} w={116} h={12} r={2} c="wm" /><B x={120} y={100} w={96} h={58} c="bd" /><B x={102} y={158} w={132} h={12} r={2} c="md" /><B x={128} y={114} w={80} h={30} r={3} c="dk" /><N x={168} y={129} w={70} size={20}>{note}</N></>
/** Треугольник, где каждое число это сумма двух над ним. */
export const pascal: SceneShape = () => { const rows = [[1], [1, 1], [1, 2, 1], [1, 3, 3, 1], [1, 4, 6, 4, 1]]; return <>{rows.flatMap((row, r) => row.map((n, i) => { const [x, y] = [168 + (i - r / 2) * 44, 22 + r * 36]; return <g key={`${r}/${i}`}><C x={x} y={y} r={15} c={n === 1 ? 'md' : 'bd'} /><N x={x} y={y} w={24} size={18}>{String(n)}</N></g> }))}</> }
/** Ножницы режут полосу. */
export const scissors: SceneShape = ({ note }) => <><P c="bd" d="M30 74H160L152 84L162 94L152 104L160 114H30Z" /><P c="md" d="M306 74H176L168 84L178 94L168 104L176 114H306Z" /><N x={90} y={95} w={104} size={28}>{note.split('|')[0] ?? ''}</N><N x={242} y={95} w={104} size={28}>{note.split('|')[1] ?? ''}</N><P c="pl" d="M164 96L142 18L150 14L170 90ZM172 96L194 18L186 14L166 90Z" /><P c="thick" d="M170 92L186 138M166 92L150 138" /><circle class="thick" cx="142" cy="154" r="15" /><circle class="thick" cx="194" cy="154" r="15" /><C x={168} y={94} r={4} c="dk" /></>
/** Указатель на развилке. */
export const signpost: SceneShape = ({ note }) => <><P c="thick" d="M168 178V14" />{note.split('|').map((text, i) => <G key={i} x={168} y={40 + i * 38} turn={i % 2 ? 3 : -3}><g transform={i % 2 ? 'scale(-1 1)' : undefined}><P c={i % 2 ? 'wm' : 'bd'} d="M-14 -14H84L98 0L84 14H-14Z" /></g><N x={i % 2 ? -38 : 38} y={0} w={78} size={20} c={i % 2 ? 'nt dark' : 'nt'}>{text}</N></G>)}{ground(178)}</>
/** Песочные часы. */
export const hourglass: SceneShape = () => <><B x={118} y={14} w={100} h={11} r={4} c="wm" /><B x={118} y={164} w={100} h={11} r={4} c="wm" /><P c="dk" d="M128 26H208Q208 74 174 94Q208 114 208 163H128Q128 114 162 94Q128 74 128 26Z" /><P c="hot" d="M137 56H199Q190 80 168 91Q146 80 137 56Z" /><P c="hot" d="M130 162Q134 142 168 130Q202 142 206 162Z" /><P c="hot-line" d="M168 92V132" /><P d="M128 26Q128 74 162 94Q128 114 128 163M208 26Q208 74 174 94Q208 114 208 163" /></>
/** Линия, которая растёт из года в год. */
export const chart: SceneShape = () => { const top: Point[] = [[52, 132], [88, 118], [120, 124], [156, 92], [192, 98], [232, 58], [282, 34]]; return <><P c="md" d={`${line(...top)}L282 156L52 156Z`} /><P c="th" d={many(6, (i) => `M52 ${36 + i * 20}H286`).join('') + many(7, (i) => `M${52 + i * 38.4} 26V156`).join('')} o={0.35} /><P c="cut" d={line(...top)} /><P d="M52 20V156H296" />{top.map(([x, y]) => <C key={x} x={x} y={y} r={3.5} c="pl" />)}</> }
/** Полоски вместо линии. */
export const bars: SceneShape = () => <>{[206, 178, 152, 118, 96, 64, 38].map((w, i) => <B key={i} x={62} y={18 + i * 21} w={w} h={13} r={2} c={['wm', 'bd'][i % 2]!} />)}<P d="M62 10V170H296" /></>
/** Две кривые встретились. */
export const curves: SceneShape = () => <><P c="th" d="M40 150H300M110 182V10" /><P c="cut" d={line(...many(41, (i): Point => { const x = -1.3 + i * 0.09; return [110 + x * 62, 150 - x * x * 31] }))} /><P c="hot-line" d={line(...many(41, (i): Point => { const y = -0.8 + i * 0.075; return [110 + y * y * 31, 150 - y * 62] }))} /><Light x={234} y={26} r={26} /><C x={234} y={26} r={5} c="pl" /></>
const Rabbit = ({ x, y, k = 1, c = 'wm' }: { x: number; y: number; k?: number; c?: string }) => <G x={x} y={y} k={k}><P c={c} d="M-30 0Q-38 -34 -8 -38Q6 -40 14 -34Q10 -42 14 -48L4 -76Q8 -84 15 -76L22 -52L24 -78Q30 -86 34 -76L30 -50Q42 -44 42 -36Q40 -28 28 -28Q30 -14 24 -4L34 0Z" /><C x={-32} y={-10} r={7} c="pl" /><C x={31} y={-39} r={2.2} c="dk" /></G>
/** Кроликов всё больше. */
export const rabbits: SceneShape = () => <>{[[1, 0.86], [2, 0.66], [3, 0.52]].map(([n, k], r) => many(n!, (i) => <Rabbit key={`${r}/${i}`} x={[52, 118 + i * 50, 224 + i * 36][r]!} y={150 - (i % 2) * (r === 2 ? 34 : 0)} k={k!} c={r === 0 ? 'pl' : (i + r) % 2 ? 'wm' : 'bd'} />))}{ground(150)}</>
/** Кролик и фазан в клетке. */
export const farm: SceneShape = () => <><Rabbit x={96} y={152} k={1.15} /><P c="hot" d="M206 128Q188 104 214 96Q232 92 240 76L236 56Q240 42 254 46Q264 50 260 66Q268 96 246 124Q226 136 206 128Z" /><P c="bd" d="M212 98Q168 104 138 62Q176 82 216 90Z" /><P c="pl" d="M262 52l12 4l-12 5z" /><C x={253} y={53} r={2.5} c="dk" /><P d="M222 130V152M236 128V152M216 152h10M230 152h10" /><P c="th" d={`${many(12, (i) => `M${36 + i * 24} 22V160`).join('')}M36 22H300M36 160H300`} /></>
/** Двое молча сидят при свече. */
export const meeting: SceneShape = () => <><Light x={168} y={84} r={74} /><Man x={84} y={152} k={2} c="bd" /><Man x={252} y={152} k={2} c="wm" /><P c="pl" d="M168 72Q177 84 172 92Q168 96 164 92Q159 84 168 72Z" /><B x={162} y={96} w={12} h={30} r={2} c="wm" /><P c="md" d="M122 126H214V134H122ZM132 134H140V166H132ZM196 134H204V166H196Z" />{ground(166)}</>
/** Правитель с чертежом на коленях. */
export const statue: SceneShape = () => <><B x={104} y={158} w={128} h={14} r={2} c="md" /><P c="bd" d="M124 158V104Q124 70 150 60H172Q188 66 190 98L226 104V158Z" /><C x={161} y={40} r={18} c="wm" /><P c="dk" d="M143 36Q143 18 161 18T179 36Z" /><P d="M150 62Q140 92 156 104" /><P c="pl" d="M158 96L230 92L234 102L160 106Z" /><P c="hot-line" d="M252 34h48v40h-20v-12h-14v12h-14z" /><P c="th" d="M232 92L250 76M160 96L250 34" /></>
/** Кость человека и какой ей быть у великана. */
export const bones: SceneShape = () => { const bone = (x: number, y: number, len: number, w: number, c: string) => <P c={c} d={`M${x} ${y - w}Q${x - w * 1.8} ${y - w * 3} ${x - w * 2} ${y - w * 0.4}Q${x - w * 3} ${y + w * 0.2} ${x - w * 2} ${y + w * 0.6}Q${x - w * 1.6} ${y + w * 3} ${x} ${y + w}H${x + len}Q${x + len + w * 1.8} ${y + w * 3} ${x + len + w * 2} ${y + w * 0.4}Q${x + len + w * 3} ${y - w * 0.2} ${x + len + w * 2} ${y - w * 0.6}Q${x + len + w * 1.6} ${y - w * 3} ${x} ${y - w}Z`} />; return <>{bone(130, 32, 74, 5, 'pl')}{bone(94, 116, 150, 24, 'wm')}</> }
/** Сортировочная станция: числа едут прямо, знак ждёт на запасном пути. */
export const rails: SceneShape = () => {
  const car = (x: number, y: number, text: string, c: string) => <g key={`${x}${text}`}><B x={x - 24} y={y - 32} w={48} h={30} r={4} c={c} /><C x={x - 13} y={y + 2} r={5} /><C x={x + 13} y={y + 2} r={5} /><N x={x} y={y - 17} w={40} size={22}>{text}</N></g>
  return <><P d="M20 82H316M20 88H316M96 85Q136 88 156 118T216 150H300M92 91Q130 94 150 122T214 156H300" /><P c="th" d={many(19, (i) => `M${28 + i * 16} 79v12`).join('') + many(6, (i) => `M${222 + i * 14} 147v12`).join('')} />{car(66, 78, '2', 'bd')}{car(172, 78, '3', 'bd')}{car(254, 78, '4', 'bd')}{car(240, 147, '+', 'wm')}</>
}
/** Клавиши рояля. */
export const piano: SceneShape = () => <><B x={34} y={30} w={268} h={20} r={3} c="md" />{many(12, (i) => <B key={i} x={36 + i * 22} y={50} w={21} h={110} r={3} c={i === 0 || i === 4 ? 'hot' : 'pl'} />)}{[0, 1, 3, 4, 5, 7, 8, 10].map((i) => <B key={i} x={51 + i * 22} y={50} w={13} h={66} r={2} c="dk" />)}</>
/** Муха на потолке и расстояния до двух стен. */
export const fly: SceneShape = () => <><P c="md" d="M64 26H300V160H64Z" o={0.7} /><P c="th" d={many(7, (i) => `M${98 + i * 34} 26V160`).join('') + many(3, (i) => `M64 ${60 + i * 34}H300`).join('')} o={0.4} /><P d="M64 26V160H300" /><P c="hot-line" d="M64 74H206M214 160V84" /><G x={214} y={74} turn={28}><P c="wm" d="M-3 -2Q-20 -12 -22 4Q-12 8 -3 3ZM3 -2Q20 -12 22 4Q12 8 3 3Z" o={0.75} /><ellipse class="pl" cx="0" cy="3" rx="5" ry="9" /><C x={0} y={-8} r={4} c="hot" /></G></>
/** Брошенный камень и его путь. */
export const toss: SceneShape = () => <><path class="dash" d={line(...many(33, (i): Point => { const t = i / 32; return [70 + 214 * t, 104 - 300 * t * (1 - t) + 48 * t] }))} /><Man x={52} y={152} k={1.25} /><P d="M58 106L72 100" /><Light x={166} y={50} r={24} /><C x={166} y={50} r={7} c="wm" /><P c="th" d="M166 60V150" /><C x={284} y={150} r={7} c="bd" />{ground(152)}</>
/** Пасьянс. */
export const cards: SceneShape = () => <>{many(7, (i) => many(i < 4 ? 2 : 3, (j) => <g key={`${i}/${j}`}><B x={30 + i * 40} y={12 + j * 18} w={34} h={50} r={4} c={j === (i < 4 ? 1 : 2) ? 'pl' : i % 2 ? 'bd' : 'md'} />{j === (i < 4 ? 1 : 2) && <P c={i % 2 ? 'hot' : 'dk'} d={`M${47 + i * 40} ${27 + j * 18}l8 10l-8 10l-8 -10z`} />}</g>))}{many(4, (i) => <B key={i} x={196 + i * 20} y={128} w={34} h={50} r={4} c={i % 2 ? 'bd' : 'md'} />)}</>
/** Полки с книгами, одну тянут. */
export const shelf: SceneShape = () => { const next = chance('полка'); return <>{[82, 162].map((y) => { let x = 48; return <g key={y}>{many(17, (i) => { const w = 9 + next() * 8; const h = 44 + next() * 20; const at = x; x += w + 1.5; return at + w > 288 ? null : <B key={i} x={at} y={y - h} w={w} h={h} r={1} c={y === 162 && i === 7 ? 'pl' : ['bd', 'md', 'wm', 'dk'][Math.floor(next() * 4)]!} /> })}<B x={40} y={y} w={256} h={6} r={2} c="wm" /></g> })}<P d="M40 12V172M296 12V172" /></> }
/** Срез на экране томографа. */
export const scan: SceneShape = () => <><C x={168} y={95} r={86} c="md" /><C x={168} y={95} r={68} c="dk" /><ellipse class="wm" cx="168" cy="95" rx="46" ry="56" /><ellipse class="dk" cx="168" cy="95" rx="40" ry="50" /><P c="bd" d="M164 50Q134 54 132 92Q134 136 164 140ZM172 50Q202 54 204 92Q202 136 172 140Z" /><P c="ink" d="M160 64Q144 74 158 84Q142 94 156 106Q146 118 160 128M176 64Q192 74 178 84Q194 94 180 106Q190 118 176 128" /><P c="hot-line" d="M92 60L244 130M88 104L248 86" /></>
/** Комета. */
export const comet: SceneShape = () => <><P c="wm" d="M242 62Q150 74 30 150Q140 104 244 78Z" o={0.45} /><P c="pl" d="M244 64Q176 82 86 128Q178 98 246 76Z" o={0.6} /><Light x={248} y={68} r={48} /><C x={248} y={68} r={9} c="pl" /><path class="dash" d="M20 40Q190 0 300 116" /></>
/** Висячий мост. */
export const bridge: SceneShape = () => {
  const cable = (x: number) => 110 - 70 * ((x - 168) / 82) ** 2
  return <><P c="cut" d={`${line(...many(33, (i): Point => [86 + i * 5.125, cable(86 + i * 5.125)]))}M86 40L18 118M250 40L318 118`} /><P c="th" d={many(15, (i) => `M${(96 + i * 10.3).toFixed(1)} ${cable(96 + i * 10.3).toFixed(1)}V122`).join('')} /><B x={80} y={32} w={12} h={124} r={2} c="bd" /><B x={244} y={32} w={12} h={124} r={2} c="bd" /><B x={14} y={120} w={308} h={8} r={2} c="wm" /><P c="th" d="M22 154q9 -6 18 0t18 0M106 158q9 -6 18 0t18 0t18 0t18 0t18 0t18 0M268 154q9 -6 18 0t18 0" /></>
}
/** Дорожки стадиона: старты сдвинуты. */
export const track: SceneShape = () => <>{[0, 1, 2, 3].map((i) => <rect key={i} class={['bd', 'md', 'bd', 'dk'][i]!} x={22 + i * 15} y={14 + i * 15} width={291 - i * 30} height={162 - i * 30} rx={81 - i * 15} />)}{[0, 1, 2].map((i) => <P key={i} c="cut" d={`M${150 + (2 - i) * 24} ${161 - i * 15 + 15}v-15`} />)}{[0, 1, 2].map((i) => <C key={i} x={142 + (2 - i) * 24} y={168 - i * 15} r={4} c="wm" />)}</>
/** Числа с двух концов соединяются парами. */
export const arcs: SceneShape = () => { const row = ['1', '2', '3', '…', '98', '99', '100']; const at = (i: number) => 36 + i * 44; return <>{[0, 1, 2].map((i) => { const r = (at(6 - i) - at(i)) / 2; return <path key={i} class={['cut', 'pl-line', 'hot-line'][i]!} d={`M${at(i)} 132A${r} ${r * 0.86} 0 0 1 ${at(6 - i)} 132`} /> })}{row.map((text, i) => <g key={i}>{i !== 3 && <C x={at(i)} y={150} r={18} c={i % 2 ? 'bd' : 'md'} />}<N x={at(i)} y={150} w={28} size={19}>{text}</N></g>)}</> }
/** Цифры ходят по кругу. */
export const ring: SceneShape = ({ note }) => <><circle class="th" cx="168" cy="95" r="64" />{[...note].map((digit, i, all) => { const a = 90 - i * 360 / all.length; const [x, y] = polar(168, 95, 64, a); const [ax, ay] = polar(168, 95, 64, a - 180 / all.length); return <g key={i}><G x={ax} y={ay} turn={90 - a + 180 / all.length}><P c="hot" d="M-6 -6L7 0L-6 6Z" /></G><C x={x} y={y} r={19} c={i % 2 ? 'bd' : 'wm'} /><N x={x} y={y} w={30} size={24}>{digit}</N></g> })}</>
