import { topics } from '../content'
import { learners, live } from './learners'

for (const [name, learner] of Object.entries(learners)) {
  const runs = [1, 2, 3, 4, 5].map((seed) => live(learner, name === 'один пример в день' ? 365 : 90, seed))
  const mid = (values: (number | undefined)[]) => { const v = values.map((x) => x ?? Infinity).sort((a, b) => a - b)[2]!; return Number.isFinite(v) ? String(v) : '—' }
  console.log(name.padEnd(30), topics.map((t) => `${t.id} ${mid(runs.map((r) => r.mastered[t.id]))}/${mid(runs.map((r) => r.fixed[t.id]))}`).join('  '))
}
