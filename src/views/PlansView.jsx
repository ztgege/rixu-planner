import React from 'react'
import { Empty, Icon } from '../components/ui'
import { PageHeader } from '../components/Chrome'
import { colorOf, planStats, useApp } from '../lib/store'
import { today } from '../lib/date'

export function PlanCard({ plan, onClick }) {
  const { state } = useApp()
  const st = planStats(plan, state.tasks)
  const pct = st.pct
  const hex = colorOf(plan.color)

  return (
    <button className="ios-card group w-full p-4 text-left transition-transform active:scale-[0.995]" onClick={onClick}>
      <div className="flex items-center gap-2">
        <span className="h-[9px] w-[9px] shrink-0 rounded-full" style={{ background: hex }} />
        <div className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">{plan.title}</div>
        <Icon name="right" size={13} style={{ color: 'var(--text3)' }} />
      </div>
      <div className="mt-1 h-[17px] truncate text-[11.5px]" style={{ color: 'var(--text3)' }}>
        {plan.note || '暂无描述'}
      </div>

      <div className="track mt-3">
        <div className="fill" style={{ width: pct + '%', background: hex }} />
      </div>

      <div className="mt-2 flex items-center justify-between text-[11.5px]">
        <span className="num font-medium" style={{ color: 'var(--text2)' }}>
          {st.total ? `${st.done} / ${st.total} 任务` : `${st.habitTotal} 个循环`}
        </span>
        <span className="num font-semibold" style={{ color: hex }}>
          {pct}%
        </span>
      </div>

      <div className="mt-2 flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--text3)' }}>
        <Icon name="calendar" size={11} />
        <span className="num">
          {shorten(plan.start)} — {shorten(plan.end)}
        </span>
        {st.overdue > 0 ? (
          <span className="ml-auto font-semibold" style={{ color: 'var(--red)' }}>
            {st.overdue} 项逾期
          </span>
        ) : st.habitTotal > 0 ? (
          <span className="ml-auto flex items-center gap-1" style={{ color: 'var(--purple)' }}>
            <Icon name="repeat" size={10} />
            今日 {st.habitDoneToday}/{st.habitTotal}
          </span>
        ) : null}
      </div>
    </button>
  )
}

function shorten(s) {
  if (!s) return '—'
  const d = new Date(s.replace(/-/g, '/'))
  return `${d.getMonth() + 1}/${d.getDate()}`
}

export default function PlansView({ onOpenPlan, onNewPlan }) {
  const { state } = useApp()
  const plans = state.plans.filter((p) => !p.archived)

  return (
    <>
      <PageHeader title="计划" subtitle={`${plans.length} 个进行中的长线目标`}>
        <button className="btn btn-primary" onClick={onNewPlan}>
          <Icon name="plus" size={14} strokeWidth={2.4} />
          新建计划
        </button>
      </PageHeader>

      <div className="content-scroll flex-1 px-8 pb-10">
        <div className="view-enter">
          {plans.length === 0 ? (
            <div className="ios-card">
              <Empty
                icon="flag"
                title="还没有计划"
                desc="把长期目标拆成计划，把计划拆成任务，进度就会自己长出来。"
                action={
                  <button className="btn btn-tinted" onClick={onNewPlan}>
                    创建第一个计划
                  </button>
                }
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
              {plans.map((p) => (
                <PlanCard key={p.id} plan={p} onClick={() => onOpenPlan(p.id)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  )
}
