export const pad = (n) => String(n).padStart(2, '0')

export function ymd(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function today() {
  return ymd(new Date())
}

export function parseYMD(s) {
  if (!s) return null
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(s, n) {
  const d = parseYMD(s) || new Date()
  d.setDate(d.getDate() + n)
  return ymd(d)
}

/** b - a 的整天数 */
export function diffDays(a, b) {
  const da = parseYMD(a)
  const db = parseYMD(b)
  if (!da || !db) return 0
  return Math.round((db - da) / 86400000)
}

export const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export function weekdayOf(s) {
  const d = parseYMD(s)
  return d ? WEEK[d.getDay()] : ''
}

/** 友好日期：今天 / 明天 / 昨天 / 周三 / 11月20日 */
export function friendlyDate(s) {
  if (!s) return ''
  const diff = diffDays(today(), s)
  if (diff === 0) return '今天'
  if (diff === 1) return '明天'
  if (diff === 2) return '后天'
  if (diff === -1) return '昨天'
  const d = parseYMD(s)
  if (diff > 2 && diff < 7) return weekdayOf(s)
  const sameYear = d.getFullYear() === new Date().getFullYear()
  return sameYear ? `${d.getMonth() + 1}月${d.getDate()}日` : `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`
}

export function shortDate(s) {
  if (!s) return ''
  const d = parseYMD(s)
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

export function isOverdue(task) {
  return !!task.due && !task.done && diffDays(today(), task.due) < 0
}

export function isToday(task) {
  return task.due === today()
}

export function isThisWeek(task) {
  if (!task.due) return false
  const diff = diffDays(today(), task.due)
  return diff >= 0 && diff <= 6
}

/** 当前月份网格（含前后补位），返回 42 个 YYYY-MM-DD */
export function monthGrid(year, month) {
  const first = new Date(year, month, 1)
  const startOffset = (first.getDay() + 6) % 7 // 周一开始
  const cells = []
  for (let i = 0; i < 42; i++) {
    const d = new Date(year, month, 1 - startOffset + i)
    cells.push({ key: ymd(d), day: d.getDate(), inMonth: d.getMonth() === month })
  }
  return cells
}

export function greeting() {
  const h = new Date().getHours()
  if (h < 5) return '夜深了'
  if (h < 11) return '早上好'
  if (h < 13) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

export function fullToday() {
  const d = new Date()
  return `${d.getMonth() + 1}月${d.getDate()}日 ${WEEK[d.getDay()]}`
}
