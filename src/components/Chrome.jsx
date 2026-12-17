import React from 'react'
import { Icon } from './ui'

/* 窗口控制按钮（Windows 风格，右对齐） */
export function WindowControls() {
  const d = window.desktop
  if (!d) return null
  return (
    <div className="no-drag flex items-center gap-0.5">
      <button
        className="flex h-[26px] w-[34px] items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--fill)]"
        style={{ color: 'var(--text2)' }}
        onClick={() => d.minimize()}
        title="最小化"
      >
        <svg width="10" height="10" viewBox="0 0 10 10">
          <path d="M2 5h6" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      </button>
      <button
        className="flex h-[26px] w-[34px] items-center justify-center rounded-[6px] transition-colors hover:bg-[var(--fill)]"
        style={{ color: 'var(--text2)' }}
        onClick={() => d.maximize()}
        title="最大化"
      >
        <svg width="10" height="10" viewBox="0 0 10 10">
          <rect x="2.2" y="2.2" width="5.6" height="5.6" rx="0.8" fill="none" stroke="currentColor" strokeWidth="1.1" />
        </svg>
      </button>
      <button
        className="win-close flex h-[26px] w-[34px] items-center justify-center rounded-[6px] transition-colors hover:bg-[#e81123] hover:text-white"
        style={{ color: 'var(--text2)' }}
        onClick={() => d.close()}
        title="关闭"
      >
        <svg width="10" height="10" viewBox="0 0 10 10">
          <path d="M2.4 2.4l5.2 5.2M7.6 2.4 2.4 7.6" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}

/* 页面标题栏 */
export function PageHeader({ title, subtitle, children, back, onBack }) {
  return (
    <div className="shrink-0 px-8 pb-4 pt-1">
      <div className="flex items-start gap-3">
        {back && (
          <button className="icon-btn mt-[5px] !h-7 !w-7" onClick={onBack} title="返回">
            <Icon name="left" size={16} />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="page-title truncate">{title}</h1>
          {subtitle && (
            <div className="mt-1 text-[12.5px] font-medium" style={{ color: 'var(--text2)' }}>
              {subtitle}
            </div>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2 pt-1">{children}</div>
      </div>
    </div>
  )
}

/* 分区标题 */
export function SectionTitle({ children, right, color, className = '' }) {
  return (
    <div className={'mb-1.5 flex items-center justify-between px-1 ' + className}>
      <div className="group-title" style={color ? { color } : {}}>
        {children}
      </div>
      {right}
    </div>
  )
}
