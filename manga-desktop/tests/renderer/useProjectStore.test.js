import { describe, it, expect, beforeEach } from 'vitest'
import { act } from '@testing-library/react'
import useProjectStore from '../../src/renderer/src/store/useProjectStore'

describe('useProjectStore', () => {
  beforeEach(() => {
    act(() => {
      useProjectStore.getState().reset()
    })
  })

  describe('etat initial', () => {
    it('demarre sans projet, vue import, engine stopped', () => {
      const state = useProjectStore.getState()
      expect(state.project).toBeNull()
      expect(state.view).toBe('import')
      expect(state.engineStatus).toBe('stopped')
      expect(state.settingsOpen).toBe(false)
      expect(state.exportOpen).toBe(false)
    })
  })

  describe('createProject', () => {
    it('cree un projet et passe en vue project', () => {
      act(() => {
        useProjectStore.getState().createProject(
          'one-piece-v01',
          '/home/user/MangaTrad/projects/one-piece-v01',
          [
            { id: 'page_001.png', originalPath: '/tmp/page_001.png' },
            { id: 'page_002.png', originalPath: '/tmp/page_002.png' }
          ]
        )
      })

      const state = useProjectStore.getState()
      expect(state.view).toBe('project')
      expect(state.project.name).toBe('one-piece-v01')
      expect(state.project.pages).toHaveLength(2)
      expect(state.project.pages[0].status).toBe('pending')
      expect(state.project.pages[0].bubbles).toEqual([])
      expect(state.project.currentPageIndex).toBe(0)
    })
  })

  describe('setPageResult', () => {
    it('stocke les bulles avec le bon statut needs_review si confiance faible', () => {
      act(() => {
        useProjectStore.getState().createProject('test', '/tmp/test', [
          { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
        ])
      })

      const mockResult = {
        bubbles: [
          {
            box: { x: 10, y: 20, w: 100, h: 50 },
            text_en: 'Hello',
            text_fr: 'Bonjour',
            status: 'pending',
            ocr_confidence: 0.95,
            font: { size_px: 14, bold: false, color: [0, 0, 0] }
          },
          {
            box: { x: 200, y: 300, w: 80, h: 40 },
            text_en: 'Hmm...',
            text_fr: 'Hmm...',
            status: 'pending',
            ocr_confidence: 0.5,
            font: { size_px: 12, bold: true, color: [255, 0, 0] }
          }
        ],
        original_b64: 'orig',
        cleaned_b64: 'clean',
        translated_b64: 'trans'
      }

      act(() => {
        useProjectStore.getState().setPageResult(0, mockResult)
      })

      const page = useProjectStore.getState().project.pages[0]
      expect(page.status).toBe('processed')
      expect(page.bubbles).toHaveLength(2)
      expect(page.bubbles[0].status).toBe('pending')
      expect(page.bubbles[1].status).toBe('needs_review')
      expect(page.original_b64).toBe('orig')
    })
  })

  describe('updateBubbleTranslation', () => {
    it('met a jour le texte FR d une bulle', () => {
      act(() => {
        useProjectStore.getState().createProject('test', '/tmp/test', [
          { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
        ])
        useProjectStore.getState().setPageResult(0, {
          bubbles: [{
            box: { x: 0, y: 0, w: 50, h: 50 },
            text_en: 'Hi',
            text_fr: 'Salut',
            status: 'pending',
            ocr_confidence: 0.9,
            font: { size_px: 14, bold: false, color: [0, 0, 0] }
          }],
          original_b64: 'a',
          cleaned_b64: 'b',
          translated_b64: 'c'
        })
      })

      const bubbleId = useProjectStore.getState().project.pages[0].bubbles[0].id

      act(() => {
        useProjectStore.getState().updateBubbleTranslation(0, bubbleId, 'Coucou')
      })

      expect(useProjectStore.getState().project.pages[0].bubbles[0].text_fr).toBe('Coucou')
    })
  })

  describe('validateBubble / validateAllBubbles', () => {
    it('valide une bulle individuelle', () => {
      act(() => {
        useProjectStore.getState().createProject('test', '/tmp/test', [
          { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
        ])
        useProjectStore.getState().setPageResult(0, {
          bubbles: [{
            box: { x: 0, y: 0, w: 50, h: 50 },
            text_en: 'Hi',
            text_fr: 'Salut',
            status: 'pending',
            ocr_confidence: 0.9,
            font: { size_px: 14, bold: false, color: [0, 0, 0] }
          }],
          original_b64: 'a',
          cleaned_b64: 'b',
          translated_b64: 'c'
        })
      })

      const bubbleId = useProjectStore.getState().project.pages[0].bubbles[0].id

      act(() => {
        useProjectStore.getState().validateBubble(0, bubbleId)
      })

      expect(useProjectStore.getState().project.pages[0].bubbles[0].status).toBe('validated')
    })

    it('valide toutes les bulles d une page', () => {
      act(() => {
        useProjectStore.getState().createProject('test', '/tmp/test', [
          { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
        ])
        useProjectStore.getState().setPageResult(0, {
          bubbles: [
            { box: { x: 0, y: 0, w: 50, h: 50 }, text_en: 'A', text_fr: 'A-FR', status: 'pending', ocr_confidence: 0.9, font: { size_px: 14, bold: false, color: [0, 0, 0] } },
            { box: { x: 60, y: 0, w: 50, h: 50 }, text_en: 'B', text_fr: 'B-FR', status: 'needs_review', ocr_confidence: 0.5, font: { size_px: 14, bold: false, color: [0, 0, 0] } }
          ],
          original_b64: 'a',
          cleaned_b64: 'b',
          translated_b64: 'c'
        })
      })

      act(() => {
        useProjectStore.getState().validateAllBubbles(0)
      })

      const bubbles = useProjectStore.getState().project.pages[0].bubbles
      expect(bubbles[0].status).toBe('validated')
      expect(bubbles[1].status).toBe('validated')
    })
  })

  describe('addManualBubble', () => {
    it('ajoute une bulle manuelle avec statut needs_review', () => {
      act(() => {
        useProjectStore.getState().createProject('test', '/tmp/test', [
          { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
        ])
        useProjectStore.getState().setPageResult(0, {
          bubbles: [],
          original_b64: 'a',
          cleaned_b64: 'b',
          translated_b64: 'c'
        })
      })

      act(() => {
        useProjectStore.getState().addManualBubble(0, { x: 100, y: 200, w: 80, h: 40 })
      })

      const bubbles = useProjectStore.getState().project.pages[0].bubbles
      expect(bubbles).toHaveLength(1)
      expect(bubbles[0].status).toBe('needs_review')
      expect(bubbles[0].box).toEqual({ x: 100, y: 200, w: 80, h: 40 })
      expect(bubbles[0].text_en).toBe('')
      expect(bubbles[0].text_fr).toBe('')
    })
  })

  describe('navigation', () => {
    it('change de page avec setCurrentPage', () => {
      act(() => {
        useProjectStore.getState().createProject('test', '/tmp/test', [
          { id: 'page_001.png', originalPath: '/tmp/1.png' },
          { id: 'page_002.png', originalPath: '/tmp/2.png' }
        ])
      })

      act(() => {
        useProjectStore.getState().setCurrentPage(1)
      })

      expect(useProjectStore.getState().project.currentPageIndex).toBe(1)
    })

    it('ignore un index invalide', () => {
      act(() => {
        useProjectStore.getState().createProject('test', '/tmp/test', [
          { id: 'page_001.png', originalPath: '/tmp/1.png' }
        ])
      })

      act(() => {
        useProjectStore.getState().setCurrentPage(5)
      })

      expect(useProjectStore.getState().project.currentPageIndex).toBe(0)
    })
  })

  describe('engine status', () => {
    it('met a jour le statut engine', () => {
      act(() => {
        useProjectStore.getState().setEngineStatus('running', 'Port 8742')
      })

      expect(useProjectStore.getState().engineStatus).toBe('running')
      expect(useProjectStore.getState().engineMessage).toBe('Port 8742')
    })
  })

  describe('getProjectData', () => {
    it('retourne les donnees projet sans b64 pour sauvegarde', () => {
      act(() => {
        useProjectStore.getState().createProject('test', '/tmp/test', [
          { id: 'page_001.png', originalPath: '/tmp/1.png' }
        ])
        useProjectStore.getState().setPageResult(0, {
          bubbles: [{
            box: { x: 0, y: 0, w: 50, h: 50 },
            text_en: 'Hi',
            text_fr: 'Salut',
            status: 'pending',
            ocr_confidence: 0.9,
            font: { size_px: 14, bold: false, color: [0, 0, 0] }
          }],
          original_b64: 'longbase64data',
          cleaned_b64: 'longbase64data',
          translated_b64: 'longbase64data'
        })
      })

      const data = useProjectStore.getState().getProjectData()
      expect(data.name).toBe('test')
      expect(data.pages[0].original_b64).toBeUndefined()
      expect(data.pages[0].cleaned_b64).toBeUndefined()
      expect(data.pages[0].bubbles[0].text_fr).toBe('Salut')
    })
  })

  describe('dialogues', () => {
    it('ouvre et ferme les dialogues settings/export', () => {
      act(() => {
        useProjectStore.getState().openSettings()
      })
      expect(useProjectStore.getState().settingsOpen).toBe(true)

      act(() => {
        useProjectStore.getState().closeSettings()
      })
      expect(useProjectStore.getState().settingsOpen).toBe(false)

      act(() => {
        useProjectStore.getState().openExport()
      })
      expect(useProjectStore.getState().exportOpen).toBe(true)

      act(() => {
        useProjectStore.getState().closeExport()
      })
      expect(useProjectStore.getState().exportOpen).toBe(false)
    })
  })
})
