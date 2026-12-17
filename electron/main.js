const { app, BrowserWindow, ipcMain, shell, dialog, Tray, Menu, Notification, nativeImage, screen } = require('electron')
const path = require('path')
const fs = require('fs')
const { pathToFileURL } = require('url')
const { Store } = require('./db')

const isDev = !app.isPackaged
const SHOT = process.argv.includes('--screenshot')
const HIDDEN_START = process.argv.includes('--hidden')

// 闹钟铃声需要自动播放，不受手势策略限制
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')

// 截图模式下固定 1x 缩放，保证尺寸可预期
if (SHOT) app.commandLine.appendSwitch('force-device-scale-factor', '1')

app.setAppUserModelId('com.rixu.plan')

/* ---------------- 全局状态 ---------------- */
let store = null
let win = null
let tray = null
let quitting = false
let trayOpenToday = 0
let trayTipShown = false
let lastReminderMinute = ''
let firedKeys = new Set()
let firedDay = ''

const settingsCache = {
  theme: 'auto',
  tray: true,
  reminders: true,
  autoLaunch: false,
  remindMode: 'alarm',
  remindSound: 'alarm',
  remindSoundFile: null,
  remindVolume: 80,
  remindLead: 0,
  remindSnooze: 5
}

const REPEAT_LABELS = { daily: '每天', weekdays: '工作日', weekly: '每周', monthly: '每月' }
const MINUTE = 60000

const pad = (n) => String(n).padStart(2, '0')
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parseYMD = (s) => {
  const [y, m, d] = String(s).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/**
 * 改名后 userData 目录会从「个人计划」变成「日序」，
 * 首次启动时把旧目录里的数据库复制过来，保证老数据不丢。
 */
function migrateUserData(oldName = '个人计划') {
  try {
    const cur = app.getPath('userData')
    const old = path.join(app.getPath('appData'), oldName)
    if (path.resolve(cur) === path.resolve(old)) return
    if (!fs.existsSync(old)) return
    if (fs.existsSync(path.join(cur, 'planner.db'))) return
    fs.mkdirSync(cur, { recursive: true })
    let n = 0
    for (const f of ['planner.db', 'planner.db-wal', 'planner.db-shm', 'planner-data.json', 'planner-data.json.bak']) {
      const src = path.join(old, f)
      if (!fs.existsSync(src)) continue
      fs.copyFileSync(src, path.join(cur, f))
      n++
    }
    if (n) console.log('[db] 已从旧目录迁移 ' + n + ' 个文件')
  } catch (e) {
    console.log('[db] 迁移失败 ' + e.message)
  }
}

function dbFile() {
  return path.join(app.getPath('userData'), 'planner.db')
}

function iconPath(file) {
  const candidates = [
    path.join(process.resourcesPath || '', 'build', file), // 打包后 extraResources 里的真实文件
    path.join(__dirname, '..', 'build', file),
    path.join(app.getAppPath(), 'build', file)
  ]
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p
    } catch (e) {}
  }
  return null
}

/* ---------------- 旧数据迁移 ---------------- */
function migrateLegacy() {
  const legacy = path.join(app.getPath('userData'), 'planner-data.json')
  if (!fs.existsSync(legacy)) return
  const counts = store.counts()
  if (counts.tasks || counts.plans) return
  try {
    const raw = JSON.parse(fs.readFileSync(legacy, 'utf8'))
    const res = store.save({
      plans: raw.plans || [],
      tasks: raw.tasks || [],
      reviews: raw.reviews || [],
      settings: raw.settings || {}
    })
    if (res.ok) {
      fs.renameSync(legacy, legacy + '.bak')
      console.log('[db] 已从旧 JSON 迁移到 SQLite')
    }
  } catch (e) {
    console.log('[db] 迁移失败：' + e.message)
  }
}

/* ---------------- 开机自启动 ---------------- */
function autoLaunchPath() {
  return process.env.PORTABLE_EXECUTABLE_FILE || process.execPath
}

