const { app } = require('electron')
app.whenReady().then(() => {
  const { DatabaseSync } = require('node:sqlite')
  const db = new DatabaseSync(process.env.DB_FILE)
  console.log(db.prepare('SELECT key,value FROM settings ORDER BY key').all().map(r => r.key + '=' + r.value).join('  '))
  app.quit()
})
