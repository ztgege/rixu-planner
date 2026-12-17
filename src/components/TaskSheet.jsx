import React, { useEffect, useRef, useState } from 'react'
import { DatePicker, Icon, Modal, Segmented, useToast } from './ui'
import { colorOf, isRepeat, REPEATS, REPEAT_LABEL, useApp, uid } from '../lib/store'
import { friendlyDate, today } from '../lib/date'

function FieldRow({ icon, label, children, alignTop = false }) {
  return (
    <div className={'flex gap-3 px-4 ' + (alignTop ? 'py-2.5' : 'items-center py-2.5')}>
      <div className="flex w-[62px] shrink-0 items-center gap-1.5 text-[12.5px] font-medium" style={{ color: 'var(--text2)' }}>
        {icon && <Icon name={icon} size={13.5} />}
        {label}
      </div>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}

const QUICK_TIMES = ['09:00', '12:30', '18:00', '21:00']

export default function TaskSheet({ open, task, defaults = {}, onClose }) {
  const { state, actions } = useApp()
  const toast = useToast()
  const isEdit = !!task
  const [draft, setDraft] = useState({
    title: '',
    note: '',
    planId: null,
    priority: 'none',
    due: null,
    repeat: 'none',
    remind: null,
    subtasks: []
  })
  const [showCal, setShowCal] = useState(false)
  const [subInput, setSubInput] = useState('')
  const titleRef = useRef(null)

  useEffect(() => {
    if (!open) return
    setDraft(
      task
        ? {
            title: task.title,
            note: task.note || '',
            planId: task.planId,
            priority: task.priority || 'none',
            due: task.due,
            repeat: task.repeat || 'none',
            remind: task.remind || null,
            subtasks: task.subtasks || []
          }
        : {
            title: '',
            note: '',
            planId: defaults.planId ?? null,
            priority: defaults.priority || 'none',
            due: defaults.due ?? null,
            repeat: defaults.repeat || 'none',
            remind: defaults.remind || null,
            subtasks: []
          }
    )
    setShowCal(false)
    setSubInput('')
    setTimeout(() => titleRef.current?.focus(), 60)
  }, [open, task, defaults.planId, defaults.due, defaults.repeat, defaults.remind])

  const patch = (p) => setDraft((d) => ({ ...d, ...p }))
  const repeating = isRepeat(draft)

  const save = () => {
    const title = draft.title.trim()
    if (!title) {
      toast('请先填写任务标题')
      titleRef.current?.focus()
      return
    }
    const payload = { ...draft, title }
    // 循环任务需要一个起始日期，否则不知道从哪天开始
    if (isRepeat(payload) && !payload.due) payload.due = today()
    if (isEdit) {
      actions.updateTask(task.id, payload)
      toast('已保存')
    } else {
      actions.addTask(payload)
      toast(isRepeat(payload) ? `已添加${REPEAT_LABEL[payload.repeat]}重复的任务` : '已添加任务')
    }
    onClose()
  }

  const addSub = () => {
    const t = subInput.trim()
    if (!t) return
    patch({ subtasks: [...draft.subtasks, { id: uid(), title: t, done: false }] })
    setSubInput('')
  }

  const plans = state.plans.filter((p) => !p.archived)

  return (
    <Modal open={open} onClose={onClose} width={560}>
      <div className="flex items-center justify-between px-4 pt-3.5 pb-1">
        <button className="btn btn-ghost !h-7 !px-2.5 !text-[12.5px]" onClick={onClose}>
          取消
        </button>
        <div className="text-[13px] font-semibold" style={{ color: 'var(--text)' }}>
          {isEdit ? '编辑任务' : '新建任务'}
        </div>
        <button className="btn btn-primary !h-7 !px-3 !text-[12.5px]" onClick={save}>
          {isEdit ? '保存' : '添加'}
        </button>
      </div>

      <div className="px-4 pt-2">
        <input
          ref={titleRef}
          className="w-full bg-transparent text-[17px] font-semibold leading-6 placeholder:font-normal"
          style={{ color: 'var(--text)' }}
          placeholder="要做什么？"
          value={draft.title}
          onChange={(e) => patch({ title: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) save()
          }}
        />
        <textarea
          className="mt-1 w-full resize-none bg-transparent text-[13px] leading-relaxed placeholder:text-[var(--text3)]"
          style={{ color: 'var(--text2)' }}
          rows={draft.note ? 3 : 1}
          placeholder="添加备注…"
          value={draft.note}
          onChange={(e) => patch({ note: e.target.value })}
        />
      </div>

      <div className="ios-list" style={{ borderTop: '1px solid var(--sep)' }}>
        <FieldRow icon="folder" label="计划">
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => patch({ planId: null })}
              className="chip !h-[24px] !px-2.5 !text-[12px]"
              style={!draft.planId ? { background: '#8E8E93', color: '#fff', fontWeight: 600 } : {}}
            >
              无计划
            </button>
            {plans.map((p) => {
              const on = draft.planId === p.id
              return (
                <button
                  key={p.id}
                  onClick={() => patch({ planId: p.id })}
                  className="chip !h-[24px] !px-2.5 !text-[12px]"
                  style={on ? { background: colorOf(p.color), color: '#fff', fontWeight: 600 } : {}}
                >
                  <span className="h-[5px] w-[5px] rounded-full" style={{ background: on ? '#fff' : colorOf(p.color) }} />
                  {p.title}
                </button>
              )
            })}
          </div>
        </FieldRow>

        <FieldRow icon="flag" label="优先级">
          <Segmented
            value={draft.priority}
            onChange={(v) => patch({ priority: v })}
            options={[
              { value: 'none', label: '无' },
              { value: 'low', label: '低' },
              { value: 'medium', label: '中' },
              { value: 'high', label: '高' }
            ]}
          />
        </FieldRow>

        <FieldRow icon="repeat" label="重复">
          <Segmented value={draft.repeat} onChange={(v) => patch({ repeat: v })} options={REPEATS} />
        </FieldRow>

        <FieldRow icon="calendar" label={repeating ? '开始' : '截止'}>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCal((v) => !v)}
              className="flex h-[26px] items-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] font-medium"
              style={{
                background: draft.due ? 'rgba(0,122,255,.13)' : 'var(--fill)',
                color: draft.due ? 'var(--blue)' : 'var(--text2)',
                boxShadow: 'inset 0 0 0 0.5px rgba(0,122,255,.14)'
              }}
            >
              {draft.due ? friendlyDate(draft.due) : repeating ? '今天开始' : '设置日期'}
              <Icon name="down" size={12} />
            </button>
            {draft.due && (
              <button className="text-[12px]" style={{ color: 'var(--text3)' }} onClick={() => patch({ due: null })}>
                清除
              </button>
            )}
            {repeating && (
              <span className="truncate text-[11.5px]" style={{ color: 'var(--text3)' }}>
                每周同日重复 · 完成后自动记录打卡
              </span>
            )}
          </div>
        </FieldRow>

        {showCal && (
          <div className="px-4 pb-3">
            <DatePicker value={draft.due} onChange={(v) => patch({ due: v })} />
          </div>
        )}

        <FieldRow icon="bell" label="提醒">
          <div className="flex flex-wrap items-center gap-1.5">
            <input
              type="time"
              value={draft.remind || ''}
              onChange={(e) => patch({ remind: e.target.value || null })}
              className="num h-[26px] rounded-[8px] px-2 text-[12.5px] font-medium"
              style={{
                background: draft.remind ? 'rgba(255,149,0,.14)' : 'var(--fill)',
                color: draft.remind ? 'var(--orange)' : 'var(--text2)',
                width: 92,
                boxShadow: 'inset 0 0 0 0.5px rgba(255,149,0,.16)'
              }}
            />
            {QUICK_TIMES.map((t) => (
              <button
                key={t}
                onClick={() => patch({ remind: t })}
                className="num chip !h-[24px] !px-2 !text-[11.5px]"
                style={draft.remind === t ? { background: 'var(--orange)', color: '#fff', fontWeight: 600 } : {}}
              >
                {t}
              </button>
            ))}
            {draft.remind && (
              <button className="text-[12px]" style={{ color: 'var(--text3)' }} onClick={() => patch({ remind: null })}>
                关闭
              </button>
            )}
          </div>
        </FieldRow>

        <div className="px-4 py-2.5">
          <div className="mb-2 flex items-center gap-1.5 text-[12.5px] font-medium" style={{ color: 'var(--text2)' }}>
            <Icon name="check" size={13.5} />
            子任务
            {draft.subtasks.length > 0 && (
              <span className="num text-[11.5px]" style={{ color: 'var(--text3)' }}>
                {draft.subtasks.filter((s) => s.done).length}/{draft.subtasks.length}
              </span>
            )}
          </div>

          {draft.subtasks.length > 0 && (
            <div className="mb-2 space-y-0.5">
              {draft.subtasks.map((s) => (
                <div key={s.id} className="group flex items-center gap-2 rounded-[7px] py-1">
                  <button
                    className="flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-full border"
                    style={{
                      borderColor: s.done ? 'transparent' : 'var(--text3)',
                      background: s.done ? 'var(--green)' : 'transparent'
                    }}
                    onClick={() =>
                      patch({ subtasks: draft.subtasks.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })
                    }
                  >
                    {s.done && <Icon name="check" size={9} strokeWidth={3.4} style={{ color: '#fff' }} />}
                  </button>
                  <input
                    className="flex-1 bg-transparent text-[12.5px]"
                    style={{
                      color: s.done ? 'var(--text3)' : 'var(--text)',
                      textDecoration: s.done ? 'line-through' : 'none'
                    }}
                    value={s.title}
                    onChange={(e) =>
                      patch({
                        subtasks: draft.subtasks.map((x) => (x.id === s.id ? { ...x, title: e.target.value } : x))
                      })
                    }
                  />
                  <button
                    className="opacity-0 transition-opacity group-hover:opacity-100"
                    style={{ color: 'var(--text3)' }}
                    onClick={() => patch({ subtasks: draft.subtasks.filter((x) => x.id !== s.id) })}
                  >
                    <Icon name="x" size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <Icon name="plus" size={13} style={{ color: 'var(--text3)' }} />
            <input
              className="flex-1 bg-transparent text-[12.5px]"
              placeholder="添加子任务，回车确认"
              value={subInput}
              onChange={(e) => setSubInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  addSub()
                }
              }}
            />
          </div>
        </div>
      </div>

      {isEdit && (
        <div
          className="flex items-center justify-between px-4 py-2.5"
          style={{ borderTop: '1px solid var(--sep)' }}
        >
          <span className="text-[11px] leading-relaxed" style={{ color: 'var(--text3)' }}>
            {isRepeat(task) ? `已打卡 ${(task.log || []).length} 次` : ''}
          </span>
          <button
            className="btn btn-danger !h-7 !px-3 !text-[12.5px]"
            onClick={() => {
              actions.deleteTask(task.id)
              onClose()
              toast({
                text: '任务已删除',
                action: { label: '撤销', onClick: () => actions.restoreTask(task) }
              })
            }}
          >
            <Icon name="trash" size={13} />
            删除任务
          </button>
        </div>
      )}
      <div className="h-1" />
    </Modal>
  )
}
