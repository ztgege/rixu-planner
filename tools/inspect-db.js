const { app } = require('electron')
const path = require('path')
const fs = require('fs')

app.whenReady().then(() => {
  try {
    const { DatabaseSync } = require('node:sqlite')
    const file = process.env.DB_FILE || path.join(app.getPath('userData'), 'planner.db')
    console.log('DB=' + file, 'exists=' + fs.existsSync(file))
    const db = new DatabaseSync(file)
    const rows = db.prepare('SELECT title,repeat,remind,due,done FROM tasks ORDER BY title').all()
    for (const r of rows) console.log([r.repeat, r.remind || '-', r.due || '-', r.done ? 'done' : 'open', r.title].join(' | '))
    console.log('checkins', db.prepare('SELECT COUNT(*) n FROM checkins').get().n)
    console.log('reviews', db.prepare('SELECT COUNT(*) n FROM reviews').get().n, 'plans', db.prepare('SELECT COUNT(*) n FROM plans').get().n)
  } catch (e) {
    console.log('ERR ' + e.message)
  }
  app.quit()
})
