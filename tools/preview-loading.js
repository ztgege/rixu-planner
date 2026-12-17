const { app, BrowserWindow } = require('electron')
const fs = require('fs')
const path = require('path')

app.commandLine.appendSwitch('force-device-scale-factor', '1')

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 480,
    height: 300,
    show: true,
    frame: false,
    useContentSize: true,
    backgroundColor: '#eef1f8'
  })
  await win.loadFile(path.join(__dirname, '..', 'dist', 'loading.html'))
  await new Promise((r) => setTimeout(r, 420))
  const img = await win.webContents.capturePage({ x: 0, y: 0, width: 480, height: 300 })
  const out = path.join(app.getPath('temp'), process.env.IMG || 'loading.png')
  fs.writeFileSync(out, img.toPNG())
  console.log('loading shot ->', out)
  app.quit()
})
