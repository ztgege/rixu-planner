/* 生成便携版启动画面 splash.bmp（NSIS 只接受 BMP） */
const { app, BrowserWindow } = require('electron')
const fs = require('fs')
const path = require('path')

app.commandLine.appendSwitch('force-device-scale-factor', '1')

const OUT = path.join(__dirname, '..', 'build')
const W = 480
const H = 300
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

/** 把 BGRA 位图写成 24bit BMP（自下而上，行 4 字节对齐） */
function writeBmp(file, bgra, width, height) {
  const rowSize = Math.ceil((width * 3) / 4) * 4
  const pixelSize = rowSize * height
  const fileSize = 54 + pixelSize
  const buf = Buffer.alloc(fileSize)

  buf.write('BM', 0, 'ascii')
  buf.writeUInt32LE(fileSize, 2)
  buf.writeUInt32LE(54, 10)
  buf.writeUInt32LE(40, 14)
  buf.writeInt32LE(width, 18)
  buf.writeInt32LE(height, 22)
  buf.writeUInt16LE(1, 26)
  buf.writeUInt16LE(24, 28)
  buf.writeUInt32LE(0, 30)
  buf.writeUInt32LE(pixelSize, 34)
  buf.writeInt32LE(2835, 38)
  buf.writeInt32LE(2835, 42)

  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * width * 4
    const dstRow = 54 + y * rowSize
    for (let x = 0; x < width; x++) {
      const s = srcRow + x * 4
      const d = dstRow + x * 3
      buf[d] = bgra[s] // B
      buf[d + 1] = bgra[s + 1] // G
      buf[d + 2] = bgra[s + 2] // R
    }
  }
  fs.writeFileSync(file, buf)
  return fileSize
}

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: W,
    height: H,
    show: false,
    frame: false,
    useContentSize: true,
    paintWhenInitiallyHidden: true,
    backgroundColor: '#eef1f8'
  })
  await win.loadFile(path.join(OUT, 'splash.html'))
  await sleep(700)
  const img = await win.webContents.capturePage({ x: 0, y: 0, width: W, height: H })
  const size = img.getSize()
  const bgra = img.toBitmap()
  const bytes = writeBmp(path.join(OUT, 'splash.bmp'), bgra, size.width, size.height)
  console.log('splash.bmp', size, bytes, 'bytes')
  win.destroy()
  app.quit()
})
