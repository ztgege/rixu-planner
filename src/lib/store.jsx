import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { addDays, diffDays, parseYMD, today, ymd } from './date'

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3)

export const PLAN_COLORS = [
  { id: 'blue', hex: '#007AFF' },
  { id: 'indigo', hex: '#5856D6' },
  { id: 'purple', hex: '#AF52DE' },
  { id: 'pink', hex: '#FF2D55' },
  { id: 'red', hex: '#FF3B30' },
  { id: 'orange', hex: '#FF9500' },
  { id: 'yellow', hex: '#FFCC00' },
  { id: 'green', hex: '#34C759' },
  { id: 'teal', hex: '#30B0C7' },
  { id: 'gray', hex: '#8E8E93' }
]

export const colorOf = (id) => (PLAN_COLORS.find((c) => c.id === id) || PLAN_COLORS[0]).hex

export const PRIORITY = {
  high: { label: '高', color: '#FF3B30' },
  medium: { label: '中', color: '#FF9500' },
  low: { label: '低', color: '#007AFF' },
  none: { label: '无', color: '#8E8E93' }
}

export const MOODS = [
  { value: 1, emoji: '😖', label: '很糟', color: '#FF453A' },
  { value: 2, emoji: '😕', label: '低落', color: '#FF9F0A' },
  { value: 3, emoji: '😐', label: '一般', color: '#8E8E93' },
  { value: 4, emoji: '🙂', label: '不错', color: '#30B0C7' },
  { value: 5, emoji: '😄', label: '很好', color: '#34C759' }
]

