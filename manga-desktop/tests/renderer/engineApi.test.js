import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getStatus, processImage, translateText, setEnginePort } from '../../src/renderer/src/api/engineApi'

describe('engineApi', () => {
  beforeEach(() => {
    setEnginePort(8742)
    global.fetch = vi.fn()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('getStatus', () => {
    it('retourne le statut du moteur', async () => {
      const mockData = { status: 'ok', version: '1.0.0', deepl_configured: true }
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockData)
      })

      const result = await getStatus()

      expect(global.fetch).toHaveBeenCalledWith(
        'http://127.0.0.1:8742/status',
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      )
      expect(result).toEqual(mockData)
    })

    it('throw sur erreur HTTP', async () => {
      global.fetch.mockResolvedValue({ ok: false, status: 500 })

      await expect(getStatus()).rejects.toThrow('Engine status error: 500')
    })

    it('utilise le port configure', async () => {
      setEnginePort(9999)
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ status: 'ok' })
      })

      await getStatus()

      expect(global.fetch).toHaveBeenCalledWith(
        'http://127.0.0.1:9999/status',
        expect.anything()
      )
    })
  })

  describe('processImage', () => {
    it('envoie l image en base64 et retourne les bulles', async () => {
      const mockResponse = {
        bubbles: [
          {
            box: { x: 10, y: 20, w: 100, h: 50 },
            text_en: 'Hello',
            text_fr: 'Bonjour',
            status: 'pending',
            ocr_confidence: 0.95,
            font: { size_px: 14, bold: false, color: [0, 0, 0] }
          }
        ],
        original_b64: 'abc123',
        cleaned_b64: 'def456',
        translated_b64: 'ghi789'
      }
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(mockResponse)
      })

      const result = await processImage('base64data', 'EN', 'FR')

      expect(global.fetch).toHaveBeenCalledWith(
        'http://127.0.0.1:8742/process',
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            image_b64: 'base64data',
            source_lang: 'EN',
            target_lang: 'FR'
          })
        })
      )
      expect(result.bubbles).toHaveLength(1)
      expect(result.bubbles[0].text_fr).toBe('Bonjour')
    })

    it('throw avec detail sur erreur HTTP', async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 422,
        text: () => Promise.resolve('Image invalide')
      })

      await expect(processImage('baddata')).rejects.toThrow('Engine process error: 422 - Image invalide')
    })
  })

  describe('translateText', () => {
    it('envoie le texte et retourne la traduction', async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ text_fr: 'Bonjour le monde' })
      })

      const result = await translateText('Hello world', 'EN', 'FR')

      expect(global.fetch).toHaveBeenCalledWith(
        'http://127.0.0.1:8742/translate',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({
            text: 'Hello world',
            source_lang: 'EN',
            target_lang: 'FR'
          })
        })
      )
      expect(result).toBe('Bonjour le monde')
    })

    it('throw sur erreur HTTP', async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        status: 429,
        text: () => Promise.resolve('Rate limit')
      })

      await expect(translateText('test')).rejects.toThrow('Engine translate error: 429 - Rate limit')
    })
  })
})
