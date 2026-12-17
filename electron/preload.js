const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('desktop', {
  isElectron: true,

  /* 数据 */
  loadData: () => ipcRenderer.invoke('data:load'),
  saveData: (data) => ipcRenderer.invoke('data:save', data),
  dataPath: () => ipcRenderer.invoke('data:path'),
  dataStats: () => ipcRenderer.invoke('data:stats'),
  openDataFolder: () => ipcRenderer.invoke('data:openFolder'),
  exportData: (data, format) => ipcRenderer.invoke('data:export', data, format),
  importData: () => ipcRenderer.invoke('data:import'),

  /* 应用能力 */
  info: () => ipcRenderer.invoke('app:info'),
  sync: (payload) => ipcRenderer.invoke('app:sync', payload),
  setAutoLaunch: (on) => ipcRenderer.invoke('app:setAutoLaunch', on),
  setZoom: (scale) => ipcRenderer.invoke('app:setZoom', scale),
  testNotify: () => ipcRenderer.invoke('app:notifyTest'),
  quit: () => ipcRenderer.send('app:quit'),

  /* 窗口 */
  minimize: () => ipcRenderer.send('win:minimize'),
  maximize: () => ipcRenderer.send('win:maximize'),
  close: () => ipcRenderer.send('win:close'),
  onWindowState: (cb) => {
    const handler = (_e, s) => cb(s)
    ipcRenderer.on('win:state', handler)
    return () => ipcRenderer.removeListener('win:state', handler)
  },

  /* 提醒 */
  pickSound: () => ipcRenderer.invoke('app:pickSound'),
  reminderInit: () => ipcRenderer.invoke('reminder:init'),
  reminderAction: (payload) => ipcRenderer.send('reminder:action', payload),
  reminderSize: (height) => ipcRenderer.send('reminder:size', height),
  onReminderUpdate: (cb) => {
    const handler = (_e, data) => cb(data)
    ipcRenderer.on('reminder:update', handler)
    return () => ipcRenderer.removeListener('reminder:update', handler)
  },
  onReminderComplete: (cb) => {
    const handler = (_e, id) => cb(id)
    ipcRenderer.on('reminder:complete', handler)
    return () => ipcRenderer.removeListener('reminder:complete', handler)
  },

  /* 主进程 → 界面 */
  onNewTask: (cb) => {
    const handler = () => cb()
    ipcRenderer.on('app:new-task', handler)
    return () => ipcRenderer.removeListener('app:new-task', handler)
  },
  onGoto: (cb) => {
    const handler = (_e, key) => cb(key)
    ipcRenderer.on('app:goto', handler)
    return () => ipcRenderer.removeListener('app:goto', handler)
  },
  onSettingsChanged: (cb) => {
    const handler = (_e, patch) => cb(patch)
    ipcRenderer.on('app:settings-changed', handler)
    return () => ipcRenderer.removeListener('app:settings-changed', handler)
  }
})