const DEFAULT_SETTINGS = {
  theme: 'auto',
  fontScale: 1,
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

/* --------------------------- 循环规则 --------------------------- */
export const REPEATS = [
  { value: 'none', label: '不重复' },
  { value: 'daily', label: '每天' },
  { value: 'weekdays', label: '工作日' },
  { value: 'weekly', label: '每周' },
  { value: 'monthly', label: '每月' }
]

export const REPEAT_LABEL = {
  daily: '每天',
  weekdays: '每个工作日',
  weekly: '每周',
  monthly: '每月'
}

export const isRepeat = (t) => !!t && !!t.repeat && t.repeat !== 'none'

/** 该任务是否应在某一天出现 */
export function occursOn(task, date) {
  if (!task) return false
  if (!isRepeat(task)) return task.due === date
  if (task.paused) return false
  const start = task.due || (task.createdAt || '').slice(0, 10) || date
  if (diffDays(start, date) < 0) return false
  const d = parseYMD(date)
  if (!d) return false
  switch (task.repeat) {
    case 'daily':
      return true
    case 'weekdays':
      return d.getDay() >= 1 && d.getDay() <= 5
    case 'weekly':
      return d.getDay() === parseYMD(start).getDay()
    case 'monthly': {
      const sd = parseYMD(start).getDate()
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
      return d.getDate() === Math.min(sd, last)
    }
    default:
      return true
  }
}

/** 某一天是否已完成（循环任务读打卡记录） */
export function doneOn(task, date) {
  if (isRepeat(task)) {
    if ((task.log || []).includes(date)) return true
    return !!(task.done && task.doneAt && ymd(new Date(task.doneAt)) === date)
  }
  return !!(task.done && task.doneAt && ymd(new Date(task.doneAt)) === date)
}

/** 最近 n 天的打卡格子（用于习惯小圆点） */
export function habitCells(task, n = 7) {
  const cells = []
  for (let i = n - 1; i >= 0; i--) {
    const d = addDays(today(), -i)
    cells.push({ date: d, due: occursOn(task, d), done: doneOn(task, d) })
  }
  return cells
}

/** 连续打卡天数（按天循环才有意义） */
export function streakOf(task) {
  if (!isRepeat(task)) return 0
  const log = new Set(task.log || [])
  let d = today()
  if (!log.has(d)) d = addDays(d, -1)
  let n = 0
  while (log.has(d) && n < 2000) {
    n++
    d = addDays(d, -1)
  }
  return n
}

/** 跨天重置：循环任务的完成状态只属于当天 */
function settleTask(t) {
  if (!isRepeat(t) || !t.done) return t
  const day = t.doneAt ? ymd(new Date(t.doneAt)) : null
  if (day === today()) return t
  return { ...t, done: false, doneAt: null }
}

/* --------------------------- 示例数据 --------------------------- */
function seed() {
  const t = today()
  const plans = [
    {
      id: 'p1',
      title: '产品 2.0 上线冲刺',
      note: '完成新版本设计、开发与灰度发布',
      color: 'indigo',
      start: addDays(t, -12),
      end: addDays(t, 20),
      archived: false,
      createdAt: new Date().toISOString(),
      milestones: [
        { id: uid(), title: '需求评审与原型定稿', done: true },
        { id: uid(), title: '核心功能开发完成', done: false },
        { id: uid(), title: '灰度放量至 30%', done: false }
      ]
    },
    {
      id: 'p2',
      title: '每周运动 3 次',
      note: '跑步 + 力量训练，保持体能',
      color: 'green',
      start: addDays(t, -30),
      end: addDays(t, 60),
      archived: false,
      createdAt: new Date().toISOString(),
      milestones: [{ id: uid(), title: '连续 4 周达成', done: false }]
    },
    {
      id: 'p3',
      title: '读完《深度工作》',
      note: '每天 30 分钟，做读书笔记',
      color: 'purple',
      start: addDays(t, -8),
      end: addDays(t, 30),
      archived: false,
      createdAt: new Date().toISOString(),
      milestones: []
    },
    {
      id: 'p4',
      title: '日常习惯',
      note: '每天重复的小事，靠积累产生复利',
      color: 'teal',
      start: addDays(t, -20),
      end: addDays(t, 120),
      archived: false,
      createdAt: new Date().toISOString(),
      milestones: []
    }
  ]

  const T = (title, opts = {}) => ({
    id: uid(),
    title,
    note: opts.note || '',
    planId: opts.planId || null,
    priority: opts.priority || 'none',
    due: opts.due ?? null,
    repeat: opts.repeat || 'none',
    paused: false,
    remind: opts.remind || null,
    done: !!opts.done,
    doneAt: opts.doneAt || null,
    createdAt: new Date().toISOString(),
    subtasks: opts.subtasks || [],
    log: opts.log || []
  })

  const back = (n) => {
    const arr = []
    for (let i = 1; i <= n; i++) arr.push(addDays(t, -i))
    return arr
  }

  const tasks = [
    T('整理本周需求变更清单', { planId: 'p1', priority: 'high', due: t, remind: '09:30' }),
    T('和设计确认首页交互细节', { planId: 'p1', due: t, priority: 'medium' }),
    T('跑步 5 公里', { planId: 'p2', due: t, priority: 'low' }),
    T('回复合作方邮件', { due: t, priority: 'medium' }),
    T('提交季度报销单', { due: addDays(t, -2), priority: 'high' }),
    T('预约体检', { due: addDays(t, -1) }),
    T('写发布公告初稿', { planId: 'p1', priority: 'medium', due: addDays(t, 1) }),
    T('力量训练：上肢', { planId: 'p2', due: addDays(t, 2) }),
    T('整理作品集案例素材', { planId: 'p4', due: addDays(t, 3) }),
    T('准备周会数据看板', { planId: 'p1', priority: 'high', due: addDays(t, 4) }),
    T('构思作品集首页版式', { planId: 'p4', priority: 'low' }),

    /* 循环任务 */
    T('喝够 2L 水', { planId: 'p4', repeat: 'daily', due: addDays(t, -20), remind: '10:00', log: back(6) }),
    T('每天 30 分钟阅读', { planId: 'p3', repeat: 'daily', due: addDays(t, -20), remind: '21:00', log: back(3) }),
    T('站立拉伸 5 分钟', { planId: 'p4', repeat: 'weekdays', due: addDays(t, -14), remind: '15:30', log: back(2) }),
    T('周末长距离跑', { planId: 'p2', repeat: 'weekly', due: addDays(t, -14), remind: '08:30' }),
    T('月度账单复盘', { repeat: 'monthly', due: addDays(t, -30), remind: '20:00' }),

    T('完成竞品分析报告', { planId: 'p1', done: true, doneAt: new Date(Date.now() - 86400000).toISOString() }),
    T('跑步 6 公里', { planId: 'p2', done: true, doneAt: new Date(Date.now() - 86400000 * 2).toISOString() }),
    T('确认服务器扩容方案', { planId: 'p1', done: true, doneAt: new Date(Date.now() - 86400000 * 4).toISOString() }),
    T('梳理作品集信息架构', { planId: 'p4', done: true, doneAt: new Date(Date.now() - 86400000 * 5).toISOString() })
  ]

  const reviews = [
    {
      id: uid(),
      date: addDays(t, -1),
      type: 'day',
      mood: 4,
      wins: '把需求变更清单理完了，和设计把首页交互定了下来。',
      blocks: '下午被临时会议打断，专注时间被切碎。',
      next: '上午先写发布公告初稿，不开消息通知。'
    }
  ]

  return { version: 2, plans, tasks, reviews, settings: { ...DEFAULT_SETTINGS } }
}

/* --------------------------- 数据规范化 --------------------------- */
function normalize(raw) {
  if (!raw || typeof raw !== 'object') return null
  const plans = Array.isArray(raw.plans) ? raw.plans : []
  const tasks = Array.isArray(raw.tasks) ? raw.tasks : []
  const reviews = Array.isArray(raw.reviews) ? raw.reviews : []
  return {
    version: 2,
    plans: plans.map((p) => ({
      id: p.id || uid(),
      title: p.title || '未命名计划',
      note: p.note || '',
      color: p.color || 'blue',
      start: p.start || today(),
      end: p.end || addDays(today(), 30),
      archived: !!p.archived,
      createdAt: p.createdAt || new Date().toISOString(),
      milestones: Array.isArray(p.milestones) ? p.milestones : []
    })),
    tasks: tasks.map((t) =>
      settleTask({
        id: t.id || uid(),
        title: t.title || '未命名任务',
        note: t.note || '',
        planId: t.planId || null,
        priority: t.priority || 'none',
        due: t.due || null,
        repeat: t.repeat || 'none',
        paused: !!t.paused,
        remind: t.remind || null,
        done: !!t.done,
        doneAt: t.doneAt || null,
        createdAt: t.createdAt || new Date().toISOString(),
        subtasks: Array.isArray(t.subtasks) ? t.subtasks : [],
        log: Array.isArray(t.log) ? t.log.filter((d) => typeof d === 'string' && d.length === 10) : []
      })
    ),
    reviews: reviews.map((r) => ({
      id: r.id || uid(),
      date: r.date || today(),
      type: r.type === 'week' ? 'week' : 'day',
      mood: Number(r.mood) || 3,
      wins: r.wins || '',
      blocks: r.blocks || '',
      next: r.next || '',
      createdAt: r.createdAt || new Date().toISOString(),
      updatedAt: r.updatedAt || r.createdAt || new Date().toISOString()
    })),
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings || {}) }
  }
}

