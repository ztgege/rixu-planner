const { app } = require('electron')
const { DatabaseSync } = require('node:sqlite')

const pad = (n) => String(n).padStart(2, '0')
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const parseYMD = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d) }

function toMinutes(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''))
  if (!m) return null
  return Number(m[1]) * 60 + Number(m[2])
}

function occursOn(row, date) {
  const rep = row.repeat || 'none'
  if (rep === 'none') { if (!row.due) return true; return row.due === date }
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

app.whenReady().then(() => {
  const db = new DatabaseSync(process.env.DB_FILE)
  const now = new Date()
  const day = ymd(now)
  const mins = now.getHours() * 60 + now.getMinutes()
  console.log('now', day, mins)
  const rows = db.prepare('SELECT id,title,due,repeat,paused,remind,done,createdAt FROM tasks WHERE remind IS NOT NULL AND LENGTH(TRIM(remind)) > 0').all()
  const fired = db.prepare("SELECT value FROM meta WHERE key='fired'").get()
  const firedKeys = fired ? new Set(JSON.parse(fired.value).keys || []) : new Set()
  console.log('firedKeys', [...firedKeys])
  for (const row of rows) {
    const t = toMinutes(row.remind)
    const at = t
    const checks = {
      paused: !!row.paused,
      remindNaN: t == null,
      future: mins < at,
      stale: mins - at > 180,
      alreadyFired: firedKeys.has(`${row.id}:${day}`),
      occurs: occursOn(row, day),
      doneFlag: row.done ? 1 : 0,
      checkinToday: db.prepare('SELECT COUNT(*) n FROM checkins WHERE taskId=? AND date=?').get(row.id, day).n
    }
    const blocked = checks.paused || checks.remindNaN || checks.future || checks.stale || checks.alreadyFired || !checks.occurs || (row.repeat === 'none' && row.done) || (row.repeat !== 'none' && checks.checkinToday)
    console.log(row.title, row.remind, JSON.stringify(checks), blocked ? 'BLOCKED' : 'WOULD-FIRE')
  }
  app.quit()
})