function currentAutoLaunch() {
  try {
    return !!app.getLoginItemSettings({ path: autoLaunchPath() }).openAtLogin
  } catch (e) {
    return false
  }
}

function applyAutoLaunch(on) {
  try {
    const p = autoLaunchPath()
    const cur = !!app.getLoginItemSettings({ path: p }).openAtLogin
    if (cur === !!on && settingsCache.autoLaunch === !!on) return
    app.setLoginItemSettings({
      openAtLogin: !!on,
      path: p,
      args: ['--hidden']
    })
    settingsCache.autoLaunch = !!on
  } catch (e) {
    console.log('[auto-launch] ' + e.message)
  }
}

/* ---------------- 托盘 ---------------- */
function trayImage() {
  const png = iconPath('tray.png')
  if (png) {
    const img = nativeImage.createFromPath(png)
    if (!img.isEmpty()) return img
  }
  const ico = iconPath('icon.ico')
  return ico ? nativeImage.createFromPath(ico) : nativeImage.createEmpty()
}

function buildTrayMenu() {
  return Menu.buildFromTemplate([
    { label: '打开「日序」', click: () => showWindow() },
    {
      label: trayOpenToday > 0 ? `今天还有 ${trayOpenToday} 项待办` : '今天的待办都完成了',
      enabled: false
    },
    { type: 'separator' },
    {
      label: '新建任务',
      click: () => {
        showWindow()
        if (win) win.webContents.send('app:new-task')
      }
    },
    {
      label: '今日复盘',
      click: () => {
        showWindow()
        if (win) win.webContents.send('app:goto', 'review')
      }
    },
    { type: 'separator' },
    {
      label: '开机自启动',
      type: 'checkbox',
      checked: currentAutoLaunch(),
      click: (item) => {
        applyAutoLaunch(item.checked)
        if (win) win.webContents.send('app:settings-changed', { autoLaunch: item.checked })
        syncTray()
      }
    },
    {
      label: '桌面提醒',
      type: 'checkbox',
      checked: !!settingsCache.reminders,
      click: (item) => {
        settingsCache.reminders = item.checked
        if (win) win.webContents.send('app:settings-changed', { reminders: item.checked })
        syncTray()
      }
    },
    {
      label: '最小化到托盘',
      type: 'checkbox',
      checked: !!settingsCache.tray,
      click: (item) => {
        settingsCache.tray = item.checked
        if (win) win.webContents.send('app:settings-changed', { tray: item.checked })
        syncTray()
      }
    },
    { type: 'separator' },
    {
      label: '退出',
      click: () => {
        quitting = true
        app.quit()
      }
    }
  ])
}

function syncTray() {
  if (!settingsCache.tray) {
    if (tray) {
      tray.destroy()
      tray = null
    }
    return
  }
  if (!tray) {
    try {
      tray = new Tray(trayImage())
      tray.on('click', () => (win && win.isVisible() ? win.hide() : showWindow()))
      tray.on('double-click', () => showWindow())
    } catch (e) {
      console.log('[tray] ' + e.message)
      return
    }
  }
  tray.setToolTip(trayOpenToday > 0 ? `日序 · 今天还有 ${trayOpenToday} 项` : '日序')
  tray.setContextMenu(buildTrayMenu())
}

/* ---------------- 通知 ---------------- */
function notify(title, body) {
  if (!Notification.isSupported()) return
  const opt = { title, body: body || '现在该做了' }
  const ico = iconPath('icon.ico')
  if (ico) opt.icon = ico
  const n = new Notification(opt)
  n.on('click', () => showWindow())
  n.show()
}

/* ---------------- 提醒（闹钟式） ---------------- */
function toMinutes(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''))
  if (!m) return null
  const h = Number(m[1])
  const mi = Number(m[2])
  if (h > 23 || mi > 59) return null
  return h * 60 + mi
}

