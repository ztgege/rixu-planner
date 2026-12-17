import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { addDays, monthGrid, parseYMD, today, WEEK, ymd } from '../lib/date'

/* ============================== 图标 ============================== */
const PATHS = {
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.6v2.1M12 19.3v2.1M4.4 4.4l1.5 1.5M18.1 18.1l1.5 1.5M2.6 12h2.1M19.3 12h2.1M4.4 19.6l1.5-1.5M18.1 5.9l1.5-1.5" />
    </>
  ),
  inbox: (
    <>
      <path d="M3 12.5h4.6l1.4 3h6l1.4-3H21" />
      <path d="M4.4 5.6 3 12.5v5.2c0 .9.7 1.6 1.6 1.6h14.8c.9 0 1.6-.7 1.6-1.6v-5.2l-1.4-6.9A2 2 0 0 0 17.7 4H6.3a2 2 0 0 0-1.9 1.6Z" />
    </>
  ),
  flag: (
    <>
      <path d="M6 21V3.8" />
      <path d="M6 4.6h10.4l-1.7 3.6 1.7 3.6H6" />
    </>
  ),
  chart: (
    <>
      <path d="M5 20v-8.5M12 20V5M19 20v-5.5" />
    </>
  ),
  sliders: (
    <>
      <path d="M3.5 7.5h9M17 7.5h3.5M3.5 16.5h3.5M11.5 16.5h9" />
      <circle cx="14.6" cy="7.5" r="2.1" />
      <circle cx="9.1" cy="16.5" r="2.1" />
    </>
  ),
  plus: <path d="M12 5.2v13.6M5.2 12h13.6" />,
  check: <path d="M4.6 12.6l4.7 4.7L19.4 6.9" />,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  left: <path d="M14.5 5.5 8 12l6.5 6.5" />,
  right: <path d="M9.5 5.5 16 12l-6.5 6.5" />,
  down: <path d="M5.5 9.5 12 16l6.5-6.5" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
      <path d="M3.5 10h17M8.2 3.2v3.4M15.8 3.2v3.4" />
    </>
  ),
  trash: (
    <>
      <path d="M4.5 6.8h15M9.5 6.8V4.6c0-.6.5-1.1 1.1-1.1h2.8c.6 0 1.1.5 1.1 1.1v2.2" />
      <path d="M6.6 6.8l.8 12.1c0 .9.7 1.6 1.6 1.6h6c.9 0 1.6-.7 1.6-1.6l.8-12.1" />
      <path d="M10.4 10.6v6M13.6 10.6v6" />
    </>
  ),
  pencil: (
    <>
      <path d="M15.4 4.6a2 2 0 0 1 2.8 0l1.2 1.2a2 2 0 0 1 0 2.8L9.4 18.6l-4.2 1.1 1.1-4.2Z" />
      <path d="M13.6 6.4l4 4" />
    </>
  ),
  search: (
    <>
      <circle cx="10.8" cy="10.8" r="6.3" />
      <path d="M15.5 15.5 20 20" />
    </>
  ),
  more: (
    <>
      <circle cx="6" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="18" cy="12" r="1.3" fill="currentColor" stroke="none" />
    </>
  ),
  moon: <path d="M20 14.4A8.4 8.4 0 0 1 9.6 4 8.5 8.5 0 1 0 20 14.4Z" />,
  monitor: (
    <>
      <rect x="3" y="4.5" width="18" height="12.5" rx="2.4" />
      <path d="M9 20.5h6M12 17v3.5" />
    </>
  ),
  folder: <path d="M3.6 7.4c0-1 .8-1.9 1.9-1.9h3.6l2 2.2h7.4c1 0 1.9.8 1.9 1.9v8.6c0 1-.8 1.9-1.9 1.9H5.5c-1 0-1.9-.8-1.9-1.9Z" />,
  download: (
    <>
      <path d="M12 3.6v11.2M7.6 10.6 12 15l4.4-4.4" />
      <path d="M4.4 17.4v1.4c0 .9.7 1.6 1.6 1.6h12c.9 0 1.6-.7 1.6-1.6v-1.4" />
    </>
  ),
  upload: (
    <>
      <path d="M12 15V3.8M7.6 8.2 12 3.8l4.4 4.4" />
      <path d="M4.4 17.4v1.4c0 .9.7 1.6 1.6 1.6h12c.9 0 1.6-.7 1.6-1.6v-1.4" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.2" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  flame: <path d="M12 21c3.6 0 6-2.4 6-5.6 0-3.9-4.2-5.6-3.4-9.9-2.6.6-4.4 2.6-4.4 5 0 1.1.4 1.7.4 2.3 0 .9-.7 1.5-1.6 1.5-1 0-1.7-.9-1.7-2.2C6 14 6 15.4 6 16.2 6 19 8.6 21 12 21Z" />,
  archive: (
    <>
      <rect x="3.4" y="4.4" width="17.2" height="4.6" rx="1.6" />
      <path d="M5 9v9.2c0 1 .8 1.8 1.8 1.8h10.4c1 0 1.8-.8 1.8-1.8V9" />
      <path d="M10 13.2h4" />
    </>
  ),
  minus: <path d="M5.6 12h12.8" />,
  repeat: (
    <>
      <path d="M4 12a8 8 0 0 1 13.4-5.9L19 7.6" />
      <path d="M19.6 4.2v3.8h-3.8" />
      <path d="M20 12a8 8 0 0 1-13.4 5.9L5 16.4" />
      <path d="M4.4 19.8V16h3.8" />
    </>
  ),
  bell: (
    <>
      <path d="M18 15.4V11a6 6 0 1 0-12 0v4.4L4.6 18h14.8L18 15.4Z" />
      <path d="M9.8 21c.4.8 1.2 1.3 2.2 1.3s1.8-.5 2.2-1.3" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.6V12l3.2 2" />
    </>
  ),
  book: (
    <>
      <path d="M5 5.4c0-1 .8-1.8 1.8-1.8H19v16.8H6.8c-1 0-1.8-.8-1.8-1.8V5.4Z" />
      <path d="M5 18.6c0-1 .8-1.8 1.8-1.8H19" />
      <path d="M9 7.8h6" />
    </>
  ),
  tray: (
    <>
      <path d="M12 4v7.4M9 8.6l3 3 3-3" />
      <path d="M4.4 14.2h4.2l1.1 2.3h4.6l1.1-2.3h4.2" />
      <path d="M4.4 14.2v3.6c0 .9.7 1.6 1.6 1.6h12c.9 0 1.6-.7 1.6-1.6v-3.6" />
    </>
  ),
  power: (
    <>
      <path d="M12 3.6v7" />
      <path d="M7.2 6.6a7 7 0 1 0 9.6 0" />
    </>
  ),
  sparkle: (
    <>
      <path d="M12 3.5l1.7 4.6 4.6 1.7-4.6 1.7L12 16.1l-1.7-4.6L5.7 9.8l4.6-1.7Z" />
      <path d="M18.5 16.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8Z" />
    </>
  )
}

