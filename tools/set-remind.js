const { app } = require('electron')
app.whenReady().then(() => {
  const { DatabaseSync } = require('node:sqlite')
  const db = new DatabaseSync(process.env.DB_FILE)
  if (process.env.RM_TIME) db.prepare("UPDATE tasks SET remind = ? WHERE title = '喝够 2L 水'").run(process.env.RM_TIME)
  const today = new Date()
  const y = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  const del = db.prepare('DELETE FROM checkins WHERE taskId = (SELECT id FROM tasks WHERE title = ?) AND date = ?').run('喝够 2L 水', y)
  db.prepare("DELETE FROM meta WHERE key = 'fired'").run()
  db.prepare("UPDATE tasks SET done = 0, doneAt = NULL WHERE title = '喝够 2L 水'").run()
  console.log('reset ok, removed checkins:', del.changes, 'remind:', JSON.stringify(db.prepare("SELECT remind FROM tasks WHERE title='喝够 2L 水'").get()))
  app.quit()
})
