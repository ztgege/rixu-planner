const { app } = require('electron')
app.whenReady().then(() => {
  const { DatabaseSync } = require('node:sqlite')
  const db = new DatabaseSync(process.env.DB_FILE)
  db.prepare('INSERT OR REPLACE INTO settings (key,value) VALUES (?,?)').run('theme', JSON.stringify(process.env.THEME))
  console.log('theme ->', process.env.THEME)
  app.quit()
})
