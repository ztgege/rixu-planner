const { app } = require('electron')
app.whenReady().then(() => {
  const { DatabaseSync } = require('node:sqlite')
  const db = new DatabaseSync(process.env.DB_FILE)
  const defaults = { remindMode: 'alarm', remindVolume: 80, remindSound: 'alarm', fontScale: 1, remindLead: 0, remindSnooze: 5, theme: 'auto' }
  for (const [k, v] of Object.entries(defaults)) {
    db.prepare('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)').run(k, JSON.stringify(v))
  }
  console.log('settings reset', JSON.stringify(defaults))
  app.quit()
})
