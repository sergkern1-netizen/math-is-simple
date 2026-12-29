import { render } from 'preact'
import '../design/fonts/fonts.css'
import '../design/tokens.css'
import './app.css'
import { openLog, type Log } from '../storage/log'
import { App } from './app'
import { keepStorage, workOffline } from './device'

/** Хранилище недоступно: заниматься можно, а о том, что ответы не сохраняются, скажет экран. */
const noLog = (): Log => {
  const refuse = () => Promise.reject(new Error('Хранилище недоступно'))
  return { all: async () => [], add: refuse, replaceAll: refuse, lastBackup: async () => null, markBackup: refuse, close() {} }
}

async function boot() {
  const log = await openLog().catch(noLog)
  const [events, lastBackup] = await Promise.all([log.all(), log.lastBackup()])
  render(<App start={{ log, events, lastBackup }} />, document.getElementById('root')!)
  void keepStorage()
  workOffline()
}

void boot()
