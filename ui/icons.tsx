/** Значки одной толщины, нарисованы для этого приложения. */
const Icon = ({ d, box = 22 }: { d: string; box?: number }) => <svg viewBox={`0 0 ${box} ${box}`} aria-hidden="true"><path d={d} /></svg>

export const Cross = () => <Icon d="M5.5 5.5l11 11M16.5 5.5l-11 11" />
export const Back = () => <Icon d="M13.6 4.4 7 11l6.6 6.6" />
/** Раскрытая книга: истории, к которым можно вернуться. */
export const Book = () => <Icon d="M11 6.2C9.3 4.9 6.7 4.4 3 4.6v11.6c3.7-.2 6.3.3 8 1.6 1.7-1.3 4.3-1.8 8-1.6V4.6c-3.7-.2-6.3.3-8 1.6zM11 6.2v11.6" />
export const Save = () => <Icon d="M11 3v10.2M7 9.4l4 4 4-4M3.5 14.5v2.7A1.8 1.8 0 0 0 5.3 19h11.4a1.8 1.8 0 0 0 1.8-1.8v-2.7" />
export const Restore = () => <Icon d="M3.6 4.4v4.8h4.8M4 9.2a7.6 7.6 0 1 1-.4 3.6" />
export const Erase = () => <Icon box={27} d="M9.5 6h13v15h-13L3.5 13.5zM12.5 10.5l6 6M18.5 10.5l-6 6" />
export const Minus = () => <Icon box={27} d="M6.5 13.5h14" />
/** Черта дроби: два места, верх и низ. */
export const Bar = () => <Icon box={27} d="M5.5 13.5h16M9.8 3.4h7.4v6.6H9.8zM9.8 17h7.4v6.6H9.8z" />
export const Go = () => <svg class="go" viewBox="0 0 8 14" aria-hidden="true"><path d="M1.2 1.2 6.8 7l-5.6 5.8" /></svg>
export const Sliders = () => (
  <svg viewBox="0 0 22 22" aria-hidden="true"><path d="M3 7h8.6M16.6 7H19M3 15h2.4M10.4 15H19" /><circle cx="14.1" cy="7" r="2.4" /><circle cx="7.9" cy="15" r="2.4" /></svg>
)
export const Check = () => <Icon d="M3.5 6.2l1.8 1.8 3-3.4M3.5 14.4l1.8 1.8 3-3.4M12 6.6h6.5M12 14.8h6.5" />
export const Stopwatch = () => (
  <svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="12.6" r="7" /><path d="M11 12.6l2.8-3M8.8 2.6h4.4" /></svg>
)
