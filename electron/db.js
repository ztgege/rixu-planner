/**
 * SQLite 数据层（使用 Electron 内置的 node:sqlite，无需原生编译）
 *
 * 表结构：
 *   plans      计划
 *   tasks      任务（含循环规则 repeat 与提醒时间 remind）
 *   checkins   打卡记录（循环任务每天完成一次写一行，天然可做连续天数统计）
 *   reviews    复盘记录（日复盘 / 周复盘）
 *   settings   键值设置
 *   meta       内部状态（提醒去重等）
 */
const { DatabaseSync } = require('node:sqlite')
const fs = require('fs')
const path = require('path')

const SCHEMA = `
CREATE TABLE IF NOT EXISTS plans (
  id         TEXT PRIMARY KEY,
  title      TEXT NOT NULL DEFAULT '',
  note       TEXT NOT NULL DEFAULT '',
  color      TEXT NOT NULL DEFAULT 'blue',
  startDate  TEXT,
  endDate    TEXT,
  archived   INTEGER NOT NULL DEFAULT 0,
  milestones TEXT NOT NULL DEFAULT '[]',
  createdAt  TEXT,
  seq        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tasks (
  id        TEXT PRIMARY KEY,
  title     TEXT NOT NULL DEFAULT '',
  note      TEXT NOT NULL DEFAULT '',
  planId    TEXT,
  priority  TEXT NOT NULL DEFAULT 'none',
  due       TEXT,
  repeat    TEXT NOT NULL DEFAULT 'none',
  paused    INTEGER NOT NULL DEFAULT 0,
  remind    TEXT,
  done      INTEGER NOT NULL DEFAULT 0,
  doneAt    TEXT,
  subtasks  TEXT NOT NULL DEFAULT '[]',
  createdAt TEXT,
  seq       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS checkins (
  taskId    TEXT NOT NULL,
  date      TEXT NOT NULL,
  doneAt    TEXT,
  PRIMARY KEY (taskId, date)
);

CREATE TABLE IF NOT EXISTS reviews (
  id        TEXT PRIMARY KEY,
  date      TEXT NOT NULL,
  type      TEXT NOT NULL DEFAULT 'day',
  mood      INTEGER NOT NULL DEFAULT 3,
  wins      TEXT NOT NULL DEFAULT '',
  blocks    TEXT NOT NULL DEFAULT '',
  next      TEXT NOT NULL DEFAULT '',
  createdAt TEXT,
  updatedAt TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS meta (
  key   TEXT PRIMARY KEY,
  value TEXT
);

CREATE INDEX IF NOT EXISTS idx_tasks_due ON tasks(due);
CREATE INDEX IF NOT EXISTS idx_checkins_date ON checkins(date);
CREATE INDEX IF NOT EXISTS idx_reviews_date ON reviews(date, type);
`

const j = (v, fallback) => {
  try {
    const out = JSON.parse(v)
    return out == null ? fallback : out
  } catch (e) {
    return fallback
  }
}

class Store {
  constructor(dbPath) {
    this.dbPath = dbPath
    fs.mkdirSync(path.dirname(dbPath), { recursive: true })
    this.db = new DatabaseSync(dbPath)
    this.db.exec("PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL;")
    this.db.exec(SCHEMA)
  }

  /** 读取全部数据，形状与前端 state 一致 */
  load() {
    const plans = this.db
      .prepare('SELECT * FROM plans ORDER BY seq ASC, createdAt ASC')
      .all()
      .map((r) => ({
        id: r.id,
        title: r.title,
        note: r.note,
        color: r.color,
        start: r.startDate,
        end: r.endDate,
        archived: !!r.archived,
        createdAt: r.createdAt,
        milestones: j(r.milestones, [])
      }))

    const tasks = this.db
      .prepare('SELECT * FROM tasks ORDER BY seq ASC, createdAt ASC')
      .all()
      .map((r) => ({
        id: r.id,
        title: r.title,
        note: r.note,
        planId: r.planId || null,
        priority: r.priority,
        due: r.due || null,
        repeat: r.repeat || 'none',
        paused: !!r.paused,
        remind: r.remind || null,
        done: !!r.done,
        doneAt: r.doneAt || null,
        createdAt: r.createdAt,
        subtasks: j(r.subtasks, []),
        log: []
      }))

    const byId = new Map(tasks.map((t) => [t.id, t]))
    for (const row of this.db.prepare('SELECT taskId, date FROM checkins ORDER BY date ASC').all()) {
      const task = byId.get(row.taskId)
      if (task) task.log.push(row.date)
    }

    const reviews = this.db
      .prepare('SELECT * FROM reviews ORDER BY date DESC')
      .all()
      .map((r) => ({
        id: r.id,
        date: r.date,
        type: r.type,
        mood: r.mood,
        wins: r.wins,
        blocks: r.blocks,
        next: r.next,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt
      }))

    const settings = {}
    for (const row of this.db.prepare('SELECT key, value FROM settings').all()) {
      settings[row.key] = j(row.value, null)
    }

    return { plans, tasks, reviews, settings }
  }

