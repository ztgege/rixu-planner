import React, { useEffect, useRef, useState } from 'react'
import { DatePicker, Icon, Modal, useToast } from './ui'
import { colorOf, PLAN_COLORS, useApp } from '../lib/store'
import { addDays, friendlyDate, today } from '../lib/date'

export default function PlanSheet({ open, plan, onClose, onSaved }) {
  const { actions } = useApp()
  const toast = useToast()
  const isEdit = !!plan
  const [draft, setDraft] = useState({ title: '', note: '', color: 'blue', start: today(), end: addDays(today(), 30) })
  const [cal, setCal] = useState(null)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    setDraft(
      plan
        ? { title: plan.title, note: plan.note || '', color: plan.color, start: plan.start, end: plan.end }
        : { title: '', note: '', color: 'blue', start: today(), end: addDays(today(), 30) }
    )
    setCal(null)
    setTimeout(() => ref.current?.focus(), 60)
  }, [open, plan])

  const save = () => {
    const title = draft.title.trim()
    if (!title) {
      toast('请填写计划名称')
      ref.current?.focus()
      return
    }
    if (isEdit) {
      actions.updatePlan(plan.id, { ...draft, title })
      toast('计划已保存')
    } else {
      actions.addPlan({ ...draft, title })
      toast('计划已创建')
    }
    onClose()
    onSaved?.()
  }

  return (
    <Modal open={open} onClose={onClose} width={480}>
      <div className="flex items-center justify-between px-4 pt-3.5 pb-1">
        <button className="btn btn-ghost !h-7 !px-2.5 !text-[12.5px]" onClick={onClose}>
          取消
        </button>
        <div className="text-[13px] font-semibold" style={{ color: 'var(--text2)' }}>
          {isEdit ? '编辑计划' : '新建计划'}
        </div>
        <button className="btn btn-primary !h-7 !px-3 !text-[12.5px]" onClick={save}>
          {isEdit ? '保存' : '创建'}
        </button>
      </div>

      <div className="px-4 pt-2 pb-3">
        <input
          ref={ref}
          className="w-full bg-transparent text-[17px] font-semibold leading-6 placeholder:font-normal"
          placeholder="计划名称，例如「读完 12 本书」"
          value={draft.title}
          onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && save()}
        />
        <textarea
          className="mt-1 w-full resize-none bg-transparent text-[13px] leading-relaxed"
          style={{ color: 'var(--text2)' }}
          rows={2}
          placeholder="这个计划想达成什么？"
          value={draft.note}
          onChange={(e) => setDraft({ ...draft, note: e.target.value })}
        />
      </div>

      <div className="ios-list border-t" style={{ borderColor: 'var(--sep)' }}>
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="w-[62px] shrink-0 text-[12.5px] font-medium" style={{ color: 'var(--text2)' }}>
            颜色
          </div>
          <div className="flex flex-wrap gap-2">
            {PLAN_COLORS.map((c) => (
              <button
                key={c.id}
                onClick={() => setDraft({ ...draft, color: c.id })}
                className="flex h-[22px] w-[22px] items-center justify-center rounded-full transition-transform"
                style={{
                  background: c.hex,
                  transform: draft.color === c.id ? 'scale(1.06)' : 'scale(1)',
                  boxShadow: draft.color === c.id ? `0 0 0 2px var(--card), 0 0 0 3.5px ${c.hex}` : 'none'
                }}
                title={c.id}
              >
                {draft.color === c.id && <Icon name="check" size={11} strokeWidth={3.6} style={{ color: '#fff' }} />}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 px-4 py-3">
          <div className="w-[62px] shrink-0 text-[12.5px] font-medium" style={{ color: 'var(--text2)' }}>
            周期
          </div>
          <div className="flex flex-1 items-center gap-2">
            <button
              className="flex h-[26px] items-center rounded-[7px] px-2.5 text-[12.5px] font-medium"
              style={{ background: 'var(--fill)', color: 'var(--text)' }}
              onClick={() => setCal(cal === 'start' ? null : 'start')}
            >
              {friendlyDate(draft.start) || '开始'}
            </button>
            <span style={{ color: 'var(--text3)' }}>→</span>
            <button
              className="flex h-[26px] items-center rounded-[7px] px-2.5 text-[12.5px] font-medium"
              style={{ background: 'var(--fill)', color: 'var(--text)' }}
              onClick={() => setCal(cal === 'end' ? null : 'end')}
            >
              {friendlyDate(draft.end) || '结束'}
            </button>
          </div>
        </div>

        {cal && (
          <div className="px-4 pb-3">
            <DatePicker
              value={draft[cal]}
              onChange={(v) => {
                if (!v) return
                setDraft({ ...draft, [cal]: v })
              }}
            />
          </div>
        )}
      </div>

      {isEdit && (
        <div className="flex items-center justify-between border-t px-4 py-2.5" style={{ borderColor: 'var(--sep)' }}>
          <span className="text-[11.5px]" style={{ color: 'var(--text3)' }}>
            删除计划不会删除其中的任务
          </span>
          <button
            className="btn btn-danger !h-7 !px-3 !text-[12.5px]"
            onClick={() => {
              actions.deletePlan(plan.id)
              onClose()
              toast('计划已删除')
            }}
          >
            <Icon name="trash" size={13} />
            删除
          </button>
        </div>
      )}
      <div className="h-1" />
    </Modal>
  )
}