export function Icon({ name, size = 18, className = '', strokeWidth = 1.7, style }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      {PATHS[name] || null}
    </svg>
  )
}

/* ============================== 复选圆环 ============================== */
export function Check({ on, onClick, color, size = 21 }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick?.(e)
      }}
      className={'check' + (on ? ' on' : '')}
      style={{ width: size, height: size, ...(on && color ? { background: color, backgroundImage: 'none' } : {}) }}
      aria-pressed={on}
    >
      <svg width={size - 5} height={size - 5} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.8 12.6l4.6 4.6L19.2 6.9" />
      </svg>
    </button>
  )
}

/* ============================== 开关 ============================== */
export function Toggle({ on, onChange }) {
  return (
    <button type="button" className={'switch' + (on ? ' on' : '')} onClick={() => onChange(!on)} role="switch" aria-checked={on} />
  )
}

/* ============================== 分段控件 ============================== */
export function Segmented({ value, onChange, options, className = '' }) {
  return (
    <div className={'seg ' + className} style={{ flex: 1 }}>
      {options.map((o) => (
        <button key={o.value} type="button" className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ============================== 进度环 ============================== */
export function Ring({ pct = 0, size = 56, width = 5, color = 'var(--green)', track = 'var(--fill2)', children }) {
  const r = (size - width) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={width} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={width}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (Math.min(100, Math.max(0, pct)) / 100) * c}
          style={{ transition: 'stroke-dashoffset .6s cubic-bezier(.32,.72,0,1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  )
}

/* ============================== Toast ============================== */
const portalTarget = () => document.getElementById('root') || document.body
const ToastCtx = createContext(() => {})

export function ToastProvider({ children }) {
  const [item, setItem] = useState(null)
  const timer = useRef(null)

  const toast = useCallback((payload) => {
    const data = typeof payload === 'string' ? { text: payload } : payload
    setItem({ id: Date.now(), ...data })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setItem(null), data.duration || 2800)
  }, [])

  return (
    <ToastCtx.Provider value={toast}>
      {children}
      {item &&
        createPortal(
          <div className="fixed inset-x-0 bottom-7 z-[90] flex justify-center pointer-events-none">
            <div className="toast pointer-events-auto flex items-center gap-3 pl-4 pr-2 py-2 text-[13px] font-medium">
              <span>{item.text}</span>
              {item.action && (
                <button
                  className="rounded-full px-2.5 py-1 text-[12.5px] font-semibold"
                  style={{ background: 'rgba(255,255,255,.16)', color: '#fff' }}
                  onClick={() => {
                    item.action.onClick()
                    setItem(null)
                  }}
                >
                  {item.action.label}
                </button>
              )}
            </div>
          </div>,
          portalTarget()
        )}
    </ToastCtx.Provider>
  )
}

export const useToast = () => useContext(ToastCtx)

/* ============================== 弹窗 ============================== */
export function Modal({ open, onClose, children, width = 520, className = '' }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose?.()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return createPortal(
    <div className="backdrop flex items-center justify-center p-8" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={'sheet ' + className} style={{ width }} onMouseDown={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>,
    portalTarget()
  )
}

/* ============================== 确认框 ============================== */
export function Confirm({ open, title, message, confirmText = '确定', danger = false, onConfirm, onCancel }) {
  return (
    <Modal open={open} onClose={onCancel} width={360}>
      <div className="px-6 pt-6 pb-4 text-center">
        <div className="text-[16px] font-semibold">{title}</div>
        {message && <div className="mt-1.5 text-[13px] leading-relaxed" style={{ color: 'var(--text2)' }}>{message}</div>}
      </div>
      <div className="flex border-t" style={{ borderColor: 'var(--sep)' }}>
        <button className="flex-1 h-11 text-[14px] font-medium" style={{ color: 'var(--blue)' }} onClick={onCancel}>
          取消
        </button>
        <div style={{ width: 0.5, background: 'var(--sep)' }} />
        <button
          className="flex-1 h-11 text-[14px] font-semibold"
          style={{ color: danger ? 'var(--red)' : 'var(--blue)' }}
          onClick={onConfirm}
        >
          {confirmText}
        </button>
      </div>
    </Modal>
  )
}

/* ============================== 日期选择 ============================== */
export function DatePicker({ value, onChange }) {
  const base = parseYMD(value) || new Date()
  const [view, setView] = useState({ y: base.getFullYear(), m: base.getMonth() })
  const cells = useMemo(() => monthGrid(view.y, view.m), [view])
  const t = today()

  const move = (delta) => {
    const d = new Date(view.y, view.m + delta, 1)
    setView({ y: d.getFullYear(), m: d.getMonth() })
  }

  const quick = [
    { label: '今天', v: t },
    { label: '明天', v: addDays(t, 1) },
    { label: '下周一', v: addDays(t, 7 - ((new Date().getDay() + 6) % 7)) }
  ]

  return (
    <div className="rounded-[12px] p-2.5" style={{ background: 'var(--fill)' }}>
      <div className="flex items-center gap-1.5 px-0.5 pb-2">
        {quick.map((q) => (
          <button
            key={q.label}
            onClick={() => onChange(q.v)}
            className="h-[26px] px-2.5 rounded-[7px] text-[12px] font-semibold"
            style={
              value === q.v
                ? { background: 'var(--blue)', color: '#fff' }
                : { background: 'var(--card)', color: 'var(--text)' }
            }
          >
            {q.label}
          </button>
        ))}
        <button
          onClick={() => onChange(null)}
          className="h-[26px] px-2.5 rounded-[7px] text-[12px] font-semibold ml-auto"
          style={{ color: 'var(--red)', background: 'transparent' }}
        >
          清除
        </button>
      </div>

      <div className="flex items-center justify-between px-1 pb-1">
        <button className="icon-btn !w-6 !h-6" onClick={() => move(-1)}>
          <Icon name="left" size={14} />
        </button>
        <div className="text-[12.5px] font-semibold num">
          {view.y} 年 {view.m + 1} 月
        </div>
        <button className="icon-btn !w-6 !h-6" onClick={() => move(1)}>
          <Icon name="right" size={14} />
        </button>
      </div>

      <div className="grid grid-cols-7 pb-0.5">
        {['一', '二', '三', '四', '五', '六', '日'].map((w) => (
          <div key={w} className="text-center text-[10.5px] font-medium" style={{ color: 'var(--text3)' }}>
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-0.5">
        {cells.map((c) => {
          const selected = value === c.key
          const isT = c.key === t
          return (
            <button
              key={c.key}
              onClick={() => onChange(c.key)}
              className="h-[27px] mx-auto w-[27px] rounded-full text-[12px] num transition-colors"
              style={{
                background: selected ? 'var(--blue)' : isT ? 'var(--fill2)' : 'transparent',
                color: selected ? '#fff' : c.inMonth ? 'var(--text)' : 'var(--text3)',
                fontWeight: selected || isT ? 600 : 400
              }}
            >
              {c.day}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/* ============================== 空状态 ============================== */
export function Empty({ icon = 'sparkle', title, desc, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <div
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-[14px]"
        style={{ background: 'var(--fill)', color: 'var(--text3)' }}
      >
        <Icon name={icon} size={24} />
      </div>
      <div className="text-[14px] font-semibold">{title}</div>
      {desc && (
        <div className="mt-1 max-w-[280px] text-[12.5px] leading-relaxed" style={{ color: 'var(--text2)' }}>
          {desc}
        </div>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