function remindCfg() {
  const s = settingsCache
  const file = s.remindSoundFile
  return {
    enabled: s.reminders !== false,
    mode: s.remindMode || 'alarm',
    sound: s.remindSound || 'alarm',
    soundUrl: file ? pathToFileURL(file).href : null,
    soundName: file ? path.basename(file) : '',
    volume: Number.isFinite(Number(s.remindVolume)) ? Number(s.remindVolume) : 80,
    lead: Number(s.remindLead) || 0,
    snooze: Number(s.remindSnooze) || 5,
    theme: s.theme || 'auto'
  }
}

/** 任务是否应在这一天提醒：一次性任务没写日期时按「今天」算 */
function occursOn(row, date) {
  const rep = row.repeat || 'none'
  if (rep === 'none') {
    if (!row.due) return true
    return row.due === date
  }
  if (row.paused) return false
  const start = row.due || String(row.createdAt || '').slice(0, 10) || date
  if (date < start) return false
  const d = parseYMD(date)
  if (rep === 'daily') return true
  if (rep === 'weekdays') return d.getDay() >= 1 && d.getDay() <= 5
  if (rep === 'weekly') return d.getDay() === parseYMD(start).getDay()
  if (rep === 'monthly') {
    const sd = parseYMD(start).getDate()
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
    return d.getDate() === Math.min(sd, last)
  }
  return true
}

/* ----- 已提醒去重（跨天重置，持久化到 meta，重启不会重复响） ----- */
function loadFired() {
  try {
    const raw = store.getMeta('fired')
    if (!raw) return
    const data = JSON.parse(raw)
    if (data && data.day === ymd()) {
      firedDay = data.day
      firedKeys = new Set(data.keys || [])
    }
  } catch (e) {}
}

function persistFired() {
  try {
    store.setMeta('fired', JSON.stringify({ day: firedDay, keys: [...firedKeys] }))
  } catch (e) {}
}

/* ----- 闹钟窗口 ----- */
let alarmWin = null
let alarmItems = []
const snoozes = []

function alarmBounds(count) {
  const { workArea } = screen.getPrimaryDisplay()
  const width = 464
  const height = 236 + Math.max(0, count - 1) * 96
  return {
    x: Math.round(workArea.x + (workArea.width - width) / 2),
    y: Math.round(workArea.y + (workArea.height - height) / 2),
    width,
    height
  }
}

function resizeAlarm() {
  if (!alarmWin || alarmWin.isDestroyed()) return
  const b = alarmBounds(alarmItems.length || 1)
  alarmWin.setBounds(b)
}

function closeAlarmWin() {
  alarmItems = []
  if (alarmWin && !alarmWin.isDestroyed()) {
    alarmWin.destroy()
  }
  alarmWin = null
}

function ensureAlarmWin() {
  if (alarmWin && !alarmWin.isDestroyed()) return alarmWin
  alarmWin = new BrowserWindow({
    ...alarmBounds(alarmItems.length || 1),
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    show: false,
    hasShadow: false,
    thickFrame: false,
    roundedCorners: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false
    }
  })
  alarmWin.setAlwaysOnTop(true, 'screen-saver')
  alarmWin.loadFile(path.join(__dirname, '../dist/reminder.html'))
  alarmWin.webContents.on('did-finish-load', () => {
    if (!alarmWin || alarmWin.isDestroyed()) return
    alarmWin.webContents.send('reminder:update', { items: alarmItems, cfg: remindCfg(), play: true })
    resizeAlarm()
  })
  alarmWin.once('ready-to-show', () => {
    if (!alarmWin || alarmWin.isDestroyed()) return
    alarmWin.show()
    alarmWin.focus()
    try {
      alarmWin.flashFrame(true)
    } catch (e) {}
  })
  alarmWin.on('closed', () => {
    alarmWin = null
    alarmItems = []
  })
  return alarmWin
}

