/* 用 Electron 渲染图标：先出 1024 母版，再用 canvas 高质量降采样各尺寸 + 生成 .ico */
const { app, BrowserWindow } = require('electron')
const fs = require('fs')
const path = require('path')

app.commandLine.appendSwitch('force-device-scale-factor', '1')

const OUT = path.join(__dirname, '..', 'build')
const MASTER = 1024
const PAD_RATIO = 0.045 // icon.html 四周留白比例
const SIZES = [16, 24, 32, 48, 64, 128, 256, 512]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function buildIco(entries) {
  const count = entries.length
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(count, 4)

  let offset = 6 + count * 16
  const dir = Buffer.alloc(count * 16)
  entries.forEach((e, i) => {
    const b = i * 16
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, b + 0)
    dir.writeUInt8(e.size >= 256 ? 0 : e.size, b + 1)
    dir.writeUInt8(0, b + 2)
    dir.writeUInt8(0, b + 3)
    dir.writeUInt16LE(1, b + 4)
    dir.writeUInt16LE(32, b + 6)
    dir.writeUInt32LE(e.data.length, b + 8)
    dir.writeUInt32LE(offset, b + 12)
    offset += e.data.length
  })
  return Buffer.concat([header, dir, ...entries.map((e) => e.data)])
}

const downsample = (dataUrl, size, cropPad = 0) => `(async () => {
  const img = new Image()
  img.src = ${JSON.stringify(dataUrl)}
  await img.decode()
  const pad = ${Math.round(cropPad)}
  const sw = img.width - pad * 2
  const sh = img.height - pad * 2
  const c = document.createElement('canvas')
  c.width = ${size}
  c.height = ${size}
  const ctx = c.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, pad, pad, sw, sh, 0, 0, ${size}, ${size})
  return c.toDataURL('image/png')
})()`

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 400,
    height: 400,
    show: false,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    useContentSize: true,
    paintWhenInitiallyHidden: true,
    webPreferences: { offscreen: false }
  })

  await win.loadFile(path.join(OUT, 'icon.html'))
  await sleep(600)

  win.setContentSize(MASTER, MASTER)
  await sleep(700)

  const shot = await win.webContents.capturePage({ x: 0, y: 0, width: MASTER, height: MASTER })
  const masterPng = shot.toPNG()
  fs.writeFileSync(path.join(OUT, 'icon-1024.png'), masterPng)
  console.log('master', shot.getSize(), masterPng.length, 'bytes')

  const dataUrl = 'data:image/png;base64,' + masterPng.toString('base64')
  const cropPad = MASTER * PAD_RATIO

  const entries = []
  for (const size of SIZES) {
    const url = await win.webContents.executeJavaScript(downsample(dataUrl, size))
    const buf = Buffer.from(url.split(',')[1], 'base64')
    fs.writeFileSync(path.join(OUT, `icon-${size}.png`), buf)
    if (size <= 256) entries.push({ size, data: buf })
    console.log('rendered', size, buf.length)
  }

  // 桌面快捷方式主图
  fs.copyFileSync(path.join(OUT, 'icon-256.png'), path.join(OUT, 'icon.png'))

  // 托盘图标：裁掉外圈留白，留 32px
  const trayUrl = await win.webContents.executeJavaScript(downsample(dataUrl, 32, cropPad))
  fs.writeFileSync(path.join(OUT, 'tray.png'), Buffer.from(trayUrl.split(',')[1], 'base64'))

  // Windows ico
  fs.writeFileSync(path.join(OUT, 'icon.ico'), buildIco(entries))
  console.log('ico', fs.statSync(path.join(OUT, 'icon.ico')).size, 'bytes')

  win.destroy()
  app.quit()
})