/* --------------------------- Reducer --------------------------- */
function reducer(state, action) {
  switch (action.type) {
    case 'REPLACE':
      return normalize(action.payload) || state

    case 'SETTLE':
      return { ...state, tasks: state.tasks.map(settleTask) }

    case 'ADD_TASK':
      return { ...state, tasks: [action.payload, ...state.tasks] }

    case 'UPDATE_TASK':
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.payload.id ? { ...t, ...action.payload.patch } : t))
      }

    case 'TOGGLE_TASK': {
      const day = today()
      return {
        ...state,
        tasks: state.tasks.map((t) => {
          if (t.id !== action.payload) return t
          if (isRepeat(t)) {
            const log = new Set(t.log || [])
            if (log.has(day)) {
              log.delete(day)
              return { ...t, done: false, doneAt: null, log: [...log].sort() }
            }
            log.add(day)
            return { ...t, done: true, doneAt: new Date().toISOString(), log: [...log].sort() }
          }
          return { ...t, done: !t.done, doneAt: !t.done ? new Date().toISOString() : null }
        })
      }
    }

    case 'DELETE_TASK':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.payload.id) }

    case 'RESTORE_TASK':
      return { ...state, tasks: [action.payload, ...state.tasks] }

    case 'ADD_PLAN':
      return { ...state, plans: [...state.plans, action.payload] }

    case 'UPDATE_PLAN':
      return {
        ...state,
        plans: state.plans.map((p) => (p.id === action.payload.id ? { ...p, ...action.payload.patch } : p))
      }

    case 'DELETE_PLAN':
      return {
        ...state,
        plans: state.plans.filter((p) => p.id !== action.payload),
        tasks: state.tasks.map((t) => (t.planId === action.payload ? { ...t, planId: null } : t))
      }

    case 'TOGGLE_MILESTONE':
      return {
        ...state,
        plans: state.plans.map((p) =>
          p.id === action.payload.planId
            ? {
                ...p,
                milestones: p.milestones.map((m) => (m.id === action.payload.id ? { ...m, done: !m.done } : m))
              }
            : p
        )
      }

    case 'ADD_MILESTONE':
      return {
        ...state,
        plans: state.plans.map((p) =>
          p.id === action.payload.planId ? { ...p, milestones: [...p.milestones, action.payload.milestone] } : p
        )
      }

    case 'DELETE_MILESTONE':
      return {
        ...state,
        plans: state.plans.map((p) =>
          p.id === action.payload.planId ? { ...p, milestones: p.milestones.filter((m) => m.id !== action.payload.id) } : p
        )
      }

    case 'UPSERT_REVIEW': {
      const now = new Date().toISOString()
      const incoming = action.payload
      const existing = state.reviews.find((r) => r.date === incoming.date && r.type === incoming.type)
      if (existing) {
        return {
          ...state,
          reviews: state.reviews.map((r) => (r.id === existing.id ? { ...r, ...incoming, updatedAt: now } : r))
        }
      }
      return {
        ...state,
        reviews: [{ ...incoming, id: incoming.id || uid(), createdAt: now, updatedAt: now }, ...state.reviews]
      }
    }

    case 'DELETE_REVIEW':
      return { ...state, reviews: state.reviews.filter((r) => r.id !== action.payload) }

    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.payload } }

    default:
      return state
  }
}

