import { app, BrowserWindow } from 'electron'
import path from 'path'
import fs from 'fs'
import os from 'os'
import { startEngine, stopEngine, checkEngineStatus } from './engineManager.js'
import { registerFileHandlers } from './fileHandler.js'

let mainWindow = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    title: 'MangaTrad',
    backgroundColor: '#0b1120',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function sendEngineStatus(status, message) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('engine:status', { status, message })
  }
}

async function initEngine() {
  const settingsPath = path.join(os.homedir(), 'MangaTrad', 'settings.json')
  let port = 8742
  try {
    if (fs.existsSync(settingsPath)) {
      const settings = JSON.parse(fs.readFileSync(settingsPath, 'utf-8'))
      port = settings.enginePort || 8742
    }
  } catch {
    // Utiliser le port par defaut
  }

  const existing = await checkEngineStatus(port)
  if (existing.ok) {
    sendEngineStatus('running', `Engine deja actif v${existing.version}`)
    return
  }

  const enginePath = path.resolve(__dirname, '../../..', 'manga-engine')
  startEngine({
    port,
    enginePath,
    onStatusChange: (status, message) => {
      sendEngineStatus(status, message)
    }
  })
}

app.whenReady().then(() => {
  registerFileHandlers()
  createWindow()
  initEngine()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', async () => {
  await stopEngine()
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', async () => {
  await stopEngine()
})