function pushAlarm(item) {
  if (!alarmItems.some((x) => x.id === item.id)) alarmItems.push(item)
  if (process.env.SHOT_ALARM) {
    setTimeout(async () => {
      try {
        const img = await alarmWin.webContents.capturePage()
        fs.writeFileSync(path.join(app.getPath('temp'), process.env.SHOT_ALARM), img.toPNG())
        console.log('[alarm-shot] saved ' + process.env.SHOT_ALARM)
      } catch (e) {
        console.log('[alarm-shot] ' + e.message)
      }
      quitting = true
      app.quit()
    }, 1800)
  }
  const w = ensureAlarmWin()
  if (!w.webContents.isLoading()) {
    w.webContents.send('reminder:update', { items: alarmItems, cfg: remindCfg(), play: true })
    resizeAlarm()
  }
  if (!w.isVisible()) w.show()
  w.focus()
  try {
    w.flashFrame(true)
  } catch (e) {}
}

function removeAlarmItem(id) {
  alarmItems = alarmItems.filter((x) => x.id !== id)
  if (!alarmItems.length) {
    closeAlarmWin()
    return
  }
  if (alarmWin && !alarmWin.isDestroyed()) {
    alarmWin.webContents.send('reminder:update', { items: alarmItems, cfg: remindCfg(), play: false })
    resizeAlarm()
  }
}

function notifySystem(item) {
  if (!Notification.isSupported()) return
  const opt = { title: item.title || '待办提醒', body: (item.remind ? item.remind + ' · ' : '') + '该处理这件事了' }
  const ico = iconPath('icon.ico')
  if (ico) opt.icon = ico
  const n = new Notification(opt)
  n.on('click', () => showWindow())
  n.show()
}

function fireReminder(task, note) {
  const cfg = remindCfg()
  const item = {
    id: task.id,
    title: task.title || '待办提醒',
    remind: task.remind || '',
    repeatLabel: REPEAT_LABELS[task.repeat] || '',
    note: note || ''
  }
  console.log('[remind] fire', item.title, item.remind, cfg.mode)
  if (process.env.DEBUG_REMIND) {
    try {
      fs.appendFileSync(path.join(app.getPath('temp'), 'planner-remind.log'), `[remind] FIRE ${item.title} ${item.remind} mode=${cfg.mode} sound=${cfg.sound}\n`)
    } catch (e) {}
  }
  if (cfg.mode === 'system' || cfg.mode === 'both') notifySystem(item)
  if (cfg.mode === 'alarm' || cfg.mode === 'both') pushAlarm(item)
  if (cfg.sound === 'system') {
    try {
      shell.beep()
    } catch (e) {}
  }
}

function checkReminders() {
  if (!store) return
  const now = new Date()
  const day = ymd(now)
  const mins = now.getHours() * 60 + now.getMinutes()

  if (day !== firedDay) {
    firedDay = day
    firedKeys = new Set()
    persistFired()
  }

  // 稍后提醒到点
  for (let i = snoozes.length - 1; i >= 0; i--) {
    if (Date.now() >= snoozes[i].at) {
      const it = snoozes.splice(i, 1)[0]
      fireReminder(it.task, '稍后提醒')
    }
  }

  const cfg = remindCfg()
  if (!cfg.enabled) return

  let rows = []
  try {
    rows = store.taskRows()
  } catch (e) {
    return
  }

  if (process.env.DEBUG_REMIND) {
    const line = `[remind] scan ${day} ${mins} rows=${rows.length} enabled=${cfg.enabled}\n`
    console.log(line.trim())
    try {
      fs.appendFileSync(path.join(app.getPath('temp'), 'planner-remind.log'), line)
    } catch (e) {}
  }
  for (const row of rows) {
    if (row.paused) continue
    const target = toMinutes(row.remind)
    if (target == null) continue
    const at = target - cfg.lead
    if (at < 0) continue
    if (mins < at) continue
    if (mins - at > 60) continue // 错过 1 小时以上就不再补响，避免开机后一通乱响
    const key = `${row.id}:${day}`
    if (firedKeys.has(key)) continue
    if (!occursOn(row, day)) continue
    if (!row.repeat || row.repeat === 'none') {
      if (row.done) continue
    } else {
      try {
        if (store.doneDates(row.id).includes(day)) continue
      } catch (e) {}
    }
    firedKeys.add(key)
    persistFired()
    fireReminder(row, cfg.lead ? `提前 ${cfg.lead} 分钟` : '')
  }
}

