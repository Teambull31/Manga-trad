import { spawn } from 'child_process'
import path from 'path'
import http from 'http'

let engineProcess = null
let enginePort = 8742

export function startEngine({ port = 8742, enginePath = null, onStatusChange = () => {} } = {}) {
  if (engineProcess) {
    onStatusChange('running', 'Engine deja demarre')
    return engineProcess
  }

  enginePort = port

  const resolvedPath = enginePath || path.resolve(__dirname, '../../..', 'manga-engine')
  const mainScript = path.join(resolvedPath, 'main.py')

  onStatusChange('starting', 'Lancement de manga-engine...')

  try {
    engineProcess = spawn('python3', [mainScript], {
      cwd: resolvedPath,
      env: {
        ...process.env,
        ENGINE_PORT: String(port),
        ENGINE_HOST: '127.0.0.1'
      },
      stdio: ['ignore', 'pipe', 'pipe']
    })

    engineProcess.stdout.on('data', (data) => {
      const msg = data.toString()
      if (msg.includes('Uvicorn running') || msg.includes('Application startup complete')) {
        onStatusChange('running', 'Engine demarre sur le port ' + port)
      }
    })

    engineProcess.stderr.on('data', (data) => {
      const msg = data.toString()
      if (msg.includes('Uvicorn running') || msg.includes('Application startup complete')) {
        onStatusChange('running', 'Engine demarre sur le port ' + port)
      }
    })

    engineProcess.on('error', (err) => {
      engineProcess = null
      onStatusChange('error', 'Erreur de lancement : ' + err.message)
    })

    engineProcess.on('close', (code) => {
      engineProcess = null
      if (code !== 0 && code !== null) {
        onStatusChange('error', 'Engine arrete avec code ' + code)
      } else {
        onStatusChange('stopped', 'Engine arrete')
      }
    })

    return engineProcess
  } catch (err) {
    engineProcess = null
    onStatusChange('error', 'Impossible de lancer le moteur : ' + err.message)
    return null
  }
}

export function stopEngine() {
  return new Promise((resolve) => {
    if (!engineProcess) {
      resolve()
      return
    }

    const proc = engineProcess
    engineProcess = null

    proc.on('close', () => {
      resolve()
    })

    proc.kill('SIGTERM')

    setTimeout(() => {
      try {
        proc.kill('SIGKILL')
      } catch {
        // Process deja mort
      }
      resolve()
    }, 5000)
  })
}

export function checkEngineStatus(port = null) {
  const p = port || enginePort
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${p}/status`, { timeout: 3000 }, (res) => {
      let body = ''
      res.on('data', (chunk) => { body += chunk })
      res.on('end', () => {
        try {
          const data = JSON.parse(body)
          resolve({ ok: data.status === 'ok', version: data.version, deepl_configured: data.deepl_configured })
        } catch {
          resolve({ ok: false })
        }
      })
    })

    req.on('error', () => {
      resolve({ ok: false })
    })

    req.on('timeout', () => {
      req.destroy()
      resolve({ ok: false })
    })
  })
}

export function isEngineRunning() {
  return engineProcess !== null && !engineProcess.killed
}

export function getEnginePort() {
  return enginePort
}

export function _resetForTests() {
  engineProcess = null
  enginePort = 8742
}
