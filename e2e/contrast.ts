import type { Page } from '@playwright/test'

// axe cannot infer contrast on a star field. Sample the actual pixels behind solid
// glyph strokes in two otherwise identical Chromium frames. Only use still scenes.
export async function measureText(page: Page) {
  const frame = async () =>
    (await page.screenshot({ animations: 'disabled', scale: 'css' })).toString('base64')
  const visible = await frame()
  const style = await page.addStyleTag({
    content:
      '*{-webkit-text-fill-color:transparent!important;caret-color:transparent!important;text-shadow:none!important}',
  })
  const empty = await frame()
  await style.evaluate((n) => (n as HTMLStyleElement).remove())
  return page.evaluate(
    async ({ visible, empty }) => {
      const pixels = async (data: string) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + data
        await img.decode()
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(img, 0, 0)
        return ctx.getImageData(0, 0, img.width, img.height).data
      }
      const [on, off] = await Promise.all([pixels(visible), pixels(empty)])
      function luminance(r: number, g: number, b: number) {
        function linear(value: number) {
          const v = value / 255
          return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
        }
        return 0.05 + 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
      }
      const low: Array<{ text: string; contrast: number; required: number; count: number }> = []
      const parent = document.querySelector('dialog[open]') ?? document.body
      const walk = document.createTreeWalker(parent, NodeFilter.SHOW_TEXT)
      const range = document.createRange()
      let total = 0
      while (walk.nextNode()) {
        const text = walk.currentNode.textContent?.trim(),
          el = walk.currentNode.parentElement
        if (!text || !el || el.closest('script,style,svg,.sr,:disabled,[aria-hidden=true]'))
          continue
        const css = getComputedStyle(el)
        if (css.visibility !== 'visible' || css.display === 'none') continue
        const required = parseFloat(css.fontSize) >= 24 ? 3 : 4.5
        const [r, g, b] = css.color.match(/[0-9.]+/g)!.map(Number)
        const ink = luminance(r, g, b)
        range.selectNodeContents(walk.currentNode)
        let min = Infinity,
          count = 0
        for (const area of range.getClientRects()) {
          for (
            let y = Math.max(0, Math.floor(area.top));
            y < Math.min(innerHeight, area.bottom);
            y++
          )
            for (
              let x = Math.max(0, Math.floor(area.left));
              x < Math.min(innerWidth, area.right);
              x++
            ) {
              const k = 4 * (y * innerWidth + x)
              const delta = (i: number) => Math.abs(on[k + i] - off[k + i])
              if (delta(0) + delta(1) + delta(2) < 60) continue
              if (Math.abs(r - on[k]) + Math.abs(g - on[k + 1]) + Math.abs(b - on[k + 2]) > 80)
                continue
              const bg = luminance(off[k], off[k + 1], off[k + 2])
              const ratio = Math.max(ink / bg, bg / ink)
              total++
              min = Math.min(min, ratio)
              if (ratio < required) count++
            }
        }
        if (count) low.push({ text: text.slice(0, 42), contrast: +min.toFixed(2), required, count })
      }
      return { total, low }
    },
    { visible, empty },
  )
}
