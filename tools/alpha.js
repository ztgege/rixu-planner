const { app, nativeImage } = require('electron')
const path = require('path')
const fs = require('fs')
app.whenReady().then(() => {
  const file = path.join(app.getPath('temp'), process.env.IMG || 'alarm7.png')
  const img = nativeImage.createFromPath(file)
  const { width, height } = img.getSize()
  const buf = img.toBitmap()
  const at = (x, y) => {
    const i = (y * width + x) * 4
    return [buf[i + 2], buf[i + 1], buf[i], buf[i + 3]] // RGB + A
  }
  console.log('size', width, height)
  const pts = [
    ['(1,1)', 1, 1],
    ['(12,12)', 12, 12],
    ['(24,24)', 24, 24],
    ['(40,40)', 40, 40],
    ['(1,120)', 1, 120],
    ['(12,120)', 12, 120],
    ['(24,120)', 24, 120],
    ['(228,1)', 228, 1],
    ['(228,12)', 228, 12],
    ['(228,height-2)', 228, height - 2],
    ['(228,height-14)', 228, height - 14]
  ]
  for (const [label, x, y] of pts) console.log(label, 'RGBA=', JSON.stringify(at(x, y)))
  // 沿水平中线从左边缘向内扫描，看 alpha 是否渐变
  const row = Math.floor(height / 2)
  const line = []
  for (let x = 0; x < 34; x += 2) line.push(at(x, row)[3])
  console.log('alpha scan y=' + row, JSON.stringify(line))
  app.quit()
})