/* ---------------- 启动加载动画 ---------------- */
let splashWin = null
let splashAt = 0
let splashShownAt = 0
// 只有便携版（解压慢）才需要启动动画；安装版 / 绿色版启动很快，弹框反而多余
const IS_PORTABLE = !!process.env.PORTABLE_EXECUTABLE_FILE
const NO_SPLASH =
  SHOT ||
  HIDDEN_START ||
  process.env.NO_SPLASH === '1' ||
  (!IS_PORTABLE && process.env.FORCE_SPLASH !== '1')

function createSplash() {
  if (process.env.DEBUG_SPLASH) {
    console.log('[splash] gate portable=' + IS_PORTABLE + ' noSplash=' + NO_SPLASH + ' shot=' + SHOT + ' hidden=' + HIDDEN_START)
  }
  if (NO_SPLASH) return
  splashAt = Date.now()
  splashWin = new BrowserWindow({
    width: 480,
    height: 300,
    frame: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    center: true,
    show: false,
    backgroundColor: '#eef1f8',
    title: '日序',
    webPreferences: { contextIsolation: true, nodeIntegration: false, backgroundThrottling: false }
  })
  splashWin.loadFile(path.join(__dirname, '../dist/loading.html'))
  splashWin.once('ready-to-show', () => {
    if (splashWin && !splashWin.isDestroyed()) {
      splashWin.show()
      splashShownAt = Date.now()
      console.log('[splash] shown')
    }
  })
  splashWin.on('closed', () => {
    splashWin = null
  })
}

/** 关闭启动动画（至少展示 620ms，避免一闪而过），再回调显示主窗口 */
function closeSplash(onDone) {
  if (!splashWin || splashWin.isDestroyed()) {
    onDone && onDone()
    return
  }
  // 启动动画还没显示出来就结束，说明内容已经好了，直接收掉不拖时间
  if (!splashShownAt) {
    killSplash()
    onDone && onDone()
    return
  }
  // 至少让动画完整播一小段，避免一闪而过
  const wait = Math.max(0, 500 - (Date.now() - splashShownAt))
  setTimeout(() => {
    try {
      if (splashWin && !splashWin.isDestroyed()) splashWin.destroy()
    } catch (e) {}
    splashWin = null
    console.log('[splash] closed after ' + (Date.now() - splashAt) + 'ms')
    onDone && onDone()
  }, wait)
}

function killSplash() {
  try {
    if (splashWin && !splashWin.isDestroyed()) splashWin.destroy()
  } catch (e) {}
  splashWin = null
}

