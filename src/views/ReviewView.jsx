import React, { useEffect, useMemo, useState } from 'react'
import { Icon, Segmented, useToast } from '../components/ui'
import { PageHeader, SectionTitle } from '../components/Chrome'
import ReviewCalendar from '../components/ReviewCalendar'
import { MOODS, reviewStreak, summaryFor, useApp } from '../lib/store'
import { addDays, fullToday, shortDate, today, weekdayOf } from '../lib/date'

function Field({ label, hint, children }) {
  return (
    <div className="mb-3.5">
      <div className="mb-1.5 flex items-baseline gap-2">
        <span className="text-[12.5px] font-semibold" style={{ color: 'var(--text)' }}>
          {label}
        </span>
        {hint && (
          <span className="text-[11px]" style={{ color: 'var(--text3)' }}>
            {hint}
          </span>
        )}
      </div>
      {children}
    </div>
  )
}

function StatChip({ icon, value, label, color }) {
  return (
    <div className="flex items-center gap-1.5 rounded-[9px] px-2 py-1" style={{ background: 'var(--fill)' }}>
      <Icon name={icon} size={12} style={{ color }} />
      <span className="num text-[12px] font-bold">{value}</span>
      <span className="text-[11px]" style={{ color: 'var(--text3)' }}>
        {label}
      </span>
    </div>
  )
}