/* --------------------------- 持久化 --------------------------- */
const bridge = typeof window !== 'undefined' ? window.desktop : null
const LS_KEY = 'planner-data-v2'

async function loadRemote() {
  try {
    if (bridge && bridge.loadData) return await bridge.loadData()
    const raw = localStorage.getItem(LS_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (e) {
    return null
  }
}

function saveRemote(state) {
  try {
    const payload = {
      version: 2,
      plans: state.plans,
      tasks: state.tasks,
      reviews: state.reviews,
      settings: state.settings
    }
    if (bridge && bridge.saveData) bridge.saveData(payload)
    else localStorage.setItem(LS_KEY, JSON.stringify(payload))
  } catch (e) {
    /* ignore */
  }
}

/* --------------------------- Context --------------------------- */
const AppCtx = createContext(null)

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, () => ({
    plans: [],
    tasks: [],
    reviews: [],
    settings: DEFAULT_SETTINGS
  }))
  const [ready, setReady] = useState(false)
  const timer = useRef(null)
  const firstSave = useRef(true)

  useEffect(() => {
    let alive = true
    loadRemote().then((data) => {
      if (!alive) return
      const norm = normalize(data)
      dispatch({ type: 'REPLACE', payload: norm || seed() })
      setReady(true)
    })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    if (firstSave.current) {
      firstSave.current = false
      saveRemote(state)
      return
    }
    clearTimeout(timer.current)
    timer.current = setTimeout(() => saveRemote(state), 220)
    return () => clearTimeout(timer.current)
  }, [state, ready])

  // 关闭前兜底保存
  useEffect(() => {
    const handler = () => saveRemote(state)
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [state])

  // 跨天：循环任务重置为「今天未完成」
  useEffect(() => {
    if (!ready) return
    let day = today()
    const iv = setInterval(() => {
      const now = today()
      if (now !== day) {
        day = now
        dispatch({ type: 'SETTLE' })
      }
    }, 20000)
    return () => clearInterval(iv)
  }, [ready])

  // 托盘气泡计数
  useEffect(() => {
    if (!ready || !bridge?.sync) return
    const openToday = state.tasks.filter((x) => occursOn(x, today()) && !x.done).length
    bridge.sync({ openToday })
  }, [state.tasks, ready])

  const actions = useMemo(
    () => ({
      addTask: (partial) =>
        dispatch({
          type: 'ADD_TASK',
          payload: {
            id: uid(),
            title: '',
            note: '',
            planId: null,
            priority: 'none',
            due: null,
            repeat: 'none',
            paused: false,
            remind: null,
            done: false,
            doneAt: null,
            createdAt: new Date().toISOString(),
            subtasks: [],
            log: [],
            ...partial
          }
        }),
      updateTask: (id, patch) => dispatch({ type: 'UPDATE_TASK', payload: { id, patch } }),
      toggleTask: (id) => dispatch({ type: 'TOGGLE_TASK', payload: id }),
      deleteTask: (id) => dispatch({ type: 'DELETE_TASK', payload: { id } }),
      restoreTask: (task) => dispatch({ type: 'RESTORE_TASK', payload: task }),
      addPlan: (partial) =>
        dispatch({
          type: 'ADD_PLAN',
          payload: {
            id: uid(),
            title: '新计划',
            note: '',
            color: 'blue',
            start: today(),
            end: addDays(today(), 30),
            archived: false,
            createdAt: new Date().toISOString(),
            milestones: [],
            ...partial
          }
        }),
      updatePlan: (id, patch) => dispatch({ type: 'UPDATE_PLAN', payload: { id, patch } }),
      deletePlan: (id) => dispatch({ type: 'DELETE_PLAN', payload: id }),
      toggleMilestone: (planId, id) => dispatch({ type: 'TOGGLE_MILESTONE', payload: { planId, id } }),
      addMilestone: (planId, title) =>
        dispatch({ type: 'ADD_MILESTONE', payload: { planId, milestone: { id: uid(), title, done: false } } }),
      deleteMilestone: (planId, id) => dispatch({ type: 'DELETE_MILESTONE', payload: { planId, id } }),
      upsertReview: (review) => dispatch({ type: 'UPSERT_REVIEW', payload: review }),
      deleteReview: (id) => dispatch({ type: 'DELETE_REVIEW', payload: id }),
      setSettings: (patch) => dispatch({ type: 'SET_SETTINGS', payload: patch }),
      replaceAll: (data) => dispatch({ type: 'REPLACE', payload: data }),
      reset: () =>
        dispatch({ type: 'REPLACE', payload: { plans: [], tasks: [], reviews: [], settings: DEFAULT_SETTINGS } }),
      seedDemo: () => dispatch({ type: 'REPLACE', payload: seed() })
    }),
    []
  )

  const value = useMemo(() => ({ state, actions, ready }), [state, actions, ready])
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

export function useApp() {
  const ctx = useContext(AppCtx)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}

/* --------------------------- 派生数据 --------------------------- */
const PRI_WEIGHT = { high: 0, medium: 1, low: 2, none: 3 }

export function sortTasks(list) {
  return [...list].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1
    const w = (PRI_WEIGHT[a.priority] ?? 3) - (PRI_WEIGHT[b.priority] ?? 3)
    if (w !== 0) return w
    if (a.due && b.due && a.due !== b.due) return a.due < b.due ? -1 : 1
    if (a.due && !b.due) return -1
    if (!a.due && b.due) return 1
    return (a.createdAt || '') < (b.createdAt || '') ? 1 : -1
  })
}

