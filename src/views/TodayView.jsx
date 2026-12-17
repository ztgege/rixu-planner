import React, { useMemo } from 'react'
import TaskRow from '../components/TaskRow'
import { Empty, Icon, Ring, useToast } from '../components/ui'
import { PageHeader, SectionTitle } from '../components/Chrome'
import { computeStats, isRepeat, occursOn, sortTasks, useApp } from '../lib/store'
import { addDays, diffDays, fullToday, greeting, shortDate, today, weekdayOf } from '../lib/date'

function AddRow({ onClick, label = '添加任务' }) {
  return (
    <button className="row row-hover w-full text-left" onClick={onClick}>
      <span className="flex h-[21px] w-[21px] items-center justify-center rounded-full" style={{ color: 'var(--blue)' }}>
        <Icon name="plus" size={16} strokeWidth={2.2} />
      </span>
      <span className="text-[13px] font-medium" style={{ color: 'var(--blue)' }}>
        {label}
      </span>
    </button>
  )
}

export default function TodayView({ onOpenTask, onNewTask }) {
  const { state, actions } = useApp()
  const toast = useToast()
  const t = today()

  const stats = useMemo(() => computeStats(state), [state])
  const planOf = (task) => state.plans.find((p) => p.id === task.planId)

  const dueToday = state.tasks.filter((x) => occursOn(x, t))

  // 循环任务：今天该做的排前面
  const habits = sortTasks(dueToday.filter((x) => isRepeat(x)))
  const habitDone = habits.filter((x) => x.done).length

  const oneOff = dueToday.filter((x) => !isRepeat(x))
  const openToday = sortTasks(oneOff.filter((x) => !x.done))
  const doneToday = sortTasks(oneOff.filter((x) => x.done))

  const overdue = sortTasks(state.tasks.filter((x) => !isRepeat(x) && !x.done && x.due && diffDays(t, x.due) < 0))
  const upcoming = sortTasks(
    state.tasks.filter((x) => !x.done && x.due && diffDays(t, x.due) > 0 && diffDays(t, x.due) <= 7)
  ).slice(0, 4)

  const handleToggle = (id) => {
    const task = state.tasks.find((x) => x.id === id)
    actions.toggleTask(id)
    if (task && isRepeat(task) && !task.done) toast({ text: '已打卡 · ' + task.title })
  }

  return (
    <>
      <PageHeader
        title={greeting() + '，今天也要稳稳推进'}
        subtitle={fullToday() + (stats.overdue ? ` · ${stats.overdue} 项已逾期` : '')}
      >
        <button className="btn btn-primary" onClick={() => onNewTask({ due: t })}>
          <Icon name="plus" size={14} strokeWidth={2.4} />
          新建任务
        </button>
      </PageHeader>

      <div className="content-scroll flex-1 px-8 pb-10">
        <div className="view-enter">
          {/* 概览 */}
          <div className="ios-card mb-6 flex items-center gap-5 p-4">
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(120% 140% at 100% 0%, rgba(0,122,255,.14), rgba(0,122,255,0) 58%), radial-gradient(90% 120% at 0% 100%, rgba(52,199,89,.12), rgba(52,199,89,0) 60%)'
              }}
            />
            <div className="relative flex-1">
              <div className="text-[12.5px] font-medium" style={{ color: 'var(--text2)' }}>
                今日进度
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="num text-[26px] font-bold leading-none tracking-[-0.02em]">{stats.doneToday}</span>
                <span className="num text-[14px] font-medium" style={{ color: 'var(--text3)' }}>
                  / {stats.todayTotal}
                </span>
                <span className="ml-1 text-[12px]" style={{ color: 'var(--text2)' }}>
                  项已完成
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11.5px]">
                <span className="flex items-center gap-1.5" style={{ color: 'var(--text2)' }}>
                  <span className="h-[6px] w-[6px] rounded-full" style={{ background: 'var(--green)' }} />
                  本周完成 <b className="num font-semibold">{stats.weekDone}</b>
                </span>
                <span className="flex items-center gap-1.5" style={{ color: 'var(--text2)' }}>
                  <Icon name="flame" size={12} style={{ color: 'var(--orange)' }} />
                  连续 <b className="num font-semibold">{stats.streak}</b> 天
                </span>
                <span className="flex items-center gap-1.5" style={{ color: 'var(--text2)' }}>
                  <Icon name="target" size={12} style={{ color: 'var(--blue)' }} />
                  完成率 <b className="num font-semibold">{stats.rate}%</b>
                </span>
              </div>
            </div>
            <Ring pct={stats.todayPct} size={70} width={6} color="var(--green)">
              <div className="text-center">
                <div className="num text-[16px] font-bold leading-none">{stats.todayPct}%</div>
                <div className="mt-0.5 text-[9.5px]" style={{ color: 'var(--text3)' }}>
                  今日
                </div>
              </div>
            </Ring>
          </div>

          {/* 今日循环 */}
          {habits.length > 0 && (
            <div className="mb-6">
              <SectionTitle
                right={
                  <span className="num text-[11.5px]" style={{ color: habitDone === habits.length ? 'var(--green)' : 'var(--text3)' }}>
                    {habitDone}/{habits.length} 已打卡
                  </span>
                }
              >
                <span className="flex items-center gap-1.5">
                  <Icon name="repeat" size={12} style={{ color: 'var(--purple)' }} />
                  今日循环
                </span>
              </SectionTitle>
              <div className="ios-card ios-list">
                {habits.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    plan={planOf(task)}
                    showPlan
                    showHabit
                    onToggle={handleToggle}
                    onOpen={onOpenTask}
                    onDelete={actions.deleteTask}
                  />
                ))}
              </div>
            </div>
          )}

          {/* 逾期 */}
          {overdue.length > 0 && (
            <div className="mb-6">
              <SectionTitle color="var(--red)">
                已逾期 · {overdue.length}
                <span className="ml-2 font-normal" style={{ color: 'var(--text3)' }}>
                  尽快处理或调整日期
                </span>
              </SectionTitle>
              <div className="ios-card ios-list">
                {overdue.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    plan={planOf(task)}
                    showPlan
                    onToggle={actions.toggleTask}
                    onOpen={onOpenTask}
                    onDelete={actions.deleteTask}
                  />
                ))}
              </div>
            </div>
          )}

          {/* 今天 */}
          <div className="mb-6">
            <SectionTitle
              right={
                <span className="num text-[11.5px]" style={{ color: 'var(--text3)' }}>
                  {openToday.length} 项待办
                </span>
              }
            >
              今天 · {shortDate(t)} {weekdayOf(t)}
            </SectionTitle>
            <div className="ios-card ios-list">
              {openToday.length === 0 && doneToday.length === 0 && (
                <Empty icon="sun" title="今天还没有安排" desc="从一个小任务开始，把节奏带起来。" />
              )}
              {openToday.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  plan={planOf(task)}
                  showPlan
                  onToggle={actions.toggleTask}
                  onOpen={onOpenTask}
                  onDelete={actions.deleteTask}
                />
              ))}
              {doneToday.length > 0 && (
                <div className="px-4 py-2">
                  <div className="flex items-center gap-2 text-[11.5px] font-semibold" style={{ color: 'var(--green)' }}>
                    <Icon name="check" size={12} strokeWidth={2.8} />
                    今日已完成 {doneToday.length} 项
                  </div>
                </div>
              )}
              {doneToday.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  plan={planOf(task)}
                  showPlan
                  dense
                  onToggle={actions.toggleTask}
                  onOpen={onOpenTask}
                  onDelete={actions.deleteTask}
                />
              ))}
              <AddRow onClick={() => onNewTask({ due: t })} />
            </div>
          </div>

          {/* 接下来 */}
          {upcoming.length > 0 && (
            <div className="mb-6">
              <SectionTitle
                right={
                  <button
                    className="text-[11.5px] font-medium"
                    style={{ color: 'var(--blue)' }}
                    onClick={() => onNewTask({ due: addDays(t, 1) })}
                  >
                    安排明天
                  </button>
                }
              >
                接下来 7 天
              </SectionTitle>
              <div className="ios-card ios-list">
                {upcoming.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    plan={planOf(task)}
                    showPlan
                    dense
                    onToggle={actions.toggleTask}
                    onOpen={onOpenTask}
                    onDelete={actions.deleteTask}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
