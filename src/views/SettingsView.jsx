import React, { useEffect, useState } from 'react'
import { Confirm, Icon, Segmented, Toggle, useToast } from '../components/ui'
import { PageHeader, SectionTitle } from '../components/Chrome'
import { useApp } from '../lib/store'
import { BrandMark } from '../components/Brand'

function Row({ icon, iconColor, label, desc, mono, children, onClick, danger }) {
  return (
    <div className={'row ' + (onClick ? 'row-hover cursor-default' : '')} onClick={onClick}>
      {icon && (
        <span
          className="flex h-[23px] w-[23px] shrink-0 items-center justify-center rounded-[7px]"
          style={{
            background: danger ? 'var(--red)' : iconColor || 'var(--fill)',
            color: danger || iconColor ? '#fff' : 'var(--text2)',
            boxShadow: 'inset 0 0.5px 0 rgba(255,255,255,.4)'
          }}
        >
          <Icon name={icon} size={13} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-[13px] font-medium" style={danger ? { color: 'var(--red)' } : {}}>
          {label}
        </div>
        {desc && (
          <div
            className={'mt-0.5 text-[11px] leading-relaxed ' + (mono ? 'mono break-all' : '')}
            style={{ color: 'var(--text2)', opacity: 0.85 }}
          >
            {desc}
          </div>
        )}
      </div>
      {children}
    </div>
  )
}

export default function SettingsView() {
  const { state, actions } = useApp()
  const toast = useToast()
  const [path, setPath] = useState('')
  const [info, setInfo] = useState(null)
  const [counts, setCounts] = useState(null)
  const [askReset, setAskReset] = useState(false)
  const [askSeed, setAskSeed] = useState(false)
  const desktop = window.desktop

  const refresh = () => {
    if (!desktop) return
    desktop.dataPath?.().then(setPath)
    desktop.info?.().then(setInfo)
    desktop.dataStats?.().then(setCounts)
  }

  useEffect(refresh, [desktop])

  const theme = state.settings.theme || 'auto'
  const tray = state.settings.tray !== false
  const reminders = state.settings.reminders !== false
  const autoLaunch = !!state.settings.autoLaunch
  const fontScale = Number(state.settings.fontScale) || 1
  const remindMode = state.settings.remindMode || 'alarm'
  const remindSound = state.settings.remindSound || 'alarm'
  const remindSoundFile = state.settings.remindSoundFile || null
  const remindSoundName = remindSoundFile ? remindSoundFile.split(/[\\/]/).pop() : ''
  const remindVolume = Number.isFinite(Number(state.settings.remindVolume)) ? Number(state.settings.remindVolume) : 80
  const remindLead = Number(state.settings.remindLead) || 0
  const remindSnooze = Number(state.settings.remindSnooze) || 5

  const exportData = async (format = 'json') => {
    if (!desktop?.exportData) return
    const res = await desktop.exportData(
      {
        version: 2,
        plans: state.plans,
        tasks: state.tasks,
        reviews: state.reviews,
        settings: state.settings
      },
      format
    )
    if (res.ok) toast('已导出：' + res.path.split(/[\\/]/).pop())
    else if (!res.canceled) toast(res.error || '导出失败')
  }

  const importData = async () => {
    if (!desktop?.importData) return
    const res = await desktop.importData()
    if (res.ok && res.data) {
      const count = (res.data.tasks || []).length + (res.data.plans || []).length
      if (!count) {
        toast('文件中没有可导入的数据')
        return
      }
      actions.replaceAll(res.data)
      refresh()
      toast(`已导入 ${(res.data.tasks || []).length} 个任务、${(res.data.plans || []).length} 个计划`)
    } else if (!res.canceled) {
      toast(res.error || '导入失败')
    }
  }

  return (
    <>
      <PageHeader title="设置" subtitle="外观、提醒、托盘与数据" />

      <div className="content-scroll flex-1 px-8 pb-10">
        <div className="view-enter max-w-[740px]">
          <SectionTitle>外观</SectionTitle>
          <div className="ios-card ios-list mb-5">
            <Row icon="monitor" iconColor="#5856D6" label="主题" desc="跟随系统会自动匹配 Windows 的浅色 / 深色模式">
              <div style={{ width: 220 }}>
                <Segmented
                  value={theme}
                  onChange={(v) => actions.setSettings({ theme: v })}
                  options={[
                    { value: 'auto', label: '跟随系统' },
                    { value: 'light', label: '浅色' },
                    { value: 'dark', label: '深色' }
                  ]}
                />
              </div>
            </Row>
            <Row icon="sparkle" iconColor="#007AFF" label="文字大小" desc="整体放大界面文字与间距，适合高分屏或长时间阅读">
              <div style={{ width: 240 }}>
                <Segmented
                  value={String(fontScale)}
                  onChange={(v) => actions.setSettings({ fontScale: Number(v) })}
                  options={[
                    { value: '0.9', label: '小' },
                    { value: '1', label: '标准' },
                    { value: '1.12', label: '大' },
                    { value: '1.24', label: '特大' }
                  ]}
                />
              </div>
            </Row>
          </div>

          <SectionTitle>后台与提醒</SectionTitle>
          <div className="ios-card ios-list mb-5">
            <Row icon="tray" iconColor="#007AFF" label="最小化到系统托盘" desc="关闭窗口时保持后台运行，托盘图标可快速查看今日待办">
              <Toggle on={tray} onChange={(v) => actions.setSettings({ tray: v })} />
            </Row>
            <Row icon="bell" iconColor="#FF9500" label="提醒闹钟" desc="任务到点后弹出全屏置顶闹钟并持续响铃，窗口在托盘也能提醒">
              <Toggle on={reminders} onChange={(v) => actions.setSettings({ reminders: v })} />
            </Row>
            <Row icon="sparkle" iconColor="#FF9500" label="提醒方式" desc="闹钟：置顶弹窗 + 铃声；通知：Windows 通知中心">
              <div style={{ width: 250 }}>
                <Segmented
                  value={remindMode}
                  onChange={(v) => actions.setSettings({ remindMode: v })}
                  options={[
                    { value: 'alarm', label: '闹钟' },
                    { value: 'system', label: '通知' },
                    { value: 'both', label: '两者' }
                  ]}
                />
              </div>
            </Row>
            <Row icon="repeat" iconColor="#AF52DE" label="铃声" desc={remindSound === 'custom' ? remindSoundFile ? '自定义：' + remindSoundName : '还没有选择音乐文件' : '铃声会在闹钟弹出时循环播放'}>
              <div style={{ width: 250 }}>
                <Segmented
                  value={remindSound}
                  onChange={(v) => actions.setSettings({ remindSound: v })}
                  options={[
                    { value: 'alarm', label: '闹铃' },
                    { value: 'chime', label: '铃声' },
                    { value: 'custom', label: '自定义' }
                  ]}
                />
              </div>
            </Row>
            {remindSound === 'custom' && (
              <Row icon="upload" iconColor="#FF9500" label="音乐文件" desc={remindSoundName || '支持 mp3 / wav / m4a / flac'} mono={!!remindSoundName}>
                <div className="flex items-center gap-1.5">
                  <button
                    className="btn btn-ghost !h-7 !px-2.5 !text-[12px]"
                    onClick={async () => {
                      const res = await desktop?.pickSound?.()
                      if (res?.ok) {
                        actions.setSettings({ remindSoundFile: res.path })
                        toast('已设为提醒音乐')
                      }
                    }}
                  >
                    选择
                  </button>
                  {remindSoundFile && (
                    <button
                      className="text-[11.5px]"
                      style={{ color: 'var(--text3)' }}
                      onClick={() => actions.setSettings({ remindSoundFile: null })}
                    >
                      清除
                    </button>
                  )}
                </div>
              </Row>
            )}
            <Row icon="sliders" iconColor="#30B0C7" label="音量">
              <div className="flex items-center gap-2.5">
                <input
                  className="range"
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={remindVolume}
                  onChange={(e) => actions.setSettings({ remindVolume: Number(e.target.value) })}
                  style={{ width: 150 }}
                />
                <span className="num w-9 text-right text-[12px]" style={{ color: 'var(--text2)' }}>
                  {remindVolume}%
                </span>
              </div>
            </Row>
            <Row icon="clock" iconColor="#007AFF" label="提前提醒">
              <div style={{ width: 220 }}>
                <Segmented
                  value={String(remindLead)}
                  onChange={(v) => actions.setSettings({ remindLead: Number(v) })}
                  options={[
                    { value: '0', label: '准时' },
                    { value: '5', label: '5 分' },
                    { value: '10', label: '10 分' },
                    { value: '30', label: '30 分' }
                  ]}
                />
              </div>
            </Row>
            <Row icon="clock" iconColor="#8E8E93" label="稍后提醒">
              <div style={{ width: 190 }}>
                <Segmented
                  value={String(remindSnooze)}
                  onChange={(v) => actions.setSettings({ remindSnooze: Number(v) })}
                  options={[
                    { value: '5', label: '5 分' },
                    { value: '10', label: '10 分' },
                    { value: '15', label: '15 分' }
                  ]}
                />
              </div>
            </Row>
            <Row
              icon="power"
              iconColor="#34C759"
              label="开机自启动"
              desc={autoLaunch ? '已在开机时启动并最小化到托盘' : '开机后自动在托盘运行，不打扰桌面'}
              onClick={() => {
                if (!desktop?.setAutoLaunch) return
                const next = !autoLaunch
                actions.setSettings({ autoLaunch: next })
                desktop.setAutoLaunch(next).then(() => {
                  refresh()
                  toast(next ? '已开启开机自启动' : '已关闭开机自启动')
                })
              }}
            >
              <Toggle
                on={autoLaunch}
                onChange={(v) => {
                  actions.setSettings({ autoLaunch: v })
                  desktop?.setAutoLaunch?.(v).then(() => {
                    refresh()
                    toast(v ? '已开启开机自启动' : '已关闭开机自启动')
                  })
                }}
              />
            </Row>
            <Row icon="sparkle" iconColor="#AF52DE" label="测试提醒" desc="立刻响一次闹钟，用来确认铃声和音量是否合适">
              <button
                className="btn btn-ghost !h-7 !px-2.5 !text-[12px]"
                onClick={() => {
                  desktop?.testNotify?.()
                  toast('正在响起测试闹钟')
                }}
              >
                发送
              </button>
            </Row>
          </div>

          <SectionTitle>数据存储</SectionTitle>
          <div className="ios-card ios-list mb-5">
            <Row
              icon="folder"
              iconColor="#007AFF"
              mono
              label="SQLite 数据库"
              desc={path || '正在读取…'}
            >
              <button className="btn btn-ghost !h-7 !px-2.5 !text-[12px]" onClick={() => desktop?.openDataFolder?.()}>
                打开
              </button>
            </Row>
            <Row icon="chart" iconColor="#30B0C7" label="数据统计" desc="全部数据存在单个 .db 文件中，可直接用 SQLite 工具打开">
              <span className="num text-[12px]" style={{ color: 'var(--text2)' }}>
                {counts
                  ? `${counts.tasks} 任务 · ${counts.checkins} 打卡 · ${counts.reviews} 复盘`
                  : '—'}
              </span>
            </Row>
            <Row icon="download" iconColor="#34C759" label="导出备份" desc="JSON 便于阅读迁移，SQLite 更完整（含打卡与设置）">
              <div className="flex items-center gap-1.5">
                <button className="btn btn-ghost !h-7 !px-2.5 !text-[12px]" onClick={() => exportData('json')}>
                  JSON
                </button>
                <button className="btn btn-ghost !h-7 !px-2.5 !text-[12px]" onClick={() => exportData('sqlite')}>
                  数据库
                </button>
              </div>
            </Row>
            <Row icon="upload" iconColor="#FF9500" label="从备份导入" desc="支持 JSON 与 SQLite，将覆盖当前所有任务、计划与复盘">
              <button className="btn btn-ghost !h-7 !px-2.5 !text-[12px]" onClick={importData}>
                选择文件
              </button>
            </Row>
            <Row
              icon="sparkle"
              iconColor="#AF52DE"
              label="载入示例数据"
              desc="用一套演示计划与循环任务体验功能，会覆盖当前数据"
              onClick={() => setAskSeed(true)}
            >
              <Icon name="right" size={13} style={{ color: 'var(--text3)' }} />
            </Row>
          </div>

          <SectionTitle>危险操作</SectionTitle>
          <div className="ios-card ios-list mb-5">
            <Row
              icon="trash"
              label="清空全部数据"
              desc="删除所有任务、计划、打卡与复盘，操作不可撤销"
              danger
              onClick={() => setAskReset(true)}
            >
              <Icon name="right" size={13} style={{ color: 'var(--red)' }} />
            </Row>
          </div>

          <SectionTitle>关于我们</SectionTitle>
          <div className="ios-card mb-4">
            <div className="flex items-center gap-3.5 px-4 pb-3.5 pt-4">
              <BrandMark size={52} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                  <span className="text-[17px] font-bold tracking-[-0.01em]">日序</span>
                  <span className="num text-[10.5px]" style={{ color: 'var(--text3)', letterSpacing: '0.12em' }}>
                    RIXU
                  </span>
                  <span className="chip num !h-[18px] !px-1.5 !text-[10px]">v{info?.version || '1.5.0'}</span>
                </div>
                <div className="mt-1 text-[11.5px]" style={{ color: 'var(--text2)' }}>
                  一天一天，有条不紊
                </div>
              </div>
            </div>

            <div
              className="mx-4 rounded-[11px] px-3.5 py-3 text-[12px] leading-[1.8]"
              style={{ background: 'rgba(120,120,128,.08)', color: 'var(--text2)' }}
            >
              一个本地优先的个人计划工具：把要做的事拆成任务，把每天都要做的事设成循环，睡前花三分钟复盘。
              它不追求把日程塞满，只帮你把「今天该做什么」看清楚。
              <div className="mt-1.5">所有数据只存在这台电脑上，不联网、不上传、不需要账号。</div>
            </div>

            <div className="grid grid-cols-3 gap-2 px-4 py-3.5">
              {[
                { icon: 'repeat', label: '循环与打卡', color: '#AF52DE' },
                { icon: 'bell', label: '闹钟提醒', color: '#FF9500' },
                { icon: 'book', label: '日周复盘', color: '#34C759' }
              ].map((f) => (
                <div
                  key={f.label}
                  className="flex flex-col items-center gap-1.5 rounded-[10px] py-2.5"
                  style={{ background: 'var(--fill)' }}
                >
                  <Icon name={f.icon} size={15} style={{ color: f.color }} />
                  <span className="text-[11px]" style={{ color: 'var(--text2)' }}>
                    {f.label}
                  </span>
                </div>
              ))}
            </div>

            <div className="ios-list" style={{ borderTop: '1px solid var(--sep)' }}>
              <Row label="运行环境">
                <span className="num text-[12px]" style={{ color: 'var(--text2)' }}>
                  {info ? `Electron ${info.electron} · Node ${info.node}` : '—'}
                </span>
              </Row>
              <Row label="界面风格">
                <span className="text-[12px]" style={{ color: 'var(--text2)' }}>
                  iOS 玻璃拟态 · 本地优先
                </span>
              </Row>
              <Row label="数据存储">
                <span className="text-[12px]" style={{ color: 'var(--text2)' }}>
                  本机 SQLite · 不上云
                </span>
              </Row>
            </div>
          </div>

          <div className="text-center text-[11px] leading-relaxed" style={{ color: 'var(--text3)' }}>
            快捷键：Ctrl + N 新建任务 · Ctrl + F 搜索 · 双击任务编辑 · 关闭窗口后从托盘恢复
            <div className="mt-1.5">© 2026 日序 · 一个自制的个人项目</div>
          </div>
        </div>
      </div>

      <Confirm
        open={askSeed}
        title="载入示例数据？"
        message="会用一套演示计划、循环任务与复盘覆盖当前数据，你现在的任务会被清空。建议先导出备份。"
        confirmText="载入示例"
        danger
        onCancel={() => setAskSeed(false)}
        onConfirm={() => {
          actions.seedDemo()
          setAskSeed(false)
          refresh()
          toast('已载入示例数据')
        }}
      />

      <Confirm
        open={askReset}
        title="清空全部数据？"
        message="所有任务、计划、打卡记录与复盘都会被删除，且无法恢复。建议先导出备份。"
        confirmText="清空"
        danger
        onCancel={() => setAskReset(false)}
        onConfirm={() => {
          actions.reset()
          setAskReset(false)
          refresh()
          toast('已清空数据')
        }}
      />
    </>
  )
}
