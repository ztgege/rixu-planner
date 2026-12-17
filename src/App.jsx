import React, { useCallback, useEffect, useState } from 'react'
import Sidebar from './components/Sidebar'
import { WindowControls } from './components/Chrome'
import TaskSheet from './components/TaskSheet'
import PlanSheet from './components/PlanSheet'
import TodayView from './views/TodayView'
import AllTasksView from './views/AllTasksView'
import PlansView from './views/PlansView'
import PlanDetailView from './views/PlanDetailView'
import StatsView from './views/StatsView'
import SettingsView from './views/SettingsView'
import ReviewView from './views/ReviewView'
import { ToastProvider, Icon } from './components/ui'
import { useApp } from './lib/store'

function Shell() {
  const { state, actions, ready } = useApp()
  const [view, setView] = useState('today')
  const [planId, setPlanId] = useState(null)
  const [taskSheet, setTaskSheet] = useState({ open: false, task: null, defaults: {} })
  const [planSheet, setPlanSheet] = useState({ open: false, plan: null })

  /* 主题 */
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const mode = state.settings.theme || 'auto'
      const dark = mode === 'dark' || (mode === 'auto' && mq.matches)
      document.documentElement.classList.toggle('dark', dark)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [state.settings.theme])

  /* 文字大小：走窗口级缩放，文字重新光栅化保持清晰 */
  useEffect(() => {
    const scale = Number(state.settings.fontScale) || 1
    if (window.desktop?.setZoom) window.desktop.setZoom(scale)
    else document.body.style.zoom = String(scale)
  }, [state.settings.fontScale])

  const newTask = useCallback((defaults = {}) => {
    setTaskSheet({ open: true, task: null, defaults })
  }, [])

  const openTask = useCallback((task) => {
    setTaskSheet({ open: true, task, defaults: {} })
  }, [])

  const goPlan = useCallback((id) => {
    setPlanId(id)
    setView('plan')
  }, [])

  const navigate = useCallback((key) => {
    setView(key)
    if (key !== 'plan') setPlanId(null)
  }, [])

  /* 托盘：新建任务 / 今日复盘 */
  useEffect(() => {
    const d = window.desktop
    if (!d) return
    const offNew = d.onNewTask?.(() => setTaskSheet({ open: true, task: null, defaults: {} }))
    const offGoto = d.onGoto?.((key) => {
      setView(key)
      if (key !== 'plan') setPlanId(null)
    })
    const offSet = d.onSettingsChanged?.((patch) => actions.setSettings(patch))
    return () => {
      offNew && offNew()
      offGoto && offGoto()
      offSet && offSet()
    }
  }, [actions])

  /* 快捷键 */
  useEffect(() => {
    const onKey = (e) => {
      const meta = e.ctrlKey || e.metaKey
      if (meta && e.key.toLowerCase() === 'n') {
        e.preventDefault()
        if (!taskSheet.open) newTask(view === 'plan' ? { planId } : {})
      }
      if (meta && e.key.toLowerCase() === 'f' && view !== 'all') {
        e.preventDefault()
        navigate('all')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [newTask, taskSheet.open, view, planId, navigate])

  if (!ready) {
    return (
      <div className="drag flex h-full flex-col items-center justify-center gap-3">
        <div
          className="flex h-[52px] w-[52px] items-center justify-center rounded-[15px]"
          style={{
            background: 'linear-gradient(165deg, #7ed9ff 0%, #2aa7ff 26%, #0a7dff 58%, #4b4fe0 100%)',
            boxShadow:
              '0 10px 28px rgba(0,110,255,.34), inset 0 1px 0 rgba(255,255,255,.55), inset 0 -3px 8px rgba(0,0,0,.14)'
          }}
        >
          <Icon name="check" size={26} strokeWidth={3.2} style={{ color: '#fff' }} />
        </div>
        <div className="text-[12.5px] font-medium" style={{ color: 'var(--text3)' }}>
          正在读取本地数据…
        </div>
      </div>
    )
  }

  const plan = state.plans.find((p) => p.id === planId)

  return (
    <div className="flex h-full min-h-0">
      <Sidebar
        view={view}
        planId={planId}
        onNavigate={navigate}
        onOpenPlan={goPlan}
        onSettings={() => navigate('settings')}
      />

      <main className="flex min-w-0 flex-1 flex-col">
        <div className="drag flex h-[34px] shrink-0 items-center justify-end px-2.5">
          <WindowControls />
        </div>

        {view === 'today' && <TodayView onOpenTask={openTask} onNewTask={newTask} />}
        {view === 'all' && <AllTasksView onOpenTask={openTask} onNewTask={newTask} />}
        {view === 'plans' && <PlansView onOpenPlan={goPlan} onNewPlan={() => setPlanSheet({ open: true, plan: null })} />}
        {view === 'plan' && plan && (
          <PlanDetailView
            planId={planId}
            onBack={() => navigate('plans')}
            onOpenTask={openTask}
            onNewTask={newTask}
            onEditPlan={(p) => setPlanSheet({ open: true, plan: p })}
          />
        )}
        {view === 'plan' && !plan && (
          <PlansView onOpenPlan={goPlan} onNewPlan={() => setPlanSheet({ open: true, plan: null })} />
        )}
        {view === 'review' && <ReviewView />}
        {view === 'stats' && <StatsView onOpenPlan={goPlan} />}
        {view === 'settings' && <SettingsView />}
      </main>

      <TaskSheet
        open={taskSheet.open}
        task={taskSheet.task}
        defaults={taskSheet.defaults}
        onClose={() => setTaskSheet({ open: false, task: null, defaults: {} })}
      />
      <PlanSheet
        open={planSheet.open}
        plan={planSheet.plan}
        onClose={() => setPlanSheet({ open: false, plan: null })}
      />
    </div>
  )
}

export default function App() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  )
}