  /** 全量同步（单事务，数据量小，保证一致性） */
  save(payload) {
    const plans = Array.isArray(payload?.plans) ? payload.plans : []
    const tasks = Array.isArray(payload?.tasks) ? payload.tasks : []
    const reviews = Array.isArray(payload?.reviews) ? payload.reviews : []
    const settings = payload?.settings && typeof payload.settings === 'object' ? payload.settings : {}

    const db = this.db
    db.exec('BEGIN')
    try {
      db.exec('DELETE FROM plans')
      db.exec('DELETE FROM tasks')
      db.exec('DELETE FROM checkins')
      db.exec('DELETE FROM reviews')
      db.exec('DELETE FROM settings')

      const insPlan = db.prepare(
        `INSERT INTO plans (id,title,note,color,startDate,endDate,archived,milestones,createdAt,seq)
         VALUES (?,?,?,?,?,?,?,?,?,?)`
      )
      plans.forEach((p, i) =>
        insPlan.run(
          String(p.id),
          p.title || '',
          p.note || '',
          p.color || 'blue',
          p.start || null,
          p.end || null,
          p.archived ? 1 : 0,
          JSON.stringify(p.milestones || []),
          p.createdAt || new Date().toISOString(),
          i
        )
      )

      const insTask = db.prepare(
        `INSERT INTO tasks (id,title,note,planId,priority,due,repeat,paused,remind,done,doneAt,subtasks,createdAt,seq)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
      )
      const insCheck = db.prepare('INSERT OR IGNORE INTO checkins (taskId,date,doneAt) VALUES (?,?,?)')
      const now = new Date().toISOString()
      tasks.forEach((t, i) => {
        insTask.run(
          String(t.id),
          t.title || '',
          t.note || '',
          t.planId || null,
          t.priority || 'none',
          t.due || null,
          t.repeat || 'none',
          t.paused ? 1 : 0,
          t.remind || null,
          t.done ? 1 : 0,
          t.doneAt || null,
          JSON.stringify(t.subtasks || []),
          t.createdAt || now,
          i
        )
        for (const d of Array.isArray(t.log) ? t.log : []) {
          if (typeof d === 'string' && d.length === 10) insCheck.run(String(t.id), d, t.doneAt || now)
        }
      })

      const insReview = db.prepare(
        `INSERT INTO reviews (id,date,type,mood,wins,blocks,next,createdAt,updatedAt)
         VALUES (?,?,?,?,?,?,?,?,?)`
      )
      reviews.forEach((r) =>
        insReview.run(
          String(r.id),
          r.date,
          r.type || 'day',
          Number(r.mood) || 3,
          r.wins || '',
          r.blocks || '',
          r.next || '',
          r.createdAt || now,
          r.updatedAt || now
        )
      )

      const insSetting = db.prepare('INSERT INTO settings (key,value) VALUES (?,?)')
      for (const [k, v] of Object.entries(settings)) insSetting.run(String(k), JSON.stringify(v))

      db.exec('COMMIT')
      return { ok: true }
    } catch (e) {
      try {
        db.exec('ROLLBACK')
      } catch (_) {}
      return { ok: false, error: String(e && e.message) }
    }
  }

  /** 供主进程做提醒轮询：返回原始任务行 */
  taskRows() {
    return this.db
      .prepare("SELECT id,title,due,repeat,paused,remind,done FROM tasks WHERE remind IS NOT NULL AND LENGTH(TRIM(remind)) > 0")
      .all()
  }

  doneDates(taskId) {
    return this.db.prepare('SELECT date FROM checkins WHERE taskId = ?').all(taskId).map((r) => r.date)
  }

  isEmpty() {
    const c = this.counts()
    return !c.tasks && !c.plans && !c.reviews
  }

  counts() {
    const one = (sql) => {
      try {
        return this.db.prepare(sql).get().n
      } catch (e) {
        return 0
      }
    }
    return {
      tasks: one('SELECT COUNT(*) n FROM tasks'),
      plans: one('SELECT COUNT(*) n FROM plans'),
      checkins: one('SELECT COUNT(*) n FROM checkins'),
      reviews: one('SELECT COUNT(*) n FROM reviews')
    }
  }

  /** 主窗口不在时，直接把任务标记完成（幂等） */
  setTaskDone(id, date) {
    const now = new Date().toISOString()
    this.db.prepare('UPDATE tasks SET done = 1, doneAt = ? WHERE id = ?').run(now, id)
    this.db.prepare('INSERT OR IGNORE INTO checkins (taskId,date,doneAt) VALUES (?,?,?)').run(id, date, now)
  }

  getMeta(key) {
    const row = this.db.prepare('SELECT value FROM meta WHERE key = ?').get(key)
    return row ? row.value : null
  }

  setMeta(key, value) {
    this.db.prepare('INSERT OR REPLACE INTO meta (key,value) VALUES (?,?)').run(key, value == null ? null : String(value))
  }

  /** 导出一份干净的 SQLite 快照（VACUUM INTO，单文件、无 WAL 残留） */
  exportSqlite(target) {
    this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)')
    try {
      this.db.prepare('VACUUM INTO ?').run(target)
    } catch (e) {
      const quoted = String(target).replace(/'/g, "''")
      this.db.exec(`VACUUM INTO '${quoted}'`)
    }
    const { size } = require('fs').statSync(target)
    return size
  }

  close() {
    try {
      this.db.close()
    } catch (e) {}
  }
}

module.exports = { Store }
