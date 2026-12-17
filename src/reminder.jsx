import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'

const bridge = window.desktop

/* ---------------- 声音：WebAudio 合成铃声 / 自定义音乐 ---------------- */
function makePlayer() {
  let ctx = null
  let timer = null
  let audio = null

  const stop = () => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
    if (ctx) {
      try {
        ctx.close()
      } catch (e) {}
      ctx = null
    }
    if (audio) {
      try {
        audio.pause()
        audio.currentTime = 0
      } catch (e) {}
      audio = null
    }
  }

  const tone = (frequency, at, dur, vol, type = 'sine') => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(frequency, at)
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), at + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(at)
    osc.stop(at + dur + 0.04)
  }

  const alarmBurst = () => {
    const t = ctx.currentTime
    const v = ctx.__vol
    ;[0, 0.24, 0.48].forEach((off, i) => tone(i === 2 ? 1318 : 988, t + off, 0.16, v * 0.5))
  }

  const chimeBurst = () => {
    const t = ctx.currentTime
    const v = ctx.__vol
    ;[659, 880, 1046, 1318].forEach((f, i) => tone(f, t + i * 0.16, 0.9, v * 0.34))
  }

  const start = (cfg) => {
    stop()
    const sound = cfg?.sound || 'alarm'
    const vol = Math.min(1, Math.max(0, (Number(cfg?.volume) ?? 80) / 100))
    if (sound === 'none' || sound === 'system' || vol <= 0) return

    if (sound === 'custom' && cfg?.soundUrl) {
      try {
        audio = new Audio(cfg.soundUrl)
        audio.loop = true
        audio.volume = vol
        audio.play().catch(() => {})
      } catch (e) {}
      return
    }

    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      ctx.__vol = vol
      if (sound === 'chime') {
        chimeBurst()
        timer = setInterval(chimeBurst, 4200)
      } else {
        alarmBurst()
        timer = setInterval(alarmBurst, 1500)
      }
    } catch (e) {}
  }

  return { start, stop }
}

function BellIcon({ size = 20, color = '#fff' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 15.4V11a6 6 0 1 0-12 0v4.4L4.6 18h14.8L18 15.4Z" />
      <path d="M9.8 21c.4.8 1.2 1.3 2.2 1.3s1.8-.5 2.2-1.3" />
    </svg>
  )
}

function RepeatIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12a8 8 0 0 1 13.4-5.9L19 7.6" />
      <path d="M19.6 4.2v3.8h-3.8" />
      <path d="M20 12a8 8 0 0 1-13.4 5.9L5 16.4" />
      <path d="M4.4 19.8V16h3.8" />
    </svg>
  )
}

function Reminder() {
  const [items, setItems] = useState([])
  const [cfg, setCfg] = useState({ sound: 'alarm', volume: 80, snooze: 5, theme: 'auto' })
  const player = useRef(makePlayer())
  const cardRef = useRef(null)

  const applyData = useCallback((data, play) => {
    if (!data) return
    if (Array.isArray(data.items)) setItems(data.items)
    if (data.cfg) setCfg(data.cfg)
    if (play) player.current.start(data.cfg)
  }, [])

  useEffect(() => {
    if (bridge?.reminderInit) bridge.reminderInit().then((d) => applyData(d, true))
    const off = bridge?.onReminderUpdate?.((d) => applyData(d, !!d?.play))
    // 闹钟最多响 5 分钟，之后静音但窗口仍留在前台
    const autoStop = setTimeout(() => player.current.stop(), 5 * 60000)
    return () => {
      off && off()
      clearTimeout(autoStop)
      player.current.stop()
    }
  }, [applyData])

  // 内容高度变化时让窗口贴合卡片，避免留白
  useEffect(() => {
    const el = cardRef.current
    if (!el || !bridge?.reminderSize) return
    const report = () => bridge.reminderSize(el.getBoundingClientRect().height + 60)
    const ro = new ResizeObserver(report)
    ro.observe(el)
    report()
    return () => ro.disconnect()
  }, [items.length])

  useEffect(() => {
    if (cfg.theme === 'dark') document.documentElement.classList.add('dark')
    else if (cfg.theme === 'light') document.documentElement.classList.remove('dark')
    else document.documentElement.classList.toggle('dark', window.matchMedia('(prefers-color-scheme: dark)').matches)
  }, [cfg.theme])

  const act = (type, id) => {
    player.current.stop()
    bridge?.reminderAction?.({ type, id })
  }

  if (!items.length) return null

  const now = new Date()
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
  const first = items[0]
  const rest = items.slice(1)

  return (
    <div style={{ padding: 30 }}>
      <div className="alarm-card" ref={cardRef}>
        <div className="alarm-glow" />

        <div className="drag relative flex items-center gap-2.5 px-4 pt-3.5">
          <span className="alarm-bell">
            <BellIcon size={19} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-semibold" style={{ color: 'var(--text)' }}>
              闹钟提醒
            </div>
            <div className="num text-[11px]" style={{ color: 'var(--text3)' }}>
              {first.note === '稍后提醒'
                ? `稍后提醒 · 原定 ${first.remind || '--:--'}`
                : `现在 ${clock}${first.note ? ' · ' + first.note : ''}`}
            </div>
          </div>
          <button className="no-drag icon-btn !h-6 !w-6" onClick={() => act('close')} title="关闭">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="no-drag relative px-4 pt-2">
          <div className="alarm-title">{first.title}</div>
          <div className="mt-1 flex items-center gap-2 text-[11.5px]" style={{ color: 'var(--text3)' }}>
            {first.remind && first.note !== '稍后提醒' && <span className="num">原定 {first.remind}</span>}
            {first.repeatLabel && (
              <span className="flex items-center gap-1" style={{ color: 'var(--purple)' }}>
                <RepeatIcon />
                {first.repeatLabel}
              </span>
            )}
            <span>· 铃声播放中</span>
          </div>

          {rest.length > 0 && (
            <div className="mt-2 max-h-[92px] overflow-y-auto">
              {rest.map((it) => (
                <div key={it.id} className="flex items-center gap-2 border-t py-1.5" style={{ borderColor: 'var(--sep)' }}>
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium">{it.title}</span>
                  <button className="text-[11px] font-medium" style={{ color: 'var(--blue)' }} onClick={() => act('dismiss', it.id)}>
                    知道了
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="no-drag relative px-4 pb-4 pt-3.5">
          <div className="flex items-center gap-2">
            <button className="btn btn-primary !h-9 flex-1 !text-[13px]" onClick={() => act('dismiss', first.id)}>
              知道了
            </button>
            <button className="btn btn-ghost !h-9 flex-1 !text-[13px]" onClick={() => act('snooze', first.id)}>
              稍后 {cfg.snooze || 5} 分钟
            </button>
          </div>
          <div className="mt-2 text-center text-[10.5px]" style={{ color: 'var(--text3)' }}>
            「稍后」只是再响一次，不会改动任务原来的提醒时间
          </div>
        </div>
      </div>
    </div>
  )
}

createRoot(document.getElementById('root')).render(<Reminder />)