/** 计划进度：一次性任务决定完成度，循环任务单独统计今日打卡 */
export function planStats(plan, tasks) {
  const all = tasks.filter((t) => t.planId === plan.id)
  const list = all.filter((t) => !isRepeat(t))
  const habits = all.filter(isRepeat)
  const done = list.filter((t) => t.done).length
  const ms = plan.milestones || []
  const msDone = ms.filter((m) => m.done).length
  const habitDoneToday = habits.filter((t) => t.done).length
  return {
    total: list.length,
    done,
    pct: list.length
      ? Math.round((done / list.length) * 100)
      : habits.length
        ? Math.round((habitDoneToday / habits.length) * 100)
        : ms.length
          ? Math.round((msDone / ms.length) * 100)
          : 0,
    msTotal: ms.length,
    msDone,
    habitTotal: habits.length,
    habitDoneToday,
    overdue: list.filter((t) => !t.done && t.due && diffDays(today(), t.due) < 0).length
  }
}

export function computeStats(state) {
  const { tasks } = state
  const t = today()
  const todays = tasks.filter((x) => occursOn(x, t))
  const doneToday = todays.filter((x) => x.done).length
  const oneOff = tasks.filter((x) => !isRepeat(x))
  const doneAll = oneOff.filter((x) => x.done).length
  const overdue = tasks.filter((x) => !isRepeat(x) && !x.done && x.due && diffDays(t, x.due) < 0).length

  const days = []
  for (let i = 6; i >= 0; i--) {
    const d = addDays(t, -i)
    days.push({ date: d, count: tasks.filter((x) => doneOn(x, d)).length })
  }
  const weekDone = days.reduce((s, d) => s + d.count, 0)

  // 连续达成天数（当天只要有完成即算）
  let streak = 0
  for (let i = 0; i < 400; i++) {
    const d = addDays(t, -i)
    const has = tasks.some((x) => doneOn(x, d))
    if (has) streak++
    else if (i > 0) break
    else continue
  }

  const habits = tasks.filter(isRepeat).map((x) => {
    const cells = []
    for (let i = 6; i >= 0; i--) {
      const d = addDays(t, -i)
      cells.push({ date: d, due: occursOn(x, d), done: doneOn(x, d) })
    }
    const expected = cells.filter((c) => c.due).length
    const doneCount = cells.filter((c) => c.done && c.due).length
    return {
      id: x.id,
      title: x.title,
      planId: x.planId,
      repeat: x.repeat,
      remind: x.remind,
      cells,
      expected,
      done: doneCount,
      rate: expected ? Math.round((doneCount / expected) * 100) : 0,
      streak: streakOf(x),
      doneToday: doneOn(x, t),
      dueToday: occursOn(x, t)
    }
  })

  return {
    todayTotal: todays.length,
    doneToday,
    todayPct: todays.length ? Math.round((doneToday / todays.length) * 100) : 0,
    weekDone,
    doneAll,
    total: oneOff.length,
    overdue,
    streak,
    rate: oneOff.length ? Math.round((doneAll / oneOff.length) * 100) : 0,
    days,
    habits
  }
}

