import React, { useState } from 'react'
import TaskRow from '../components/TaskRow'
import { Empty, Icon, Ring, useToast } from '../components/ui'
import { PageHeader, SectionTitle } from '../components/Chrome'
import { colorOf, isRepeat, planStats, sortTasks, uid, useApp } from '../lib/store'
import { diffDays, friendlyDate, today } from '../lib/date'

export default function PlanDetailView({ planId, onBack, onOpenTask, onNewTask, onEditPlan }) {
  const { state, actions } = useApp()
  const toast = useToast()
  const [msInput, setMsInput] = useState('')
  const plan = state.plans.find((p) => p.id === planId)

  if (!plan) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Empty icon="flag" title="计划不存在" desc="它可能已经被删除了。" action={<button className="btn btn-tinted" onClick={onBack}>返回计划列表</button>} />
      </div>
    )
  }

  const hex = colorOf(plan.color)
  const tasks = sortTasks(state.tasks.filter((t) => t.planId === plan.id))
  const habits = tasks.filter(isRepeat)
  const oneOff = tasks.filter((t) => !isRepeat(t))
  const open = oneOff.filter((t) => !t.done)
  const done = oneOff.filter((t) => t.done)
  const st = planStats(plan, state.tasks)
  const daysLeft = diffDays(today(), plan.end)
  const ms = plan.milestones || []

  const addMs = () => {
    const v = msInput.trim()
    if (!v) return
    actions.addMilestone(plan.id, v)
    setMsInput('')
  }

  return (
    <>
      <PageHeader
        back
        onBack={onBack}
        title={plan.title}
        subtitle={
          <span className="flex items-center gap-2">
            <span className="h-[6px] w-[6px] rounded-full" style={{ background: hex }} />
            {friendlyDate(plan.start)} — {friendlyDate(plan.end)}
            {daysLeft >= 0 ? ` · 还剩 ${daysLeft} 天` : ` · 已超期 ${-daysLeft} 天`}
          </span>
        }
      >
        <button className="btn btn-ghost" onClick={() => onEditPlan(plan)}>
          <Icon name="pencil" size={13} />
          编辑
        </button>
        <button className="btn btn-primary" onClick={() => onNewTask({ planId: plan.id })}>
          <Icon name="plus" size={14} strokeWidth={2.4} />
          添加任务
        </button>
      </PageHeader>

      <div className="content-scroll flex-1 px-8 pb-10">
        <div className="view-enter">
          {/* 进度概览 */}
          <div className="ios-card mb-5 p-4">
            <div className="flex items-start gap-5">
              <Ring pct={st.pct} size={72} width={7} color={hex}>
                <div className="text-center">
                  <div className="num text-[16px] font-bold leading-none">{st.pct}%</div>
                </div>
              </Ring>
              <div className="min-w-0 flex-1">
                {plan.note && (
                  <div className="mb-2.5 text-[12.5px] leading-relaxed" style={{ color: 'var(--text2)' }}>
                    {plan.note}
                  </div>
                )}
                <div className={habits.length ? 'grid grid-cols-4 gap-2' : 'grid grid-cols-3 gap-2'}>
                  {[
                    { label: '任务完成', v: `${st.done}/${st.total}` },
                    { label: '里程碑', v: ms.length ? `${st.msDone}/${st.msTotal}` : '—' },
                    { label: '逾期', v: st.overdue, danger: st.overdue > 0 },
                    ...(habits.length ? [{ label: '今日打卡', v: `${st.habitDoneToday}/${st.habitTotal}` }] : [])
                  ].map((m) => (
                    <div key={m.label}>
                      <div className="text-[10.5px] font-medium" style={{ color: 'var(--text3)' }}>
                        {m.label}
                      </div>
                      <div className="num mt-0.5 text-[14px] font-semibold" style={{ color: m.danger ? 'var(--red)' : 'var(--text)' }}>
                        {m.v}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="track mt-4">
              <div className="fill" style={{ width: st.pct + '%', background: hex }} />
            </div>
          </div>

          {/* 里程碑 */}
          <div className="mb-5">
            <SectionTitle right={<span className="num text-[11.5px]" style={{ color: 'var(--text3)' }}>{ms.length} 个节点</span>}>
              里程碑
            </SectionTitle>
            <div className="ios-card ios-list">
              {ms.map((m) => (
                <div key={m.id} className="row group !py-2.5">
                  <button
                    onClick={() => actions.toggleMilestone(plan.id, m.id)}
                    className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.6px]"
                    style={{
                      borderColor: m.done ? 'transparent' : 'rgba(120,120,128,.55)',
                      background: m.done ? hex : 'transparent'
                    }}
                  >
                    {m.done && <Icon name="check" size={10} strokeWidth={3.4} style={{ color: '#fff' }} />}
                  </button>
                  <div
                    className="flex-1 text-[13px]"
                    style={{ color: m.done ? 'var(--text3)' : 'var(--text)', textDecoration: m.done ? 'line-through' : 'none' }}
                  >
                    {m.title}
                  </div>
                  <button
                    className="opacity-0 transition-opacity group-hover:opacity-100"
                    style={{ color: 'var(--text3)' }}
                    onClick={() => actions.deleteMilestone(plan.id, m.id)}
                  >
                    <Icon name="x" size={13} />
                  </button>
                </div>
              ))}
              <div className="row !py-2.5">
                <span className="flex h-[18px] w-[18px] items-center justify-center" style={{ color: 'var(--text3)' }}>
                  <Icon name="plus" size={14} />
                </span>
                <input
                  className="flex-1 bg-transparent text-[13px] placeholder:text-[var(--text3)]"
                  placeholder="添加里程碑，回车确认"
                  value={msInput}
                  onChange={(e) => setMsInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && addMs()}
                />
              </div>
            </div>
          </div>

          {/* 循环任务 */}
          {habits.length > 0 && (
            <div className="mb-5">
              <SectionTitle
                right={
                  <span className="num text-[11.5px]" style={{ color: 'var(--text3)' }}>
                    今日 {st.habitDoneToday}/{st.habitTotal}
                  </span>
                }
              >
                <span className="flex items-center gap-1.5">
                  <Icon name="repeat" size={12} style={{ color: 'var(--purple)' }} />
                  循环任务
                </span>
              </SectionTitle>
              <div className="ios-card ios-list">
                {habits.map((task) => (
                  <TaskRow
                    key={task.id}
                    task={task}
                    showHabit
                    onToggle={actions.toggleTask}
                    onOpen={onOpenTask}
                    onDelete={(t) => actions.deleteTask(t.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* 任务 */}
          <div className="mb-5">
            <SectionTitle right={<span className="num text-[11.5px]" style={{ color: 'var(--text3)' }}>{open.length} 项待完成</span>}>
              关联任务
            </SectionTitle>
            <div className="ios-card ios-list">
              {open.length === 0 && done.length === 0 && (
                <Empty icon="check" title="还没有任务" desc="为这个计划添加第一个可执行的动作。" />
              )}
              {open.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  onToggle={actions.toggleTask}
                  onOpen={onOpenTask}
                  onDelete={(t) => {
                    actions.deleteTask(t.id)
                    toast({ text: '任务已删除', action: { label: '撤销', onClick: () => actions.restoreTask(t) } })
                  }}
                />
              ))}
              {done.length > 0 && (
                <div className="px-4 py-2">
                  <div className="text-[11.5px] font-semibold" style={{ color: 'var(--text2)' }}>
                    已完成 {done.length} 项
                  </div>
                </div>
              )}
              {done.map((task) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  dense
                  onToggle={actions.toggleTask}
                  onOpen={onOpenTask}
                  onDelete={(t) => actions.deleteTask(t.id)}
                />
              ))}
              <button className="row row-hover w-full text-left" onClick={() => onNewTask({ planId: plan.id })}>
                <span className="flex h-[21px] w-[21px] items-center justify-center" style={{ color: 'var(--blue)' }}>
                  <Icon name="plus" size={16} strokeWidth={2.2} />
                </span>
                <span className="text-[13px] font-medium" style={{ color: 'var(--blue)' }}>
                  添加任务
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
