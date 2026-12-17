const { app } = require('electron')
app.whenReady().then(() => {
  const { DatabaseSync } = require('node:sqlite')
  const db = new DatabaseSync(process.env.DB_FILE)
  console.log('meta fired =', db.prepare("SELECT value FROM meta WHERE key='fired'").get())
  app.quit()
})
