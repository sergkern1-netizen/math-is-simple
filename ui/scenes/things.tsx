import { B, C, chance, G, Light, line, many, N, P, polar, Script, type Point, type SceneShape } from './kit'

/** Вещи: на чём писали, чем считали, что взвешивали. */

const wedge = (x: number, y: number, flat: boolean) => (flat ? `M${x} ${y}l5 -3v6zM${x + 5} ${y}h9` : `M${x} ${y}h7l-3.5 5zM${x + 3.5} ${y + 5}v8`)
/** Глиняная табличка с клиньями. */
export const tablet: SceneShape = ({ note }) => {
  const next = chance(`клин${note}`)
  const row = (y: number) => many(8, (i) => (next() < 0.8 ? wedge(101 + i * 17 + next() * 4, y + next() * 3, next() < 0.4) : '')).join('')
  return (
    <G x={-2} turn={-3} y={10}>
      <P c="md" d="M92 30Q168 16 246 28Q258 90 246 154Q168 168 92 156Q82 92 92 30Z" />
      <P c="th" d="M246 28Q258 90 246 154L238 150Q248 90 239 33Z" o={0.6} />
      <P d={[38, 58, ...(note ? [] : [80, 102]), 124].map(row).join('')} c="ink" />
      {note && <N x={168} y={97} w={128} size={34}>{note}</N>}
      <P c="th" d="M232 31l-7 14l6 9l-10 12" />
    </G>
  )
}
/** Развёрнутый свиток и тростниковое перо. */
export const papyrus: SceneShape = ({ note }) => (
  <>
    <P c="wm" d="M70 46H266V142H70Z" o={0.34} /><P d="M70 46H266M70 142H266" />
    {[62, 266].map((x) => <g key={x}><B x={x} y={36} w={16} h={116} r={7} c="md" /><P c="th" d={`M${x + 5} 42v104`} /></g>)}
    {note ? <><N x={172} y={94} w={150} size={36}>{note}</N><Script x={92} y={60} w={160} rows={1} seed="п1" /><Script x={92} y={126} w={160} rows={1} seed="п2" /></> : <Script x={92} y={62} w={158} rows={6} gap={13} seed="п" />}
    <G x={248} y={150} turn={-38}><P c="pl" d="M0 0l10 -4h66v8h-66z" /></G>
  </>
)
/** Бамбуковые планки, связанные шнуром. */
export const bamboo: SceneShape = ({ note }) => {
  const next = chance('бамбук')
  return (
    <>
      {many(11, (i) => <g key={i}><B x={70 + i * 18} y={24 + (i % 3) * 2} w={15} h={132} r={3} c={i % 2 ? 'md' : 'bd'} o={0.85} /><P c="ink" d={many(note && i > 2 && i < 8 ? 2 : 7, (j) => { const y = (note && i > 2 && i < 8 ? [34, 136][j]! : 34 + j * 17); return `M${74 + i * 18} ${y}h7m-7 4h${(4 + next() * 4).toFixed(0)}m-1 -7v10` }).join('')} /></g>)}
      <P d="M64 56Q168 62 276 54M64 126Q168 132 276 124" c="pl-line" />
      {note && <><B x={118} y={68} w={100} h={50} r={6} c="dk" /><N x={168} y={93} w={88} size={30}>{note}</N></>}
    </>
  )
}
/** Счётные палочки: красные и чёрные. */
export const rods: SceneShape = () => (
  <>
    <P c="th" d="M60 20V168M132 20V168M204 20V168M276 20V168M60 20H276M60 94H276M60 168H276" o={0.6} />
    {[[74, 34, 4], [158, 34, 2], [216, 34, 3]].map(([x, y, n]) => many(n!, (i) => <B key={`${x}/${i}`} x={x! + i * 14} y={y!} w={6} h={46} r={3} c="hot" />))}
    {[[92, 108, 1], [146, 108, 3], [222, 108, 2]].map(([x, y, n]) => many(n!, (i) => <B key={`${x}b${i}`} x={x! + i * 14} y={y!} w={6} h={46} r={3} c="dk" />))}
  </>
)
/** Раскрытая книга, на правой странице то, о чём речь. */
export const book: SceneShape = ({ note }) => (
  <>
    <P c="dk" d="M48 150Q110 134 168 156Q226 134 288 150V158Q226 144 168 166Q110 144 48 158Z" />
    <P c="md" d="M168 46C140 30 92 30 50 42V150C92 138 140 138 168 156Z" /><P c="bd" d="M168 46C196 30 244 30 286 42V150C244 138 196 138 168 156Z" />
    <P d="M168 46V156" /><G turn={-3} x={-4} y={8}><Script x={66} y={62} w={86} rows={6} gap={13} seed="книга" /></G>
    {note ? <N x={227} y={92} w={98} size={40}>{note}</N> : <G turn={3} x={8} y={-6}><Script x={184} y={62} w={86} rows={6} gap={13} seed="книга2" /></G>}
  </>
)
/** Литеры наборщика: по знаку на каждой. */
export const type: SceneShape = ({ note }) => {
  const signs = note.split(' ')
  const w = signs.length < 3 ? 74 : 54
  const left = 168 - (signs.length * (w + 12) - 12) / 2
  return (
    <>
      {signs.map((sign, i) => { const x = left + i * (w + 12); const y = 50 + (i % 2) * 8; return (
        <g key={i}><P c="wm" d={`M${x} ${y}l9 -12h${w}l-9 12z`} o={0.75} /><P c="dk" d={`M${x + w} ${y}l9 -12v92l-9 12z`} /><B x={x} y={y} w={w} h={92} c="bd" /><N x={x + w / 2} y={y + 42} w={w - 14} size={w * 0.72}>{sign}</N><P c="th" d={`M${x + 8} ${y + 78}h${w - 16}`} /></g>
      ) })}
    </>
  )
}
const feather = 'M0 0C16 -34 44 -78 92 -106C96 -72 74 -36 30 -14Z'
/** Лист, строка от руки и перо. */
export const quill: SceneShape = ({ note }) => (
  <>
    <G turn={-5} x={-6} y={16}><B x={62} y={28} w={180} h={130} r={3} c="md" /><Script x={80} y={50} w={140} rows={2} seed="письмо" /><N x={152} y={92} w={150} size={34} c="nt hand">{note}</N><Script x={80} y={124} w={140} rows={2} seed="письмо2" /></G>
    <G x={214} y={136}><P c="wm" d={feather} o={0.9} /><P d="M-10 14L0 0L78 -92" /><P c="th" d="M22 -28l16 2M34 -44l18 1M47 -60l19 0M60 -76l18 -1" /></G>
  </>
)
/** Письмо с сургучной печатью. */
export const letter: SceneShape = ({ note }) => (
  <>
    <B x={92} y={18} w={152} h={96} r={3} c="bd" />{note ? <N x={168} y={46} w={130} size={32} c="nt hand">{note}</N> : <Script x={106} y={34} w={124} rows={4} seed="почта" />}
    <P c="md" d="M70 74L168 132L266 74V166H70Z" /><P d="M70 166L146 118M266 166L190 118" c="th" />
    <C x={168} y={132} r={16} c="hot" /><P d="M162 132l5 6l8 -12" c="ink" />
  </>
)
/** Весы. Между надписями на чашах черта, если поровну: «2x + 3|11», или > и <, если одна чаша тяжелее. */
export const scales: SceneShape = ({ note }) => {
  const [, a = '', sign = '|', b = ''] = /^([^|<>]*)([|<>])?(.*)$/.exec(note)!
  const lean = sign === '>' ? 12 : sign === '<' ? -12 : 0
  const pan = (x: number, y: number, text: string) => <G y={y}><P c="th" d={`M${x} 48L${x - 44} 112M${x} 48L${x + 44} 112`} /><P c="bd" d={`M${x - 50} 112H${x + 50}Q${x + 38} 138 ${x} 138Q${x - 38} 138 ${x - 50} 112Z`} /><N x={x} y={97} w={74} size={26}>{text}</N></G>
  return <><P d={`M84 ${48 + lean}L252 ${48 - lean}M168 30V164`} /><P c="wm" d="M126 164Q168 148 210 164Z" /><C x={168} y={40} r={7} c="wm" />{pan(84, lean, a)}{pan(252, -lean, b)}</>
}
const stack = (x: number, n: number, bottom = 160) => many(n, (i) => <g key={`${x}/${i}`}><ellipse class={i === n - 1 ? 'wm' : 'bd'} cx={x} cy={bottom - i * 9} rx="22" ry="7" /></g>)
/** Монеты столбиками, каждый выше прежнего. */
export const coins: SceneShape = ({ note }) => <>{stack(76, 2)}{stack(130, 4)}{stack(184, 7)}{stack(238, 12)}<P c="th" d="M40 168H290" />{note && <N x={106} y={60} w={130} size={34}>{note}</N>}</>
/** Мешок на рынке. */
export const sack: SceneShape = ({ note }) => (
  <>
    <P c="md" d="M118 58C84 92 78 152 92 164H214C228 152 222 92 188 58Z" /><P c="bd" d="M112 40Q153 54 196 40L188 60Q153 70 118 60Z" /><P d="M116 60Q153 70 190 60" />
    <N x={153} y={116} w={104} size={34}>{note}</N>
    {[[236, 160], [248, 154], [256, 162], [242, 146], [266, 156], [230, 152], [74, 160], [64, 164]].map(([x, y]) => <C key={x} x={x!} y={y!} r={5} c="wm" />)}
    <P c="th" d="M44 168H292" />
  </>
)
/** Круглые хлебы, последний разрезан. */
export const loaves: SceneShape = ({ note }) => (
  <>
    {[70, 136].map((x) => <g key={x}><ellipse class="bd" cx={x} cy="104" rx="30" ry="26" /><P d={`M${x - 14} 96q6 -8 14 -2M${x - 2} 108q7 -9 16 -3`} c="th" /></g>)}
    <G x={214} y={104}>{many(6, (i) => { const [a, b] = [polar(0, 0, 36, i * 60 + 4), polar(0, 0, 36, i * 60 + 56)]; const [mx, my] = polar(0, 0, 5, i * 60 + 30); return <P key={i} c={i % 2 ? 'wm' : 'bd'} d={`M${mx} ${my}L${a[0] + mx} ${a[1] + my}A36 36 0 0 0 ${b[0] + mx} ${b[1] + my}Z`} /> })}</G>
    <P c="th" d="M36 144H292" />{note && <N x={164} y={48} w={150} size={30}>{note}</N>}
  </>
)
/** Шахматная доска и горка зерна на последней клетке. */
export const chess: SceneShape = ({ note }) => {
  const at = (i: number, j: number): Point => [168 + (i - j) * 17, 34 + (i + j) * 8.6]
  return (
    <>
      <P c="dk" d={`${line(at(0, 0), at(8, 0), at(8, 8), at(0, 8))}Z`} />
      {many(64, (n) => { const [i, j] = [n % 8, Math.floor(n / 8)]; return (i + j) % 2 ? <path key={n} class="bd" d={`${line(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))}Z`} /> : null })}
      {many(30, (n) => { const next = chance(`зерно${n}`); return <C key={n} x={168 + (next() - 0.5) * 44} y={156 - next() * 26} r={2.2} c="pl" /> })}
      <C x={at(0.5, 0.5)[0]} y={at(0.5, 0.5)[1]} r={2.2} c="pl" />{note && <N x={274} y={50} w={96} size={26}>{note}</N>}
    </>
  )
}
/** Круг, зажатый между двумя многоугольниками; note: число сторон. */
export const squeeze: SceneShape = ({ note }) => {
  const n = Number(note) || 8
  const ring = (r: number, shift: number) => `${line(...many(n, (i) => polar(168, 95, r, 90 + shift + i * 360 / n)))}Z`
  return <><P c="md" d={ring(78 / Math.cos(Math.PI / n), 180 / n)} /><C x={168} y={95} r={78} c="bd" /><P d={ring(78, 0)} c="dk" o={0.8} /><C x={168} y={95} r={78} c="ln" /><P c="cut" d={line([168, 95], polar(168, 95, 78, 24))} /></>
}
/** Циркуль чертит дугу. */
export const compass: SceneShape = () => (
  <>
    <P c="th" d={line(...many(31, (i) => polar(140, 152, 92, i * 5 - 6)))} /><P c="hot-line" d={line(...many(16, (i) => polar(140, 152, 92, i * 4 - 6)))} />
    <P c="wm" d="M176 34L134 146L140 152L184 40Z" /><P c="bd" d="M178 34L226 138L232 152L186 38Z" /><C x={180} y={32} r={9} c="wm" /><P d="M180 23V10" />
    <C x={140} y={152} r={3} c="pl" /><P c="th" d="M56 166H288" />
  </>
)
/** Рука с поднятыми пальцами. */
const Hand = ({ up }: { up: number }) => (
  <>
    {many(4, (i) => <B key={i} x={-27 + i * 14} y={i < up ? -58 + Math.abs(i - 1.4) * 6 : -16} w={12} h={i < up ? 62 : 20} r={6} c={i < up ? 'wm' : 'md'} />)}
    <P c={up > 4 ? 'wm' : 'md'} d="M28 26Q46 10 46 -8Q40 -16 34 -8Q30 4 24 6Z" /><P c="bd" d="M-28 -4H28V34Q24 54 14 60V72H-14V60Q-26 50 -28 34Z" />
  </>
)
/** Две руки; note: сколько пальцев поднято на каждой. */
export const hands: SceneShape = ({ note }) => { const [a = 2, b = 3] = note.split(' ').filter(Boolean).map(Number); return <><G x={104} y={100}><Hand up={a} /></G><g transform="translate(232 100) scale(-1 1)"><Hand up={b} /></g></> }
/** Карманный калькулятор, а через черту два рядом: «1|16». */
export const calc: SceneShape = ({ note }) => <>{note.split('|').map((text, k, all) => (
  <G key={k} x={(k - (all.length - 1) / 2) * 128}>
    <B x={114} y={8} w={108} h={174} r={12} c="md" /><B x={124} y={20} w={88} h={36} r={5} c="dk" /><N x={168} y={39} w={80} size={24}>{text}</N>
    {many(16, (i) => <B key={i} x={126 + (i % 4) * 22} y={70 + Math.floor(i / 4) * 26} w={17} h={17} r={5} c={i === 15 ? 'hot' : i % 4 === 3 ? 'wm' : 'dk'} />)}
  </G>
))}</>
/** Экран с одной строкой. */
export const screen: SceneShape = ({ note }) => (
  <>
    <B x={58} y={20} w={220} h={126} r={10} c="dk" /><B x={68} y={30} w={200} h={106} r={5} c="md" o={0.6} />
    <text class="nt mono" x="82" y="52" style={{ fontSize: '13px' }} opacity=".6">{'>'}</text><N x={168} y={86} w={176} size={30} c="nt mono">{note}</N><B x={82} y={114} w={9} h={14} c="wm" />
    <P d="M150 146L144 166H192L186 146" c="dk" /><P d="M126 168H210" />
  </>
)
const gear = (x: number, y: number, r: number, teeth: number, turn = 0) => {
  const step = 360 / teeth
  return `${line(...many(teeth, (i) => [polar(x, y, r - 8, turn + i * step), polar(x, y, r - 8, turn + i * step + step * 0.36), polar(x, y, r, turn + i * step + step * 0.46), polar(x, y, r, turn + i * step + step * 0.86)] as Point[]).flat())}Z`
}
/** Шестерёнки счётной машины и цифры в окошках. */
export const gears: SceneShape = ({ note }) => (
  <>
    <P c="bd" d={gear(104, 112, 52, 14)} /><P c="md" d={gear(192, 122, 44, 12, 8)} /><P c="wm" d={gear(258, 92, 32, 9, 14)} />
    {[[104, 112, 13], [192, 122, 11], [258, 92, 8]].map(([x, y, r]) => <C key={x} x={x!} y={y!} r={r!} c="dk" />)}
    {[...note].map((ch, i) => <g key={i}><B x={168 - note.length * 15 + i * 30} y={12} w={26} h={32} r={5} c="dk" /><N x={181 - note.length * 15 + i * 30} y={28} w={24} size={22}>{ch}</N></g>)}
  </>
)
/** Счёты соробан; note: число на них. */
export const abacus: SceneShape = ({ note }) => (
  <>
    <B x={50} y={24} w={236} h={142} r={8} c="dk" /><P d="M50 70H286" />
    {many(9, (i) => {
      const digit = Number(note.padStart(9, '0')[i]) || 0
      const x = 68 + i * 25
      const bead = (y: number, on: boolean) => <P key={y} c={on ? 'wm' : 'md'} d={`M${x - 11} ${y}l6 -7h10l6 7l-6 7h-10z`} />
      return <g key={i}><P c="th" d={`M${x} 26V164`} />{bead(digit > 4 ? 61 : 38, digit > 4)}{many(4, (j) => bead((j < digit % 5 ? 80 : 98) + j * 16, j < digit % 5))}</g>
    })}
  </>
)
/** Часы; note: часы и минуты через пробел. */
export const clock: SceneShape = ({ note }) => {
  const [h = 10, m = 50] = note.split(' ').filter(Boolean).map(Number)
  return (
    <>
      <C x={168} y={95} r={80} c="md" /><C x={168} y={95} r={70} c="dk" />
      <P c="bd" d={`M168 95L168 31A64 64 0 ${m > 30 ? 1 : 0} 1 ${polar(168, 95, 64, 90 - m * 6).map((n) => n.toFixed(1)).join(' ')}Z`} o={0.8} />
      <P d={many(12, (i) => line(polar(168, 95, 66, i * 30), polar(168, 95, i % 3 ? 60 : 54, i * 30))).join('')} />
      <P c="cut" d={line([168, 95], polar(168, 95, 38, 90 - (h % 12) * 30 - m / 2)) + line([168, 95], polar(168, 95, 57, 90 - m * 6))} /><C x={168} y={95} r={5} c="wm" />
    </>
  )
}
/** Полночь: месяц и часы со сдвинутыми стрелками. */
export const midnight: SceneShape = () => (
  <><P c="pl" d="M86 34A40 40 0 1 0 122 92A46 46 0 0 1 86 34Z" /><C x={226} y={104} r={58} c="md" /><C x={226} y={104} r={50} c="dk" /><P d={many(12, (i) => line(polar(226, 104, 46, i * 30), polar(226, 104, i % 3 ? 42 : 37, i * 30))).join('')} /><P c="cut" d="M224 104V76M228 104V64" /><C x={226} y={104} r={4} c="wm" /></>
)
/** Градусник; note: верхняя и нижняя подписи. */
export const thermo: SceneShape = ({ note }) => {
  const [top = '', low = ''] = note.split(' ')
  return <><P c="dk" d="M156 24A12 12 0 0 1 180 24V126A24 24 0 1 1 156 126Z" /><C x={168} y={146} r={16} c="hot" /><B x={163} y={60} w={10} h={80} r={5} c="hot" /><P d={many(10, (i) => `M184 ${30 + i * 10}h${i % 3 ? 7 : 14}`).join('')} c="th" /><N x={226} y={31} w={60} size={26}>{top}</N><N x={226} y={120} w={60} size={26}>{low}</N></>
}
/** Камень с надписью, строки через черту. */
export const stone: SceneShape = ({ note }) => (
  <>
    <P c="md" d="M96 166V72Q96 18 168 18Q240 18 240 72V166Z" /><P c="th" d="M106 160V74Q106 28 168 28Q230 28 230 74V160" />
    {note.split('|').map((text, i, all) => <N key={i} x={168} y={96 + (i - (all.length - 1) / 2) * 30} w={114} size={26}>{text}</N>)}
    <P d="M40 167H296" /><P c="th" d="M60 166q4 -12 8 0q5 -16 10 0M256 166q4 -10 8 0q5 -14 9 0" />
  </>
)
/** Молоток и бумага, по которой решают. */
export const gavel: SceneShape = ({ note }) => (
  <>
    <B x={54} y={42} w={120} h={116} r={3} c="md" /><Script x={68} y={58} w={92} rows={1} seed="з" /><N x={114} y={92} w={100} size={32}>{note}</N><Script x={68} y={122} w={92} rows={3} gap={11} seed="закон" />
    <G x={228} y={82} turn={-32}><B x={-34} y={-20} w={68} h={40} r={5} c="bd" /><B x={-40} y={-24} w={10} h={48} r={3} c="wm" /><B x={30} y={-24} w={10} h={48} r={3} c="wm" /><B x={-5} y={20} w={10} h={76} r={5} c="wm" /></G>
    <P c="dk" d="M176 158q30 -14 60 0z" /><P c="th" d="M40 160H298" />
  </>
)
/** Корона на подушке. */
export const crown: SceneShape = ({ note }) => (
  <>
    <P c="md" d="M84 146Q168 122 252 146Q268 160 252 170Q168 158 84 170Q68 160 84 146Z" />
    <P c="bd" d="M112 134L98 62L136 94L168 42L200 94L238 62L224 134Q168 120 112 134Z" /><P d="M110 122Q168 108 226 122" />
    {[[98, 60], [168, 38], [238, 60]].map(([x, y]) => <C key={x} x={x!} y={y!} r={6} c="wm" />)}{note && <N x={168} y={98} w={62} size={24}>{note}</N>}
  </>
)
/** Замок с числом. */
export const lock: SceneShape = ({ note }) => <><P d="M126 88V60A42 42 0 0 1 210 60V88" c="thick" /><B x={98} y={84} w={140} h={88} r={12} c="bd" />{note ? <><B x={110} y={98} w={116} h={40} r={6} c="dk" /><N x={168} y={119} w={106} size={28}>{note}</N><C x={168} y={153} r={5} c="wm" /></> : <P c="dk" d="M168 106a11 11 0 0 1 6 20l5 26h-22l5 -26a11 11 0 0 1 6 -20z" />}</>
/** Лук, тетива и стрела. */
export const bow: SceneShape = () => {
  const arc = many(31, (i) => polar(74, 95, 104, 50 - i * 100 / 30))
  return <><P c="thick" d={line(...arc)} /><P d={line(arc[0]!, arc[30]!)} c="cut" /><P c="hot-line" d={line([arc[0]![0], 95], [178, 95])} /><P c="wm" d="M190 95l-16 -7v14z" /><P c="th" d={line([74, 95], arc[0]!) + line([74, 95], arc[30]!)} /><C x={74} y={95} r={4} c="wm" /><P d="M212 60q24 -6 42 10M212 130q24 6 42 -10" c="th" o={0.6} /></>
}
/** Два круга, в каждом вырезана доля; note: «3 4» это треть и четверть. */
export const pies: SceneShape = ({ note }) => {
  const parts = note.split(' ').map(Number)
  return <>{parts.map((n, k) => { const x = 168 + (k - (parts.length - 1) / 2) * 140; const [ax, ay] = polar(x, 84, 60, 90 - 360 / n); return <g key={k}><C x={x} y={84} r={60} c="md" /><P d={many(n, (i) => line([x, 84], polar(x, 84, 60, 90 - i * 360 / n))).join('')} c="th" /><P c="wm" d={`M${x} 84V24A60 60 0 0 1 ${ax.toFixed(1)} ${ay.toFixed(1)}Z`} /><N x={x} y={168} w={80} size={24}>{`1/${n}`}</N></g> })}</>
}
/** Лист календаря. */
export const calendar: SceneShape = ({ note }) => <><B x={98} y={26} w={140} h={142} r={8} c="md" /><P c="bd" d="M98 34q0 -8 8 -8h124q8 0 8 8v22h-140z" /><P d="M130 16v20M206 16v20" c="thick" /><N x={168} y={110} w={120} size={60}>{note}</N></>
/** Сердце и его стук. */
export const pulse: SceneShape = () => <><Light x={168} y={88} r={92} /><P c="hot" d="M168 150C96 104 98 46 136 44Q160 44 168 68Q176 44 200 44C238 46 240 104 168 150Z" o={0.85} /><P c="cut" d="M24 100H104l10 -22l14 50l16 -76l14 60l10 -12H312" /></>
/** Редька: корень, из которого всё растёт. */
export const root: SceneShape = ({ note }) => <><P c="wm" d="M168 60C206 62 214 96 192 122Q176 140 168 178Q160 140 144 122C122 96 130 62 168 60Z" /><P c="bd" d="M166 62C150 44 118 40 108 14C140 14 160 34 168 58C172 30 188 12 216 8C214 36 190 50 172 62Z" /><P c="th" d="M166 58Q148 34 122 22M170 58Q184 34 206 18" /><P c="th" d="M40 78H124M212 78H296" />{note && <N x={264} y={128} w={90} size={36}>{note}</N>}</>
/** Книга из пальмовых листьев. */
export const palm: SceneShape = ({ note }) => (
  <>
    {[38, 78, 118].map((y, i) => <g key={y}><G x={168} y={y + 16} turn={(i - 1) * 2.4}><B x={-128} y={-15} w={256} h={30} r={6} c={i === 1 ? 'bd' : 'md'} />{i === 1 && note ? <N x={0} y={0} w={190} size={22}>{note}</N> : <Script x={-104} y={-4} w={206} rows={2} gap={9} seed={`лист${i}`} />}<C x={-116} y={0} r={3} c="dk" /><C x={116} y={0} r={3} c="dk" /></G></g>)}
    <P d="M52 26Q46 94 54 168M284 26Q290 94 282 168" c="pl-line" />
  </>
)
/** Доска с мелом, строки через черту. */
export const board: SceneShape = ({ note }) => (
  <><B x={42} y={18} w={252} h={138} r={5} c="dk" /><B x={36} y={154} w={264} h={9} r={3} c="wm" o={0.8} />{note.split('|').map((text, i, all) => <N key={i} x={168} y={87 + (i - (all.length - 1) / 2) * 42} w={220} size={34} c="nt hand">{text}</N>)}<B x={228} y={148} w={24} h={6} r={3} c="pl" /></>
)
/** Доска с линиями и жетоны на ней. */
export const tokens: SceneShape = () => <><B x={56} y={22} w={224} h={146} r={6} c="dk" />{[52, 86, 120, 154].map((y, i) => <g key={y}><P c="th" d={`M66 ${y - 8}H270`} />{many([1, 3, 2, 4][i]!, (j) => <C key={j} x={92 + j * 28} y={y - 8} r={10} c={i === 1 && j === 2 ? 'wm' : 'bd'} />)}</g>)}<P c="hot-line" d="M210 144Q240 112 172 82" /><P c="hot-line" d="M184 80l-13 2l6 11" /></>
/** Клетчатая скатерть и жетоны. */
export const cloth: SceneShape = () => {
  const at = (i: number, j: number): Point => [168 + (i - 4) * (19 + j * 3.8), 46 + j * 23]
  return <><P c="md" d={`${line(at(0, 0), at(8, 0), at(8, 5), at(0, 5))}Z`} />{many(40, (n) => { const [i, j] = [n % 8, Math.floor(n / 8)]; return (i + j) % 2 ? <path key={n} class="dk" d={`${line(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1))}Z`} /> : null })}{[[2, 1], [5, 1], [3, 3], [6, 3], [1, 4]].map(([i, j]) => { const [x, y] = at(i! + 0.5, j! + 0.5); return <ellipse key={`${i}`} class="wm" cx={x} cy={y} rx="12" ry="6.5" /> })}</>
}
/** Бочонки с пометками. */
export const barrels: SceneShape = ({ note }) => <>{note.split(' ').map((mark, i, all) => <G key={i} x={168 + (i - (all.length - 1) / 2) * 96} y={98}><P c="bd" d="M-32 -58Q-46 0 -32 58H32Q46 0 32 -58Z" /><ellipse class="md" cx="0" cy="-58" rx="32" ry="8" /><P d="M-38 -32Q0 -22 38 -32M-38 32Q0 42 38 32" c="pl-line" /><N x={0} y={4} w={62} size={28}>{mark}</N></G>)}<P c="th" d="M20 162H316" /></>
/** Полоска бумаги, сложенная много раз. */
export const folded: SceneShape = ({ note }) => <><P d={many(12, (i) => `M92 ${48 + i * 9}H${244}${i < 11 ? `${i % 2 ? `M92 ${48 + i * 9}a4.5 4.5 0 0 0 0 9` : `M244 ${48 + i * 9}a4.5 4.5 0 0 1 0 9`}` : ''}`).join('')} /><P d="M244 147H312" /><P c="th" d="M66 46v104M60 46h12M60 150h12" /><N x={168} y={22} w={200} size={24}>{note}</N></>
/** Струны; note: какая доля звучит. */
export const strings: SceneShape = ({ note }) => <><P c="bd" d="M36 60Q30 98 36 136H300Q306 98 300 136L300 60Z" /><C x={92} y={98} r={22} c="dk" />{[78, 98, 118].map((y, i) => <P key={y} c={i === 1 ? 'cut' : 'pl-line'} d={i === 1 ? 'M46 98H212M212 98H290' : `M46 ${y}H290`} />)}<P c="wm" d="M206 66h12v64h-12z" /><P c="hot-line" d="M46 98Q129 70 212 98Q129 126 46 98" /><N x={129} y={32} w={120} size={28}>{note}</N></>
/** Число или знак, вокруг которого созвездие. */
export const glyph: SceneShape = ({ note }) => {
  const next = chance(`созвездие${note}`)
  const stars = many(11, (i): Point => { const a = (i * 360 / 11 + next() * 16) * Math.PI / 180; return [168 + Math.cos(a) * (134 + next() * 18), 94 + Math.sin(a) * (64 + next() * 18)] })
  const gap = Math.floor(next() * 11)
  return <><g opacity=".5"><Light x={168} y={95} r={104} /></g><P c="th" d={line(...many(9, (i) => stars[(gap + i) % 11]!))} o={0.45} />{stars.map(([x, y], i) => <C key={i} x={x} y={y} r={1.6 + (i % 3) * 0.8} c="pl" />)}<N x={168} y={92} w={226} size={72} c="nt big">{note}</N></>
}
/** Квадрат, который достраивают уголком. */
export const corner: SceneShape = ({ note }) => <><B x={98} y={62} w={96} h={96} c="bd" /><B x={198} y={62} w={34} h={96} c="wm" /><B x={98} y={24} w={96} h={34} c="wm" /><rect class="dash" x="198" y="24" width="34" height="34" /><N x={146} y={112} w={80} size={34}>{note}</N></>