/** 日历下方：选中那天的复盘速览 */
function DayPeek({ date, dayRev, weekRev, onEdit }) {
  const rev = dayRev || weekRev
  const mood = MOODS.find((m) => m.value === rev?.mood)

  if (!rev) {
    return (
      <div className="ios-card p-3.5">
        <div className="flex items-center gap-2">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-full"
            style={{ background: 'var(--fill)', color: 'var(--text3)' }}
          >
            <Icon name="pencil" size={13} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[12px] font-semibold">
              {shortDate(date)} · {weekdayOf(date)}
            </div>
            <div className="mt-0.5 text-[10.5px]" style={{ color: 'var(--text3)' }}>
              这天还没有复盘
            </div>
          </div>
          <button
            className="h-[24px] shrink-0 rounded-[7px] px-2 text-[11px] font-medium"
            style={{ background: 'rgba(52,199,89,.14)', color: 'var(--green-ink)' }}
            onClick={onEdit}
          >
            去写
          </button>
        </div>
      </div>
    )
  }

  const line = (label, text) => (
    <div className="mt-2">
      <div className="text-[10.5px] font-medium" style={{ color: 'var(--text3)' }}>
        {label}
      </div>
      <div
        className="mt-0.5 whitespace-pre-wrap text-[11.5px] leading-[1.55]"
        style={{ color: text ? 'var(--text)' : 'var(--text3)', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}
      >
        {text || '—'}
      </div>
    </div>
  )

  return (
    <div className="ios-card p-3.5">
      <div className="flex items-start gap-2">
        <span className="text-[19px] leading-none" style={{ marginTop: 1 }}>
          {mood?.emoji || '📝'}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[12px] font-semibold">
              {shortDate(date)} · {weekdayOf(date)}
            </span>
            {dayRev && (
              <span className="chip !h-[17px] !px-1.5 !text-[10px]" style={{ background: 'rgba(52,199,89,.14)', color: 'var(--green-ink)' }}>
                日复盘
              </span>
            )}
            {weekRev && (
              <span className="chip !h-[17px] !px-1.5 !text-[10px]" style={{ background: 'rgba(175,82,222,.16)', color: 'var(--purple-ink)' }}>
                周复盘
              </span>
            )}
          </div>
          <div className="mt-0.5 text-[10.5px]" style={{ color: 'var(--text3)' }}>
            {mood?.label} · 更新于{' '}
            {new Date(rev.updatedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </div>
        <button
          className="h-[24px] shrink-0 rounded-[7px] px-2 text-[11px] font-medium"
          style={{ background: 'var(--fill)', color: 'var(--text2)' }}
          onClick={onEdit}
        >
          编辑
        </button>
      </div>
      {line('做成了什么', rev.wins)}
      {line('卡在哪里', rev.blocks)}
      {line('最重要的一件事', rev.next)}
    </div>
  )
}

export default function ReviewView() {
  const { state, actions } = useApp()
  const toast = useToast()
  const [type, setType] = useState('day')
  const [selDate, setSelDate] = useState(today())
  const [panel, setPanel] = useState('list')
  const [draft, setDraft] = useState({ mood: 3, wins: '', blocks: '', next: '' })

  const summary = useMemo(() => summaryFor(state, type === 'week' ? 'week' : 'day'), [state, type])
  const streak = reviewStreak(state.reviews, 'day')

  const saved = state.reviews.find((r) => r.date === selDate && r.type === type)

  // 自动生成草稿：优先用已保存的复盘，否则用当天数据拼一份
  useEffect(() => {
    const existing = state.reviews.find((r) => r.date === selDate && r.type === type)
    if (existing) {
      setDraft({ mood: existing.mood, wins: existing.wins, blocks: existing.blocks, next: existing.next })
      return
    }
    const s = summaryFor(state, type === 'week' ? 'week' : 'day')
    let wins = ''
    if (type === 'day') {
      wins = s.completed.map((c) => '· ' + c.title).join('\n')
    } else {
      const map = new Map()
      s.completed.forEach((c) => {
        if (c.repeat) map.set(c.title, (map.get(c.title) || 0) + 1)
        else if (!map.has(c.title)) map.set(c.title, 0)
      })
      wins = [...map.entries()].map(([title, n]) => (n ? `· ${title} ×${n} 次` : `· ${title}`)).join('\n')
    }
    setDraft({ mood: 3, wins, blocks: '', next: '' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selDate, type, saved?.id])

  const patch = (p) => setDraft((d) => ({ ...d, ...p }))

  const save = () => {
    const blank = !draft.wins.trim() && !draft.blocks.trim() && !draft.next.trim()
    if (blank && !saved) {
      toast('还没写内容，先记两句再保存')
      return
    }
    actions.upsertReview({ date: selDate, type, ...draft })
    toast(type === 'day' ? '今日复盘已保存' : '本周复盘已保存')
  }

  const addNextToTomorrow = () => {
    const title = draft.next
      .split('\n')
      .map((s) => s.replace(/^[·\-\s]+/, '').trim())
      .filter(Boolean)[0]
    if (!title) {
      toast('先写下明天最重要的一件事')
      return
    }
    actions.addTask({ title, due: addDays(today(), 1), priority: 'high' })
    toast('已加入明天的待办')
  }

  const history = state.reviews.slice(0, 40)
  const isToday = selDate === today()

  const dayRev = state.reviews.find((r) => r.date === selDate && r.type === 'day')
  const weekRev = state.reviews.find((r) => r.date === selDate && r.type === 'week')

  /** 点日历某一天：同步左侧编辑器（有周复盘而没日复盘时切到周） */
  const pickDate = (date) => {
    setSelDate(date)
    const hasDay = state.reviews.some((r) => r.date === date && r.type === 'day')
    const hasWeek = state.reviews.some((r) => r.date === date && r.type === 'week')
    if (!hasDay && hasWeek) setType('week')
    else if (hasDay) setType('day')
  }

  return (
    <>
      <PageHeader
        title="复盘"
        subtitle={isToday ? fullToday() : shortDate(selDate) + ' 的复盘'}
      >
        <div className="flex items-center gap-2">
          <span
            className="chip"
            style={{ background: 'rgba(255,149,0,.14)', color: 'var(--orange)', height: 26, padding: '0 10px' }}
          >
            <Icon name="flame" size={12} />
            连续复盘 {streak} 天
          </span>
          <button className="btn btn-primary" onClick={save}>
            保存复盘
          </button>
        </div>
      </PageHeader>

      <div className="content-scroll flex-1 px-8 pb-10">
        <div
          className="view-enter grid items-start gap-5"
          style={{ gridTemplateColumns: panel === 'cal' ? 'minmax(0,1fr) 328px' : 'minmax(0,1fr) 306px' }}
        >
          {/* 复盘编辑器 */}
          <div className="ios-card p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div style={{ width: 168 }}>
                <Segmented
                  value={type}
                  onChange={(v) => setType(v)}
                  options={[
                    { value: 'day', label: '日复盘' },
                    { value: 'week', label: '周复盘' }
                  ]}
                />
              </div>
              <div className="flex items-center gap-1.5">
                {[today(), addDays(today(), -1)].map((d, i) => (
                  <button
                    key={d}
                    onClick={() => setSelDate(d)}
                    className="rounded-full px-2.5 py-1 text-[11.5px] font-medium"
                    style={{
                      background: selDate === d ? 'var(--glass-strong)' : 'var(--fill)',
                      boxShadow: selDate === d ? 'var(--shadow-pill)' : 'none',
                      color: selDate === d ? 'var(--text)' : 'var(--text2)'
                    }}
                  >
                    {i === 0 ? '今天' : '昨天'}
                  </button>
                ))}
                <span className="ml-1 text-[11.5px]" style={{ color: 'var(--text3)' }}>
                  {shortDate(selDate)}
                </span>
              </div>
            </div>

            {/* 心情 */}
            <div className="mb-4 flex items-center justify-between gap-3 rounded-[14px] px-3.5 py-3"
              style={{ background: 'rgba(120,120,128,.07)' }}
            >
              <div>
                <div className="text-[12.5px] font-semibold">今天感觉如何</div>
                <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text3)' }}>
                  {MOODS.find((m) => m.value === draft.mood)?.label}
                </div>
              </div>
              <div className="flex items-center gap-1">
                {MOODS.map((m) => {
                  const on = draft.mood === m.value
                  return (
                    <button
                      key={m.value}
                      onClick={() => patch({ mood: m.value })}
                      title={m.label}
                      className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] text-[20px] transition-all"
                      style={{
                        background: on ? 'var(--glass-strong)' : 'transparent',
                        boxShadow: on ? 'var(--shadow-pill)' : 'none',
                        transform: on ? 'scale(1.08)' : 'scale(1)'
                      }}
                    >
                      <span style={{ filter: on ? 'none' : 'grayscale(.55)', opacity: on ? 1 : 0.62 }}>
                        {m.emoji}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* 自动统计 */}
            <div className="mb-4 flex flex-wrap gap-1.5">
              <StatChip icon="check" value={summary.oneOffDone} label="个任务完成" color="var(--green)" />
              <StatChip icon="repeat" value={summary.checkins} label="次打卡" color="var(--purple)" />
              <StatChip icon="target" value={summary.dueCount} label="项到期" color="var(--blue)" />
              {type === 'week' && (
                <StatChip icon="flame" value={summary.habitDays} label="个习惯日" color="var(--orange)" />
              )}
            </div>

            <Field label={type === 'day' ? '今天做成了什么' : '这周做成了什么'} hint="已按完成记录自动列出，可自由改写">
              <textarea
                className="soft-input"
                rows={type === 'day' ? 5 : 7}
                placeholder="写下今天真正推进的事，越具体越好"
                value={draft.wins}
                onChange={(e) => patch({ wins: e.target.value })}
              />
            </Field>

            <Field label="卡在哪里" hint="障碍、分心、没做成的部分">
              <textarea
                className="soft-input"
                rows={3}
                placeholder="今天什么拖慢了节奏？下次怎么绕开它？"
                value={draft.blocks}
                onChange={(e) => patch({ blocks: e.target.value })}
              />
            </Field>

            <Field label="明天最重要的一件事" hint="只写一件，其他都是加分项">
              <textarea
                className="soft-input"
                rows={2}
                placeholder="明天上午先做哪件事，就算只有它也算成功？"
                value={draft.next}
                onChange={(e) => patch({ next: e.target.value })}
              />
            </Field>

            <div className="mt-1 flex items-center justify-between">
              <span className="text-[11px]" style={{ color: 'var(--text3)' }}>
                {saved ? '上次保存 ' + new Date(saved.updatedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '尚未保存'}
              </span>
              <div className="flex items-center gap-2">
                <button className="btn btn-ghost" onClick={addNextToTomorrow}>
                  <Icon name="calendar" size={13} />
                  加入明日待办
                </button>
                <button className="btn btn-primary" onClick={save}>
                  保存
                </button>
              </div>
            </div>
          </div>

          {/* 历史 / 日历 */}
          <div>
            <SectionTitle
              right={
                <div
                  className="flex items-center gap-[2px] rounded-[8px] p-[2px]"
                  style={{ background: 'rgba(120,120,128,.12)', boxShadow: 'inset 0 0.5px 1px rgba(0,0,0,.04)' }}
                >
                  {[
                    { v: 'list', t: '列表' },
                    { v: 'cal', t: '日历' }
                  ].map((o) => (
                    <button
                      key={o.v}
                      onClick={() => setPanel(o.v)}
                      className="h-[21px] rounded-[6px] px-2 text-[11px]"
                      style={
                        panel === o.v
                          ? {
                              background: 'var(--card-solid)',
                              color: 'var(--text)',
                              fontWeight: 600,
                              boxShadow: 'var(--shadow-pill)'
                            }
                          : { color: 'var(--text2)', fontWeight: 500 }
                      }
                    >
                      {o.t}
                    </button>
                  ))}
                </div>
              }
            >
              {panel === 'cal' ? '复盘日历' : '复盘记录'}
              {panel === 'list' && (
                <span className="ml-1.5 text-[11px] font-normal" style={{ color: 'var(--text3)' }}>
                  {history.length} 条
                </span>
              )}
            </SectionTitle>

            {panel === 'cal' ? (
              <>
                <ReviewCalendar reviews={state.reviews} selected={selDate} onPick={pickDate} />
                <div className="mt-3">
                  <DayPeek
                    date={selDate}
                    dayRev={dayRev}
                    weekRev={weekRev}
                    onEdit={() => setType(dayRev ? 'day' : weekRev ? 'week' : 'day')}
                  />
                </div>
              </>
            ) : (
              <div className="ios-card ios-list" style={{ maxHeight: 620, overflowY: 'auto' }}>
              {history.length === 0 && (
                <div className="px-4 py-8 text-center text-[12px]" style={{ color: 'var(--text3)' }}>
                  还没有复盘记录
                  <br />
                  从今天开始，每天 3 分钟
                </div>
              )}
              {history.map((r) => {
                const mood = MOODS.find((m) => m.value === r.mood) || MOODS[2]
                const active = r.date === selDate && r.type === type
                return (
                  <button
                    key={r.id}
                    className="row row-hover w-full items-start text-left"
                    onClick={() => {
                      setSelDate(r.date)
                      setType(r.type)
                    }}
                    style={active ? { background: 'var(--row-hover)' } : {}}
                  >
                    <span className="mt-[1px] text-[15px]">{mood.emoji}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[12.5px] font-semibold">{shortDate(r.date)}</span>
                        <span className="chip !h-[17px] !px-1.5 !text-[10px]">
                          {r.type === 'week' ? '周' : '日'}
                        </span>
                      </div>
                      <div
                        className="mt-0.5 line-clamp-2 text-[11.5px] leading-[1.5]"
                        style={{ color: 'var(--text2)' }}
                      >
                        {r.wins || '（无记录）'}
                      </div>
                    </div>
                  </button>
                )
              })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
