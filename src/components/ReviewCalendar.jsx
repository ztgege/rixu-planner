import React, { useEffect, useMemo, useState } from 'react'
import { Icon } from './ui'
import { monthGrid, pad, parseYMD, today } from '../lib/date'

const GREEN = '#34C759'

/**
 * 复盘月历：有复盘的日期显示绿色胶囊
 * - 实心绿 = 当天有「日复盘」
 * - 圆点 = 当天写过「周复盘」
 */
export default function ReviewCalendar({ reviews, selected, onPick }) {
  const base = parseYMD(selected) || new Date()
  const [view, setView] = useState({ y: base.getFullYear(), m: base.getMonth() })

  // 外部选中日期跳到别的月份时，日历跟着翻页
  useEffect(() => {
    const d = parseYMD(selected)
    if (!d) return
    setView((v) => (v.y === d.getFullYear() && v.m === d.getMonth() ? v : { y: d.getFullYear(), m: d.getMonth() }))
  }, [selected])

  const cells = useMemo(() => monthGrid(view.y, view.m), [view])

  const marks = useMemo(() => {
    const map = new Map()
    for (const r of reviews) {
      const cur = map.get(r.date) || { day: false, week: false }
      if (r.type === 'week') cur.week = true
      else cur.day = true
      map.set(r.date, cur)
    }
    return map
  }, [reviews])

  const prefix = `${view.y}-${pad(view.m + 1)}`
  const monthDays = useMemo(() => {
    let n = 0
    let total = 0
    for (const [k, v] of marks) {
      if (!k.startsWith(prefix)) continue
      if (v.day) n++
      total += (v.day ? 1 : 0) + (v.week ? 1 : 0)
    }
    return { days: n, total }
  }, [marks, prefix])

  const t = today()
  const move = (delta) => {
    const d = new Date(view.y, view.m + delta, 1)
    setView({ y: d.getFullYear(), m: d.getMonth() })
  }
  const backToday = () => {
    const d = new Date()
    setView({ y: d.getFullYear(), m: d.getMonth() })
    onPick(t)
  }
  const isCurrentMonth = t.slice(0, 7) === prefix

  return (
    <div className="ios-card p-3">
      {/* 月份导航 */}
      <div className="flex items-center gap-1 px-0.5 pb-2">
        <button className="icon-btn !h-6 !w-6" onClick={() => move(-1)} title="上个月">
          <Icon name="left" size={14} />
        </button>
        <div className="num flex-1 text-center text-[12.5px] font-semibold">
          {view.y} 年 {view.m + 1} 月
        </div>
        <button className="icon-btn !h-6 !w-6" onClick={() => move(1)} title="下个月">
          <Icon name="right" size={14} />
        </button>
      </div>

      {/* 星期表头 */}
      <div className="grid grid-cols-7 pb-0.5">
        {['一', '二', '三', '四', '五', '六', '日'].map((w) => (
          <div key={w} className="text-center text-[10.5px] font-medium" style={{ color: 'var(--text3)' }}>
            {w}
          </div>
        ))}
      </div>

      {/* 日期网格 */}
      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((c) => {
          const mark = marks.get(c.key)
          const hasDay = !!mark?.day
          const hasWeek = !!mark?.week
          const isSel = c.key === selected
          const isT = c.key === t
          return (
            <button
              key={c.key}
              onClick={() => onPick(c.key)}
              title={
                hasDay || hasWeek
                  ? `${c.day} 日 · ${hasDay ? '有日复盘' : ''}${hasDay && hasWeek ? ' · ' : ''}${hasWeek ? '有周复盘' : ''}`
                  : `${c.day} 日 · 没有复盘`
              }
              className="group relative flex h-[34px] items-center justify-center"
            >
              <span
                className="flex items-center justify-center rounded-full transition-transform"
                style={{
                  width: 29,
                  height: 29,
                  fontSize: 12.5,
                  fontVariantNumeric: 'tabular-nums',
                  background: hasDay
                    ? `linear-gradient(180deg, #45DA76, ${GREEN})`
                    : isSel || isT
                      ? 'var(--fill2)'
                      : 'transparent',
                  color: hasDay ? '#fff' : c.inMonth ? 'var(--text)' : 'var(--text3)',
                  fontWeight: hasDay || isSel || isT ? 700 : 400,
                  boxShadow: hasDay
                    ? '0 2px 7px rgba(52,199,89,.32), inset 0 1px 0 rgba(255,255,255,.42)'
                    : 'none',
                  outline: isSel ? `2px solid ${hasDay ? 'rgba(255,255,255,.95)' : 'rgba(0,122,255,.8)'}` : 'none',
                  outlineOffset: hasDay ? -2 : 0
                }}
              >
                {c.day}
              </span>
              {hasWeek && (
                <span
                  style={{
                    position: 'absolute',
                    bottom: 3,
                    left: '50%',
                    marginLeft: -2,
                    width: 4,
                    height: 4,
                    borderRadius: 999,
                    background: hasDay ? 'rgba(255,255,255,.9)' : '#AF52DE'
                  }}
                />
              )}
            </button>
          )
        })}
      </div>

      {/* 图例与月度小结 */}
      <div
        className="mt-2 flex items-center justify-between border-t px-0.5 pt-2 text-[10.5px]"
        style={{ borderColor: 'var(--sep)', color: 'var(--text3)' }}
      >
        <span className="flex items-center gap-1.5">
          <span className="flex items-center gap-1">
            <span style={{ width: 7, height: 7, borderRadius: 999, background: GREEN }} />
            日复盘
          </span>
          <span className="flex items-center gap-1">
            <span style={{ width: 5, height: 5, borderRadius: 999, background: '#AF52DE' }} />
            周复盘
          </span>
          {!isCurrentMonth && (
            <button
              className="h-[18px] rounded-[5px] px-1.5 font-medium"
              style={{ background: 'rgba(52,199,89,.14)', color: 'var(--green-ink)' }}
              onClick={backToday}
            >
              回到今天
            </button>
          )}
        </span>
        <span className="num shrink-0">
          {view.m + 1} 月 {monthDays.days} 天 · {monthDays.total} 条
        </span>
      </div>
    </div>
  )
}
