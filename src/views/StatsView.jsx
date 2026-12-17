import React, { useMemo } from 'react'
import { Icon } from '../components/ui'
import { PageHeader, SectionTitle } from '../components/Chrome'
import { colorOf, computeStats, planStats, REPEAT_LABEL, useApp } from '../lib/store'
import { parseYMD, shortDate, today, WEEK } from '../lib/date'

function Metric({ label, value, unit, icon, color, hint }) {
  return (
    <div className="ios-card p-3.5">
      <div className="flex items-center gap-1.5">
        <Icon name={icon} size={13} style={{ color }} />
        <span className="text-[11.5px] font-medium" style={{ color: 'var(--text2)' }}>
          {label}
        </span>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span className="num text-[24px] font-bold leading-none tracking-[-0.02em]">{value}</span>
        {unit && (
          <span className="text-[11.5px] font-medium" style={{ color: 'var(--text3)' }}>
            {unit}
          </span>
        )}
      </div>
      {hint && (
        <div className="mt-1 text-[10.5px]" style={{ color: 'var(--text3)' }}>
          {hint}
        </div>
      )}
    </div>
  )
}

export default function StatsView({ onOpenPlan }) {
  const { state } = useApp()
  const stats = useMemo(() => computeStats(state), [state])
  const plans = state.plans.filter((p) => !p.archived)
  const max = Math.max(1, ...stats.days.map((d) => d.count))
  const todayKey = today()
  const habits = stats.habits
  const habitRate = habits.length ? Math.round(habits.reduce((s, h) => s + h.rate, 0) / habits.length) : 0

  return (
    <>
      <PageHeader title="统计" subtitle="看看这段时间的推进节奏" />

      <div className="content-scroll flex-1 px-8 pb-10">
        <div className="view-enter">
          <div className="mb-5 grid grid-cols-4 gap-3">
            <Metric
              label="今日完成"
              value={stats.doneToday}
              unit={`/ ${stats.todayTotal}`}
              icon="sun"
              color="var(--blue)"
              hint={`完成率 ${stats.todayPct}%`}
            />
            <Metric label="本周完成" value={stats.weekDone} unit="项" icon="chart" color="var(--green)" hint="近 7 天累计" />
            <Metric label="连续天数" value={stats.streak} unit="天" icon="flame" color="var(--orange)" hint="每天至少完成 1 项" />
            <Metric label="总完成率" value={stats.rate} unit="%" icon="target" color="var(--purple)" hint={`${stats.doneAll} / ${stats.total} 项`} />
          </div>

          {/* 趋势 */}
          <div className="mb-5">
            <SectionTitle right={<span className="text-[11.5px]" style={{ color: 'var(--text3)' }}>近 7 天</span>}>
              完成趋势
            </SectionTitle>
            <div className="ios-card p-4">
              <div className="flex h-[148px] items-end gap-3">
                {stats.days.map((d) => {
                  const h = Math.round((d.count / max) * 100)
                  const isToday = d.date === todayKey
                  const wd = WEEK[parseYMD(d.date).getDay()]
                  return (
                    <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                      <span
                        className="num text-[10.5px] font-semibold"
                        style={{ color: d.count ? 'var(--text2)' : 'var(--text3)' }}
                      >
                        {d.count}
                      </span>
                      <div
                        className="rounded-[5px] transition-all"
                        style={{
                          width: '72%',
                          maxWidth: 38,
                          height: Math.max(d.count ? 12 : 4, h),
                          background: d.count
                            ? isToday
                              ? 'linear-gradient(180deg,#4cd964,#28A745)'
                              : 'linear-gradient(180deg,#5AC8FA,#007AFF)'
                            : 'var(--fill2)',
                          boxShadow: d.count ? 'inset 0 1px 0 rgba(255,255,255,.34)' : 'none'
                        }}
                        title={`${d.date} · ${d.count} 项`}
                      />
                      <span
                        className="text-[10.5px]"
                        style={{ color: isToday ? 'var(--text)' : 'var(--text3)', fontWeight: isToday ? 700 : 400 }}
                      >
                        {isToday ? '今天' : wd}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 循环打卡 */}
          <div className="mb-5">
            <SectionTitle
              right={
                <span className="text-[11.5px]" style={{ color: 'var(--text3)' }}>
                  近 7 天打卡率 {habitRate}%
                </span>
              }
            >
              <span className="flex items-center gap-1.5">
                <Icon name="repeat" size={12} style={{ color: 'var(--purple)' }} />
                循环任务
              </span>
            </SectionTitle>
            <div className="ios-card ios-list">
              {habits.length === 0 && (
                <div className="px-4 py-6 text-center text-[12.5px]" style={{ color: 'var(--text3)' }}>
                  还没有循环任务，在新建任务时把「重复」设为每天 / 每周即可
                </div>
              )}
              {habits.map((h) => (
                <div key={h.id} className="row">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium">{h.title}</span>
                      <span className="chip !h-[17px] !px-1.5 !text-[10px]" style={{ color: 'var(--purple)' }}>
                        {REPEAT_LABEL[h.repeat]}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="track !h-[4px] flex-1">
                        <div
                          className="fill"
                          style={{
                            width: h.rate + '%',
                            background: h.rate >= 80 ? 'var(--green)' : h.rate >= 40 ? 'var(--orange)' : 'var(--red)'
                          }}
                        />
                      </div>
                      <span className="num shrink-0 text-[11px]" style={{ color: 'var(--text2)' }}>
                        {h.done}/{h.expected}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-[4px]">
                    {h.cells.map((c) => (
                      <span
                        key={c.date}
                        title={shortDate(c.date) + (c.done ? ' 已完成' : c.due ? ' 未完成' : ' 无需完成')}
                        className="h-[9px] w-[9px] rounded-full"
                        style={{
                          background: c.done ? 'var(--green)' : c.due ? 'var(--fill2)' : 'transparent',
                          boxShadow: c.done ? '0 0 0 2.5px rgba(52,199,89,.14)' : 'none',
                          opacity: c.due || c.done ? 1 : 0
                        }}
                      />
                    ))}
                  </div>

                  {h.streak > 1 && (
                    <span
                      className="num flex shrink-0 items-center gap-0.5 text-[11px] font-semibold"
                      style={{ color: 'var(--orange)' }}
                      title="连续打卡天数"
                    >
                      <Icon name="flame" size={11} />
                      {h.streak}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 计划进度 */}
          <div>
            <SectionTitle right={<span className="text-[11.5px]" style={{ color: 'var(--text3)' }}>{plans.length} 个计划</span>}>
              计划完成度
            </SectionTitle>
            <div className="ios-card ios-list">
              {plans.length === 0 && (
                <div className="px-4 py-6 text-center text-[12.5px]" style={{ color: 'var(--text3)' }}>
                  还没有计划
                </div>
              )}
              {plans.map((p) => {
                const s = planStats(p, state.tasks)
                return (
                  <button key={p.id} className="row row-hover w-full" onClick={() => onOpenPlan(p.id)}>
                    <span className="h-[8px] w-[8px] shrink-0 rounded-full" style={{ background: colorOf(p.color) }} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-3">
                        <span className="truncate text-[13px] font-medium">{p.title}</span>
                        <span className="num shrink-0 text-[11.5px] font-semibold" style={{ color: 'var(--text2)' }}>
                          {s.total ? `${s.done}/${s.total}` : s.habitTotal ? `打卡 ${s.habitDoneToday}/${s.habitTotal}` : '—'}
                        </span>
                      </div>
                      <div className="track mt-1.5 !h-[4px]">
                        <div className="fill" style={{ width: s.pct + '%', background: colorOf(p.color) }} />
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="mt-4 text-center text-[11px]" style={{ color: 'var(--text3)' }}>
            所有数据仅存储在本机 SQLite，不会上传到任何服务器
          </div>
        </div>
      </div>
    </>
  )
}
