import React from 'react'
import { Icon } from './ui'
import { colorOf, isRepeat, occursOn, planStats, useApp } from '../lib/store'
import { today } from '../lib/date'
import { BrandMark, BrandName } from './Brand'

const NAV = [
  { key: 'today', label: '今天', icon: 'sun', color: '#007AFF' },
  { key: 'all', label: '全部任务', icon: 'inbox', color: '#FF9500' },
  { key: 'plans', label: '计划', icon: 'flag', color: '#FF3B30' },
  { key: 'review', label: '复盘', icon: 'book', color: '#30B0C7' },
  { key: 'stats', label: '统计', icon: 'chart', color: '#34C759' }
]

export default function Sidebar({ view, planId, onNavigate, onOpenPlan, onSettings }) {
  const { state } = useApp()
  const t = today()

  const counts = {
    today: state.tasks.filter((x) => occursOn(x, t) && !x.done).length,
    all: state.tasks.filter((x) => !x.done && !isRepeat(x)).length,
    plans: state.plans.filter((p) => !p.archived).length,
    review: 0,
    stats: 0
  }

  return (
    <aside className="sidebar flex w-[238px] shrink-0 flex-col">
      {/* 拖动区 + 品牌 */}
      <div className="drag h-[34px] shrink-0" />
      <div className="no-drag flex items-center gap-2.5 px-4 pb-4">
        <BrandMark size={29} />
        <BrandName size={14.5} sub />
      </div>

      <nav className="px-2.5 space-y-0.5">
        {NAV.map((n) => {
          const active = view === n.key
          return (
            <button key={n.key} className={'nav-item ' + (active ? 'active' : '')} onClick={() => onNavigate(n.key)}>
              <span
                className="flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-[6px]"
                style={{
                  background: n.color,
                  boxShadow: 'inset 0 0.5px 0 rgba(255,255,255,.42), 0 1px 2px rgba(0,0,0,.12)'
                }}
              >
                <Icon name={n.icon} size={12} strokeWidth={2.1} style={{ color: '#fff' }} />
              </span>
              <span className="flex-1 text-left">{n.label}</span>
              {counts[n.key] > 0 && (
                <span className="num text-[11.5px] font-medium" style={{ color: 'var(--text3)' }}>
                  {counts[n.key]}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      <div className="mt-5 flex min-h-0 flex-1 flex-col px-2.5">
        <div className="mb-1.5 flex items-center justify-between px-2.5">
          <span className="group-title">我的计划</span>
          <button className="icon-btn !h-5 !w-5" onClick={() => onNavigate('plans')} title="管理计划">
            <Icon name="plus" size={12} />
          </button>
        </div>
        <div className="content-scroll -mx-1 min-h-0 flex-1 px-1 pb-2">
          {state.plans.filter((p) => !p.archived).length === 0 && (
            <div className="px-2.5 py-1 text-[12px]" style={{ color: 'var(--text3)' }}>
              还没有计划
            </div>
          )}
          {state.plans
            .filter((p) => !p.archived)
            .map((p) => {
              const st = planStats(p, state.tasks)
              const active = view === 'plan' && planId === p.id
              return (
                <button key={p.id} className={'nav-item ' + (active ? 'active' : '')} onClick={() => onOpenPlan(p.id)}>
                  <span
                    className="h-[8px] w-[8px] shrink-0 rounded-full"
                    style={{ background: colorOf(p.color), boxShadow: `0 0 0 2px ${colorOf(p.color)}22` }}
                  />
                  <span className="truncate flex-1 text-left font-normal">{p.title}</span>
                  <span className="num text-[11px] font-medium" style={{ color: 'var(--text3)' }}>
                    {st.total ? `${st.done}/${st.total}` : st.habitTotal ? `${st.habitDoneToday}/${st.habitTotal}` : '—'}
                  </span>
                </button>
              )
            })}
        </div>
      </div>

      <div className="px-2.5 py-2" style={{ borderTop: '1px solid var(--sep)' }}>
        <button
          className="nav-item"
          onClick={onSettings}
          style={view === 'settings' ? { background: 'var(--glass-strong)', boxShadow: 'var(--shadow-pill)' } : {}}
        >
          <span
            className="flex h-[19px] w-[19px] shrink-0 items-center justify-center rounded-[6px]"
            style={{ background: '#8E8E93', boxShadow: 'inset 0 0.5px 0 rgba(255,255,255,.42)' }}
          >
            <Icon name="sliders" size={12} strokeWidth={2.1} style={{ color: '#fff' }} />
          </span>
          <span className="flex-1 text-left">设置</span>
        </button>
        <div className="px-2.5 pt-2 text-[10.5px]" style={{ color: 'var(--text3)' }}>
          数据保存在本机 SQLite
        </div>
      </div>
    </aside>
  )
}
