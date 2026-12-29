import preact from '@preact/preset-vite'
import { defineConfig, type Plugin } from 'vite'

/** Пробная страница: всё приложение одним файлом, чтобы показать его до публикации. Собрать: npm run page */
const oneFile = (): Plugin => ({
  name: 'one-file',
  enforce: 'post',
  generateBundle(_, bundle) {
    const page = bundle['index.html']
    if (page?.type !== 'asset') return
    let html = String(page.source).replace(/<link rel="(apple-touch-icon|icon)"[^>]*>\s*/g, '')
    for (const [name, file] of Object.entries(bundle)) {
      if (file.type === 'chunk') {
        html = html.replace(/<script type="module"[^>]*><\/script>/, '')
        html = html.replace('</body>', () => `<script type="module">${file.code.replaceAll('</script', '<\\/script')}</script>\n</body>`)
      } else if (name.endsWith('.css')) {
        html = html.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${String(file.source)}</style>`)
      } else continue
      delete bundle[name]
    }
    page.source = html.replace('</title>', () => '</title>\n<meta name="claude:search" content="Приложение для устного счёта: человек решает примеры на своей клавиатуре, время сравнивается с его личной целью, после ошибки показан короткий разбор. Главный экран: чёрная дыра в бордовом космосе и кнопка «Решать». Тренажёр по математике, интервальные повторения.">')
  },
})

export default defineConfig({
  base: './',
  publicDir: false,
  resolve: { alias: [{ find: /^\.\/files$/, replacement: new URL('./ui/files.page.ts', import.meta.url).pathname.replace(/^\/(\w:)/, '$1') }] },
  build: { outDir: 'dist-page', assetsInlineLimit: 100_000_000, cssCodeSplit: false, rolldownOptions: { output: { codeSplitting: false } } },
  plugins: [preact(), oneFile()],
})