/* ---------------- 窗口 ---------------- */
function createWindow() {
  win = new BrowserWindow({
    width: 1240,
    height: 820,
    minWidth: 980,
    minHeight: 640,
    show: false,
    frame: false,
    backgroundColor: '#eef1f8',
    title: '日序',
    icon: iconPath('icon.ico') || undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false
    }
  })

  win.loadFile(path.join(__dirname, '../dist/index.html'))

  win.once('ready-to-show', () => {
    if (SHOT) return
    try {
      win.webContents.setZoomFactor(Math.min(1.6, Math.max(0.8, Number(settingsCache.fontScale) || 1)))
    } catch (e) {}
    if (HIDDEN_START) return
    // 启动动画一直显示到内容就绪，避免白屏闪一下
    closeSplash(() => {
      if (win && !win.isDestroyed()) {
        win.show()
        win.focus()
      }
    })
  })

  if (SHOT) {
    // 玻璃层需要窗口处于可见状态才会被合成器光栅化
    win.showInactive()
    setTimeout(async () => {
      try {
        if (process.env.SHOT_JS) {
          try {
            const r = await win.webContents.executeJavaScript(process.env.SHOT_JS, true)
            if (r !== undefined) console.log('[shot-js] result: ' + JSON.stringify(r))
          } catch (e) {
            console.log('[shot-js] ' + e.message)
          }
          await new Promise((r) => setTimeout(r, 900))
        }
        const rect = process.env.SHOT_RECT
        const opt = rect
          ? (() => {
              const [x, y, width, height] = rect.split(',').map(Number)
              return { x, y, width, height }
            })()
          : undefined
        const img = await win.webContents.capturePage(opt)
        const out = path.join(app.getPath('temp'), process.env.SHOT_NAME || 'planner-shot.png')
        fs.writeFileSync(out, img.toPNG())
        console.log('[shot] saved to ' + out)
      } catch (e) {
        console.log('[shot] failed ' + e)
      }
      quitting = true
      app.quit()
    }, 2600)
  }

  const sendState = () => {
    if (win && !win.isDestroyed()) win.webContents.send('win:state', { maximized: win.isMaximized() })
  }
  win.on('maximize', sendState)
  win.on('unmaximize', sendState)

  win.webContents.on('console-message', (_e, level, message, line, sourceId) => {
    if (level >= 2) console.log('[renderer]', message, sourceId ? `(${path.basename(sourceId)}:${line})` : '')
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  // 关闭：最小化到托盘而不是退出
  win.on('close', (e) => {
    if (quitting) return
    if (settingsCache.tray) {
      e.preventDefault()
      win.hide()
      if (!trayTipShown) {
        trayTipShown = true
        notify('日序仍在后台运行', '已最小化到系统托盘，点击托盘图标可重新打开')
      }
      return
    }
    quitting = true
    app.quit()
  })

  win.on('closed', () => {
    win = null
  })
}

function showWindow() {
  if (!win) {
    createWindow()
    return
  }
  if (win.isMinimized()) win.restore()
  if (!win.isVisible()) win.show()
  win.focus()
}

/* ---------------- IPC ---------------- */
ipcMain.handle('data:load', () => {
  try {
    // 首次启动（从未写过数据）时返回 null，由界面写入示例数据；
    // 用户主动清空过（initialized=1）则按原样加载空数据，不重新灌示例
    if (store.isEmpty() && store.getMeta('initialized') !== '1') return null
    const data = store.load()
    Object.assign(settingsCache, data.settings || {})
    settingsCache.autoLaunch = currentAutoLaunch()
    syncTray()
    return data
  } catch (e) {
    console.log('[data:load] ' + e.message)
    return null
  }
})

ipcMain.handle('data:save', (_e, data) => {
  const res = store.save(data)
  if (res.ok) {
    try {
      store.setMeta('initialized', '1')
    } catch (e) {}
    const s = data.settings || {}
    for (const k of ['remindMode', 'remindSound', 'remindSoundFile', 'remindVolume', 'remindLead', 'remindSnooze']) {
      if (k in s) settingsCache[k] = s[k]
    }
    settingsCache.reminders = s.reminders !== false
    settingsCache.tray = s.tray !== false
    if ('autoLaunch' in s) applyAutoLaunch(!!s.autoLaunch)
    syncTray()
  }
  return res
})

ipcMain.handle('data:path', () => dbFile())
ipcMain.handle('data:openFolder', () => {
  try {
    shell.showItemInFolder(dbFile())
  } catch (e) {}
})
ipcMain.handle('data:stats', () => store.counts())

ipcMain.handle('data:export', async (_e, data, format = 'json') => {
  const stamp = ymd()

  if (format === 'sqlite') {
    const res = await dialog.showSaveDialog(win, {
      title: '导出 SQLite 备份',
      defaultPath: path.join(app.getPath('documents'), `日序备份-${stamp}.db`),
      filters: [{ name: 'SQLite 数据库', extensions: ['db'] }]
    })
    if (res.canceled || !res.filePath) return { ok: false, canceled: true }
    try {
      if (!store) throw new Error('数据库还没就绪')
      store.exportSqlite(res.filePath)
      return { ok: true, path: res.filePath }
    } catch (e) {
      return { ok: false, error: '导出失败：' + e.message }
    }
  }

  const res = await dialog.showSaveDialog(win, {
    title: '导出数据',
    defaultPath: path.join(app.getPath('documents'), `日序备份-${stamp}.json`),
    filters: [{ name: 'JSON', extensions: ['json'] }]
  })
  if (res.canceled || !res.filePath) return { ok: false, canceled: true }
  try {
    fs.writeFileSync(res.filePath, JSON.stringify(data, null, 2), 'utf8')
    return { ok: true, path: res.filePath }
  } catch (e) {
    return { ok: false, error: String(e.message) }
  }
})

/** 用外部 .db 覆盖当前数据库（先校验表结构，再备份、替换、重开） */
function importSqliteBackup(src) {
  let probe = null
  try {
    const { DatabaseSync } = require('node:sqlite')
    probe = new DatabaseSync(src, { readOnly: true })
    const tables = probe.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name)
    if (!tables.includes('tasks') || !tables.includes('plans')) {
      return { ok: false, error: '这个文件不是日序的数据库备份' }
    }
    const n = probe.prepare('SELECT (SELECT COUNT(*) FROM tasks) + (SELECT COUNT(*) FROM plans) AS n').get().n
    if (!n) return { ok: false, error: '这个备份里没有任务或计划' }
  } catch (e) {
    return { ok: false, error: '无法读取该数据库：' + e.message }
  } finally {
    try {
      probe && probe.close()
    } catch (e) {}
  }

  const target = dbFile()
  try {
    if (fs.existsSync(target)) fs.copyFileSync(target, target + '.bak')
    store && store.close()
    for (const suffix of ['-wal', '-shm', '.bak-wal', '.bak-shm']) {
      try {
        fs.rmSync(target + suffix)
      } catch (e) {}
    }
    fs.copyFileSync(src, target)
    store = new Store(target)
    settingsCache.autoLaunch = currentAutoLaunch()
    return { ok: true, data: store.load(), path: src }
  } catch (e) {
    try {
      store = new Store(target)
    } catch (err) {}
    return { ok: false, error: '导入失败：' + e.message }
  }
}

