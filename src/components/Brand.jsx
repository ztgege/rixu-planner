import React from 'react'

/**
 * 品牌图形：日序 · Rixu
 * 紫 → 蓝 → 青 的极光渐变方块 + 3/4 时间环 + 对勾
 */
export function BrandMark({ size = 28, className = '', style }) {
  const radius = Math.round(size * 0.3)
  return (
    <span
      className={'relative inline-flex shrink-0 items-center justify-center ' + className}
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background:
          'linear-gradient(158deg, #a78bff 0%, #7b7bff 18%, #4f8bff 40%, #2fa3e8 64%, #22c2cb 84%, #2ed3a8 100%)',
        boxShadow:
          '0 2px 8px rgba(60,90,220,.32), inset 0 0.5px 0 rgba(255,255,255,.62), inset 0 -1px 3px rgba(10,20,80,.18)',
        ...style
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" width={size * 0.74} height={size * 0.74} fill="none">
        <circle
          cx="50"
          cy="50"
          r="36"
          stroke="#ffffff"
          strokeOpacity="0.88"
          strokeWidth="5.4"
          strokeLinecap="round"
          strokeDasharray="163 63"
          transform="rotate(-42 50 50)"
        />
        <path
          d="M31 51.5 L44 64.5 L70.5 34.5"
          stroke="#ffffff"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

/** 品牌名 + 英文名 */
export function BrandName({ size = 14.5, sub = false }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span style={{ fontSize: size, fontWeight: 700, letterSpacing: '-0.01em' }}>日序</span>
      {sub && (
        <span className="num" style={{ fontSize: size - 3.5, color: 'var(--text3)', letterSpacing: '0.08em' }}>
          RIXU
        </span>
      )}
    </span>
  )
}

export default BrandMark
