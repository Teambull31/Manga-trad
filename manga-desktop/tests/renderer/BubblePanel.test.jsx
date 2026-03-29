import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act } from '@testing-library/react'
import BubblePanel from '../../src/renderer/src/components/BubblePanel'
import useProjectStore from '../../src/renderer/src/store/useProjectStore'

vi.mock('../../src/renderer/src/api/engineApi', () => ({
  translateText: vi.fn()
}))

import { translateText } from '../../src/renderer/src/api/engineApi'

function setupProcessedPage() {
  act(() => {
    useProjectStore.getState().createProject('test', '/tmp/test', [
      { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
    ])
    useProjectStore.getState().setPageResult(0, {
      bubbles: [
        {
          box: { x: 10, y: 20, w: 100, h: 50 },
          text_en: 'Hello world',
          text_fr: 'Bonjour le monde',
          status: 'pending',
          ocr_confidence: 0.95,
          font: { size_px: 14, bold: false, color: [0, 0, 0] }
        },
        {
          box: { x: 200, y: 100, w: 80, h: 40 },
          text_en: 'Unclear...',
          text_fr: 'Pas clair...',
          status: 'needs_review',
          ocr_confidence: 0.5,
          font: { size_px: 12, bold: true, color: [255, 0, 0] }
        }
      ],
      original_b64: 'abc',
      cleaned_b64: 'def',
      translated_b64: 'ghi'
    })
  })
}

describe('BubblePanel', () => {
  beforeEach(() => {
    act(() => {
      useProjectStore.getState().reset()
    })
    vi.clearAllMocks()
  })

  it('affiche rien sans projet', () => {
    const { container } = render(<BubblePanel />)
    expect(container.innerHTML).toBe('')
  })

  it('affiche les bulles de la page courante', () => {
    setupProcessedPage()
    render(<BubblePanel />)

    expect(screen.getByText('Review des bulles')).toBeInTheDocument()
    expect(screen.getByText('Hello world')).toBeInTheDocument()
    expect(screen.getByText('Unclear...')).toBeInTheDocument()
    expect(screen.getByText('Bulle 1')).toBeInTheDocument()
    expect(screen.getByText('Bulle 2')).toBeInTheDocument()
  })

  it('affiche le badge de statut', () => {
    setupProcessedPage()
    render(<BubblePanel />)

    expect(screen.getByText('En attente')).toBeInTheDocument()
    expect(screen.getByText('A revoir')).toBeInTheDocument()
  })

  it('affiche la confiance OCR faible', () => {
    setupProcessedPage()
    render(<BubblePanel />)

    expect(screen.getByText('OCR confiance : 50%')).toBeInTheDocument()
  })

  it('permet d editer la traduction FR', async () => {
    setupProcessedPage()
    render(<BubblePanel />)

    const textareas = screen.getAllByPlaceholderText('Traduction...')
    await userEvent.clear(textareas[0])
    await userEvent.type(textareas[0], 'Salut le monde')

    const bubble = useProjectStore.getState().project.pages[0].bubbles[0]
    expect(bubble.text_fr).toBe('Salut le monde')
  })

  it('valide une bulle', async () => {
    setupProcessedPage()
    render(<BubblePanel />)

    const validateButtons = screen.getAllByText('Valider')
    await userEvent.click(validateButtons[0])

    const bubble = useProjectStore.getState().project.pages[0].bubbles[0]
    expect(bubble.status).toBe('validated')
  })

  it('valide toutes les bulles', async () => {
    setupProcessedPage()
    render(<BubblePanel />)

    await userEvent.click(screen.getByText('Valider toute la page'))

    const bubbles = useProjectStore.getState().project.pages[0].bubbles
    expect(bubbles[0].status).toBe('validated')
    expect(bubbles[1].status).toBe('validated')
  })

  it('re-traduit une bulle via DeepL', async () => {
    translateText.mockResolvedValue('Bonjour tout le monde')
    setupProcessedPage()
    render(<BubblePanel />)

    const retranslateButtons = screen.getAllByText('Re-traduire')
    await userEvent.click(retranslateButtons[0])

    await waitFor(() => {
      expect(translateText).toHaveBeenCalledWith('Hello world', 'EN', 'FR')
    })

    const bubble = useProjectStore.getState().project.pages[0].bubbles[0]
    expect(bubble.text_fr).toBe('Bonjour tout le monde')
  })

  it('affiche une erreur DeepL rate limit', async () => {
    translateText.mockRejectedValue(new Error('Engine translate error: 429 - Rate limit'))
    setupProcessedPage()
    render(<BubblePanel />)

    const retranslateButtons = screen.getAllByText('Re-traduire')
    await userEvent.click(retranslateButtons[0])

    await waitFor(() => {
      expect(screen.getByText(/rate limit/i)).toBeInTheDocument()
    })
  })

  it('affiche une erreur DeepL cle invalide', async () => {
    translateText.mockRejectedValue(new Error('Engine translate error: 403 - Forbidden'))
    setupProcessedPage()
    render(<BubblePanel />)

    const retranslateButtons = screen.getAllByText('Re-traduire')
    await userEvent.click(retranslateButtons[0])

    await waitFor(() => {
      expect(screen.getByText(/invalide/i)).toBeInTheDocument()
    })
  })
})