ipcMain.handle('data:import', async () => {
  const res = await dialog.showOpenDialog(win, {
    title: '导入备份',
    properties: ['openFile'],
    filters: [
      { name: '备份文件（JSON / SQLite）', extensions: ['json', 'db', 'sqlite', 'sqlite3'] },
      { name: 'JSON', extensions: ['json'] },
      { name: 'SQLite 数据库', extensions: ['db', 'sqlite', 'sqlite3'] }
    ]
  })
  if (res.canceled || !res.filePaths[0]) return { ok: false, canceled: true }

  const file = res.filePaths[0]
  const ext = path.extname(file).toLowerCase()
  if (ext === '.db' || ext === '.sqlite' || ext === '.sqlite3') return importSqliteBackup(file)

  try {
    const raw = fs.readFileSync(file, 'utf8')
    return { ok: true, data: JSON.parse(raw), path: file }
  } catch (e) {
    return { ok: false, error: '文件解析失败：' + e.message }
  }
})

ipcMain.handle('app:info', () => ({
  version: app.getVersion(),
  dbPath: dbFile(),
  autoLaunch: currentAutoLaunch(),
  electron: process.versions.electron,
  node: process.versions.node
}))

ipcMain.handle('app:sync', (_e, payload) => {
  if (payload && typeof payload.openToday === 'number') trayOpenToday = payload.openToday
  syncTray()
  return { ok: true }
})

ipcMain.handle('app:setAutoLaunch', (_e, on) => {
  applyAutoLaunch(!!on)
  syncTray()
  return currentAutoLaunch()
})

ipcMain.handle('app:setZoom', (_e, scale) => {
  const v = Math.min(1.6, Math.max(0.8, Number(scale) || 1))
  if (win && !win.isDestroyed()) win.webContents.setZoomFactor(v)
  return v
})