/** 某一时段的汇总，供复盘使用 */
export function summaryFor(state, range) {
  const t = today()
  const from = range === 'week' ? addDays(t, -6) : t
  const inRange = (d) => d >= from && d <= t
  const tasks = state.tasks
  const completed = []
  tasks.forEach((x) => {
    if (isRepeat(x)) {
      ;(x.log || []).forEach((d) => {
        if (inRange(d)) completed.push({ title: x.title, date: d, repeat: true })
      })
    } else if (x.done && x.doneAt) {
      const d = ymd(new Date(x.doneAt))
      if (inRange(d)) completed.push({ title: x.title, date: d, repeat: false })
    }
  })
  const dates = []
  for (let d = from; d <= t; d = addDays(d, 1)) dates.push(d)
  const dueCount = tasks.filter((x) => !isRepeat(x) && x.due && inRange(x.due)).length
  const habitDays = tasks.filter(isRepeat).reduce((s, x) => s + dates.filter((d) => occursOn(x, d)).length, 0)
  return {
    from,
    to: t,
    completed,
    doneCount: completed.length,
    oneOffDone: completed.filter((c) => !c.repeat).length,
    checkins: completed.filter((c) => c.repeat).length,
    dueCount,
    habitDays
  }
}

/** 连续复盘天数 */
export function reviewStreak(reviews, type = 'day') {
  const set = new Set(reviews.filter((r) => r.type === type).map((r) => r.date))
  let d = today()
  if (!set.has(d)) d = addDays(d, -1)
  let n = 0
  while (set.has(d) && n < 2000) {
    n++
    d = addDays(d, -1)
  }
  return n
}
