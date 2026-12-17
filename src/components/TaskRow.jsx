import React from 'react'
import { Check, Icon } from './ui'
import { colorOf, habitCells, isRepeat, PRIORITY, REPEAT_LABEL, streakOf } from '../lib/store'
import { diffDays, friendlyDate, today } from '../lib/date'

export default function TaskRow({
  task,
  plan,
  onToggle,
  onOpen,
  onDelete,
  showPlan = false,
  dense = false,
  showHabit = false
}) {
  const rep = isRepeat(task)
  const overdue = !rep && !task.done && task.due && diffDays(today(), task.due) < 0
  const isTodayDue = task.due === today()
  const subDone = (task.subtasks || []).filter((s) => s.done).length
  const subTotal = (task.subtasks || []).length
  const pri = PRIORITY[task.priority || 'none']
  const streak = rep ? streakOf(task) : 0
  const hasMeta = rep || task.due || task.remind || (showPlan && plan) || subTotal > 0 || (task.note && !showPlan)

  return (
    <div
      className="row row-hover group cursor-default"
      style={{ paddingTop: dense ? 8 : 10, paddingBottom: dense ? 8 : 10 }}
      onDoubleClick={() => onOpen?.(task)}
    >
      <Check on={task.done} onClick={() => onToggle?.(task.id)} color={task.done && plan ? colorOf(plan.color) : undefined} />

      <div className="min-w-0 flex-1" onClick={() => onOpen?.(task)}>
        <div
          className="truncate text-[13.5px] font-medium leading-5"
          style={{
            color: task.done ? 'var(--text3)' : 'var(--text)',
            textDecoration: task.done ? 'line-through' : 'none',
            textDecorationColor: 'var(--text3)'
          }}
        >
          {task.title || '未命名任务'}
        </div>

        {hasMeta && (
          <div className="mt-1 flex items-center gap-2 text-[11.5px] leading-none">
            {showPlan && plan && (
              <span className="flex min-w-0 items-center gap-1.5" style={{ color: 'var(--text2)' }}>
                <span className="h-[6px] w-[6px] shrink-0 rounded-full" style={{ background: colorOf(plan.color) }} />
                <span className="max-w-[140px] truncate">{plan.title}</span>
              </span>
            )}

            {rep && (
              <span
                className="flex shrink-0 items-center gap-1"
                style={{ color: task.done ? 'var(--text3)' : 'var(--purple)' }}
                title={'循环：' + REPEAT_LABEL[task.repeat]}
              >
                <Icon name="repeat" size={11} strokeWidth={2.1} />
                {REPEAT_LABEL[task.repeat]}
                {streak > 1 && (
                  <span className="flex items-center gap-0.5 font-medium" style={{ color: 'var(--orange)' }}>
                    <Icon name="flame" size={10} strokeWidth={2} />
                    {streak}
                  </span>
                )}
              </span>
            )}

            {!rep && task.due && (
              <span
                className="flex shrink-0 items-center gap-1"
                style={{
                  color: task.done ? 'var(--text3)' : overdue ? 'var(--red)' : isTodayDue ? 'var(--blue)' : 'var(--text2)',
                  fontWeight: overdue ? 600 : 500
                }}
              >
                <Icon name="calendar" size={11} strokeWidth={2} />
                {friendlyDate(task.due)}
              </span>
            )}

            {task.remind && (
              <span className="num flex shrink-0 items-center gap-1" style={{ color: 'var(--text3)' }}>
                <Icon name="bell" size={11} strokeWidth={2} />
                {task.remind}
              </span>
            )}

            {subTotal > 0 && (
              <span className="num flex shrink-0 items-center gap-1" style={{ color: 'var(--text3)' }}>
                <Icon name="check" size={11} strokeWidth={2.4} />
                {subDone}/{subTotal}
              </span>
            )}

            {task.note && !showPlan && (
              <span className="truncate" style={{ color: 'var(--text3)' }}>
                {task.note}
              </span>
            )}
          </div>
        )}
      </div>

      {showHabit && rep && (
        <div className="flex shrink-0 items-center gap-[3.5px]" title="最近 7 天打卡">
          {habitCells(task, 7).map((c) => (
            <span
              key={c.date}
              className="h-[6px] w-[6px] rounded-full"
              style={{
                background: c.done ? 'var(--green)' : c.due ? 'var(--fill2)' : 'transparent',
                boxShadow: c.done ? '0 0 0 2px rgba(52,199,89,.14)' : 'none',
                opacity: c.due || c.done ? 1 : 0
              }}
            />
          ))}
        </div>
      )}

      {task.priority !== 'none' && !task.done && (
        <span className="flex shrink-0 items-center" title={'优先级：' + pri.label} style={{ color: pri.color }}>
          <PriorityBars level={task.priority} />
        </span>
      )}

      <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        <button className="icon-btn !h-7 !w-7" onClick={() => onOpen?.(task)} title="编辑">
          <Icon name="pencil" size={14} />
        </button>
        <button className="icon-btn !h-7 !w-7 hover:!text-[var(--red)]" onClick={() => onDelete?.(task)} title="删除">
          <Icon name="trash" size={14} />
        </button>
      </div>
    </div>
  )
}

/** 优先级图标：三格信号柱，1/2/3 格按优先级点亮 */
function PriorityBars({ level }) {
  const lit = level === 'high' ? 3 : level === 'medium' ? 2 : 1
  const bars = [
    { x: 0.6, y: 7.2, h: 3.6 },
    { x: 4.2, y: 4.8, h: 6.0 },
    { x: 7.8, y: 2.4, h: 8.4 }
  ]
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      {bars.map((b, i) => (
        <rect
          key={i}
          x={b.x}
          y={b.y}
          width="2.5"
          height={b.h}
          rx="1.25"
          fill="currentColor"
          opacity={i < lit ? 1 : 0.24}
        />
      ))}
    </svg>
  )
}
