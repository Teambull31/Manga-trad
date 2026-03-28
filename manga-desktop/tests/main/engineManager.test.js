import { describe, it, expect, vi, beforeEach } from 'vitest'
import { EventEmitter } from 'events'
import path from 'path'

let mockProcess

function createMockProcess() {
  const proc = new EventEmitter()
  proc.stdout = new EventEmitter()
  proc.stderr = new EventEmitter()
  proc.killed = false
  proc.kill = vi.fn((signal) => {
    proc.killed = true
    proc.emit('close', signal === 'SIGKILL' ? 1 : 0)
  })
  return proc
}

mockProcess = createMockProcess()

const { spawnMock, httpGetMock } = vi.hoisted(() => {
  return {
    spawnMock: vi.fn(),
    httpGetMock: vi.fn()
  }
})

vi.mock('child_process', () => {
  return {
    default: { spawn: spawnMock },
    spawn: spawnMock
  }
})

vi.mock('http', () => {
  return {
    default: { get: httpGetMock },
    get: httpGetMock
  }
})

const { startEngine, stopEngine, checkEngineStatus, isEngineRunning, getEnginePort, _resetForTests } = await import('../../src/main/engineManager.js')

describe('engineManager', () => {
  beforeEach(() => {
    _resetForTests()
    mockProcess = createMockProcess()
    spawnMock.mockClear()
    spawnMock.mockReturnValue(mockProcess)
    httpGetMock.mockClear()
  })

  describe('startEngine', () => {
    it('lance python3 avec le bon script et le port', () => {
      const onStatusChange = vi.fn()
      startEngine({ port: 9000, enginePath: '/tmp/manga-engine', onStatusChange })

      expect(spawnMock).toHaveBeenCalledWith(
        'python3',
        ['/tmp/manga-engine/main.py'],
        expect.objectContaining({
          cwd: '/tmp/manga-engine',
          env: expect.objectContaining({
            ENGINE_PORT: '9000',
            ENGINE_HOST: '127.0.0.1'
          })
        })
      )
      expect(onStatusChange).toHaveBeenCalledWith('starting', expect.any(String))
    })

    it('detecte le demarrage via stderr (uvicorn)', () => {
      const onStatusChange = vi.fn()
      startEngine({ port: 8742, enginePath: '/tmp/manga-engine', onStatusChange })

      mockProcess.stderr.emit('data', Buffer.from('Uvicorn running on http://127.0.0.1:8742'))

      expect(onStatusChange).toHaveBeenCalledWith('running', expect.stringContaining('8742'))
    })

    it('signale une erreur si le process echoue', () => {
      const onStatusChange = vi.fn()
      startEngine({ port: 8742, enginePath: '/tmp/manga-engine', onStatusChange })

      mockProcess.emit('error', new Error('ENOENT'))

      expect(onStatusChange).toHaveBeenCalledWith('error', expect.stringContaining('ENOENT'))
    })
  })

  describe('stopEngine', () => {
    it('envoie SIGTERM au process', async () => {
      startEngine({ port: 8742, enginePath: '/tmp/manga-engine' })
      await stopEngine()

      expect(mockProcess.kill).toHaveBeenCalledWith('SIGTERM')
    })

    it('resolve immediatement si pas de process', async () => {
      await expect(stopEngine()).resolves.toBeUndefined()
    })
  })

  describe('checkEngineStatus', () => {
    it('retourne ok:true quand le moteur repond', async () => {
      const mockRes = new EventEmitter()
      httpGetMock.mockImplementation((url, opts, cb) => {
        cb(mockRes)
        mockRes.emit('data', JSON.stringify({ status: 'ok', version: '1.0.0', deepl_configured: true }))
        mockRes.emit('end')
        return { on: vi.fn(), destroy: vi.fn() }
      })

      const result = await checkEngineStatus(8742)
      expect(result).toEqual({ ok: true, version: '1.0.0', deepl_configured: true })
    })

    it('retourne ok:false sur erreur reseau', async () => {
      httpGetMock.mockImplementation(() => {
        const req = new EventEmitter()
        req.destroy = vi.fn()
        setTimeout(() => req.emit('error', new Error('ECONNREFUSED')), 0)
        return req
      })

      const result = await checkEngineStatus(8742)
      expect(result).toEqual({ ok: false })
    })
  })

  describe('getEnginePort', () => {
    it('retourne le port par defaut', () => {
      expect(getEnginePort()).toBe(8742)
    })
  })
})
