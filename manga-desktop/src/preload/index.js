import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  platform: process.platform,

  // --- Fichiers ---
  openFiles: () => ipcRenderer.invoke('file:open'),
  createProject: (opts) => ipcRenderer.invoke('file:createProject', opts),
  saveProject: (opts) => ipcRenderer.invoke('file:saveProject', opts),
  loadProject: () => ipcRenderer.invoke('file:loadProject'),
  readImageAsBase64: (imagePath) => ipcRenderer.invoke('file:readImageAsBase64', imagePath),
  exportCbz: (opts) => ipcRenderer.invoke('file:exportCbz', opts),
  exportPng: (opts) => ipcRenderer.invoke('file:exportPng', opts),
  getProjectsDir: () => ipcRenderer.invoke('file:getProjectsDir'),

  // --- Settings ---
  getSettings: () => ipcRenderer.invoke('file:getSettings'),
  saveSettings: (settings) => ipcRenderer.invoke('file:saveSettings', settings),

  // --- Dialogue ---
  showSaveDialog: (opts) => ipcRenderer.invoke('file:showSaveDialog', opts),

  // --- Engine status (main -> renderer) ---
  onEngineStatus: (callback) => {
    const handler = (_event, data) => callback(data)
    ipcRenderer.on('engine:status', handler)
    return handler
  },
  removeEngineStatusListener: (handler) => {
    ipcRenderer.removeListener('engine:status', handler)
  }
})
