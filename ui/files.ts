/** Отдаёт файл человеку: на iPhone через меню «Поделиться», на компьютере обычной загрузкой. Ложь, если человек передумал. */
export async function giveFile(name: string, text: string): Promise<boolean> {
  const file = new File([text], name, { type: 'application/json' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return true
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false
      // Меню не открылось: отдаём файл обычной загрузкой.
    }
  }
  const url = URL.createObjectURL(file)
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return true
}

/** Просит выбрать файл. null, если человек передумал. */
export function askFile(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json', hidden: true })
    // Вне страницы Safari может забыть о поле раньше, чем файл выбран.
    document.body.append(input)
    const done = () => input.remove()
    input.addEventListener('change', () => {
      done()
      const file = input.files?.[0]
      if (file) file.text().then(resolve, reject)
      else resolve(null)
    })
    input.addEventListener('cancel', () => { done(); resolve(null) })
    input.click()
  })
}
