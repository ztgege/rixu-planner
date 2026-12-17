import React, { useMemo, useState } from 'react'
import TaskRow from '../components/TaskRow'
import { Empty, Icon, Segmented } from '../components/ui'
import { PageHeader, SectionTitle } from '../components/Chrome'
import { isRepeat, sortTasks, useApp } from '../lib/store'
import { diffDays, today } from '../lib/date'

export default function AllTasksView({ onOpenTask, onNewTask }) {
  const { state, actions } = useApp()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('open')

  const planOf = (task) => state.plans.find((p) => p.id === task.planId)
  const t = today()

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return state.tasks.filter((x) => {
      const rep = isRepeat(x)
      if (filter === 'open' && x.done && !rep) return false
      if (filter === 'done' && (!x.done || rep)) return false
      if (!kw) return true
      const plan = state.plans.find((p) => p.id === x.planId)
      return (
        x.title.toLowerCase().includes(kw) ||
        (x.note || '').toLowerCase().includes(kw) ||
        (plan ? plan.title.toLowerCase().includes(kw) : false)
      )
    })
  }, [state.tasks, state.plans, q, filter])

  const groups = useMemo(() => {
    const g = { repeat: [], overdue: [], today: [], tomorrow: [], week: [], later: [], none: [], done: [] }
    filtered.forEach((x) => {
      if (isRepeat(x)) return g.repeat.push(x)
      if (x.done) return g.done.push(x)
      if (!x.due) return g.none.push(x)
      const d = diffDays(t, x.due)
      if (d < 0) g.overdue.push(x)
      else if (d === 0) g.today.push(x)
      else if (d === 1) g.tomorrow.push(x)
      else if (d <= 7) g.week.push(x)
      else g.later.push(x)
    })
    Object.keys(g).forEach((k) => (g[k] = sortTasks(g[k])))
    return g
  }, [filtered, t])

  const sections = [
    { key: 'repeat', title: '循环任务', icon: 'repeat', color: 'var(--purple)', items: groups.repeat },
    { key: 'overdue', title: '已逾期', color: 'var(--red)', items: groups.overdue },
    { key: 'today', title: '今天', items: groups.today },
    { key: 'tomorrow', title: '明天', items: groups.tomorrow },
    { key: 'week', title: '未来 7 天', items: groups.week },
    { key: 'later', title: '以后', items: groups.later },
    { key: 'none', title: '未安排日期', items: groups.none },
    { key: 'done', title: '已完成', items: groups.done }
  ].filter((s) => s.items.length > 0)

  const totalOpen = state.tasks.filter((x) => !x.done).length
  const totalDone = state.tasks.filter((x) => x.done && !isRepeat(x)).length
  const totalRepeat = state.tasks.filter(isRepeat).length

  return (
    <>
      <PageHeader
        title="全部任务"
        subtitle={`${totalOpen} 项待办 · ${totalRepeat} 项循环 · ${totalDone} 项已完成`}
      >
        <button className="btn btn-primary" onClick={() => onNewTask({})}>
          <Icon name="plus" size={14} strokeWidth={2.4} />
          新建任务
        </button>
      </PageHeader>

      <div className="content-scroll flex-1 px-8 pb-10">
        <div className="view-enter">
          {/* 搜索与筛选 */}
          <div className="mb-5 flex items-center gap-3">
            <div
              className="flex h-8 flex-1 items-center gap-2 rounded-[10px] px-2.5"
              style={{ background: 'var(--fill)', boxShadow: 'inset 0 0 0 0.5px var(--glass-stroke-soft)' }}
            >
              <Icon name="search" size={14} style={{ color: 'var(--text3)' }} />
              <input
                className="flex-1 bg-transparent text-[13px] placeholder:text-[var(--text3)]"
                placeholder="搜索任务、备注或计划"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              {q && (
                <button onClick={() => setQ('')} style={{ color: 'var(--text3)' }}>
                  <Icon name="x" size={12} />
                </button>
              )}
            </div>
            <div style={{ width: 200 }}>
              <Segmented
                value={filter}
                onChange={setFilter}
                options={[
                  { value: 'open', label: '未完成' },
                  { value: 'all', label: '全部' },
                  { value: 'done', label: '已完成' }
                ]}
              />
            </div>
          </div>

          {sections.length === 0 && (
            <div className="ios-card">
              <Empty
                icon="inbox"
                title={q ? '没有匹配的任务' : '还没有任务'}
                desc={q ? '换个关键词试试，或者清空搜索条件。' : '把脑子里的待办倒进来，再逐条安排。'}
                action={
                  !q && (
                    <button className="btn btn-tinted" onClick={() => onNewTask({})}>
                      新建第一个任务
                    </button>
                  )
                }
              />
            </div>
          )}

          {sections.map((s) => (
            <div key={s.key} className="mb-5">
              <SectionTitle
                color={s.color}
                right={
                  <span className="num text-[11.5px]" style={{ color: 'var(--text3)' }}>
                    {s.items.length}
                  </span>
                }
              >
                <span className="flex items-center gap-1.5">
                  {s.icon && <Icon name={s.icon} size={12} />}
                  {s.title}
                </span>
              </SectionTitle>
              <div className="ios-card ios-list">
                {s.items.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    plan={planOf(task)}
                    showPlan
                    dense={s.key === 'done'}
                    showHabit={isRepeat(task)}
                    onToggle={actions.toggleTask}
                    onOpen={onOpenTask}
                    onDelete={actions.deleteTask}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
