/** Замена files.ts для пробной страницы: в её рамке браузер не даёт сохранять файлы. */
export const giveFile = (_name: string, _text: string): Promise<boolean> =>
  Promise.reject(new Error('Это пробная страница, файлы здесь не сохраняются. В самом приложении копия работает.'))

export { askFile } from './files.ts'