ipcMain.handle('app:notifyTest', () => {
  fireReminder({ id: '__test__' + Date.now(), title: '提醒测试：来，喝口水活动一下', remind: '测试', repeat: 'none' }, '这是一条测试提醒')
  return true
})

/* ----- 选择自定义铃声 ----- */
ipcMain.handle('app:pickSound', async () => {
  const res = await dialog.showOpenDialog(alarmWin || win, {
    title: '选择提醒音乐',
    properties: ['openFile'],
    filters: [{ name: '音频', extensions: ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac'] }]
  })
  if (res.canceled || !res.filePaths[0]) return { ok: false, canceled: true }
  const file = res.filePaths[0]
  return { ok: true, path: file, name: path.basename(file) }
})

/* ----- 闹钟窗口 IPC ----- */
ipcMain.handle('reminder:init', () => ({ items: alarmItems, cfg: remindCfg() }))

ipcMain.on('reminder:size', (_e, height) => {
  if (!alarmWin || alarmWin.isDestroyed()) return
  const h = Math.max(200, Math.min(560, Math.round(Number(height) || 248)))
  const b = alarmWin.getBounds()
  if (Math.abs(b.height - h) <= 2) return
  const { workArea } = screen.getPrimaryDisplay()
  alarmWin.setBounds({
    x: Math.round(workArea.x + (workArea.width - b.width) / 2),
    y: Math.round(workArea.y + (workArea.height - h) / 2),
    width: b.width,
    height: h
  })
})

ipcMain.on('reminder:action', (_e, payload) => {
  const { type, id } = payload || {}
  if (type === 'ack' || type === 'complete') {
    // 「知道了」只关闭闹钟，不改任务状态
    removeAlarmItem(id)
    return
  }
  if (type === 'snooze') {
    const cfg = remindCfg()
    const item = alarmItems.find((x) => x.id === id)
    // 只排一个内存里的「稍后」定时器，绝不回写 tasks.remind
    if (item) snoozes.push({ id, task: item, at: Date.now() + cfg.snooze * MINUTE })
    removeAlarmItem(id)
    return
  }
  if (type === 'dismiss') {
    removeAlarmItem(id)
    return
  }
  if (type === 'close') closeAlarmWin()
})

ipcMain.on('win:minimize', () => win && win.minimize())
ipcMain.on('win:maximize', () => {
  if (!win) return
  win.isMaximized() ? win.unmaximize() : win.maximize()
})
ipcMain.on('win:close', () => win && win.close())
ipcMain.on('app:quit', () => {
  quitting = true
  app.quit()
})

/* ---------------- 生命周期 ---------------- */
const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  app.on('second-instance', () => showWindow())

  app.whenReady().then(() => {
    migrateUserData()
    store = new Store(dbFile())
    migrateLegacy()
    let loaded = { settings: {} }
    try {
      loaded = store.load()
    } catch (e) {
      console.log('[db] 读取失败 ' + e.message)
    }
    Object.assign(settingsCache, loaded.settings || {})
    settingsCache.autoLaunch = currentAutoLaunch()

    loadFired()
    createSplash()
    createWindow()
    // 兜底：万一只渲染没触发 ready-to-show，也不能让启动动画卡住
    setTimeout(() => {
      if (!splashWin) return
      closeSplash(() => {
        if (!HIDDEN_START && win && !win.isDestroyed() && !win.isVisible()) {
          win.show()
          win.focus()
        }
      })
    }, 9000)
    setTimeout(syncTray, 400)
    setInterval(checkReminders, 10000)
    setTimeout(checkReminders, 1500)
    if (process.env.SHOT_ALARM) {
      setTimeout(() => {
        fireReminder({ id: '__shot__', title: '喝够 2L 水', remind: '10:00', repeat: 'daily' }, '每天')
      }, 1200)
    }

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
}

app.on('before-quit', () => {
  killSplash()
  quitting = true
})

app.on('will-quit', () => {
  if (store) store.close()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

if (isDev) {
  process.on('uncaughtException', (e) => console.log('[main-error]', e))
}
