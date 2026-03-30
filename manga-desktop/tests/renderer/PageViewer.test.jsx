import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'
import { act } from '@testing-library/react'
import PageViewer from '../../src/renderer/src/components/PageViewer'
import useProjectStore from '../../src/renderer/src/store/useProjectStore'

describe('PageViewer', () => {
  beforeEach(() => {
    act(() => {
      useProjectStore.getState().reset()
    })
  })

  it('affiche rien sans projet', () => {
    const { container } = render(<PageViewer />)
    expect(container.innerHTML).toBe('')
  })

  it('affiche le message en attente pour une page pending', () => {
    act(() => {
      useProjectStore.getState().createProject('test', '/tmp/test', [
        { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
      ])
    })

    render(<PageViewer />)
    expect(screen.getByText('Page en attente de traitement')).toBeInTheDocument()
    expect(screen.getByText('page_001.png')).toBeInTheDocument()
  })

  it('affiche le spinner pour une page en processing', () => {
    act(() => {
      useProjectStore.getState().createProject('test', '/tmp/test', [
        { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
      ])
      useProjectStore.getState().setPageStatus(0, 'processing')
    })

    render(<PageViewer />)
    expect(screen.getByText('Traitement en cours...')).toBeInTheDocument()
  })

  it('affiche l erreur pour une page en erreur', () => {
    act(() => {
      useProjectStore.getState().createProject('test', '/tmp/test', [
        { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
      ])
      useProjectStore.getState().setPageStatus(0, 'error', 'Moteur non disponible')
    })

    render(<PageViewer />)
    expect(screen.getByText('Erreur de traitement')).toBeInTheDocument()
    expect(screen.getByText('Moteur non disponible')).toBeInTheDocument()
  })

  it('affiche l image et les bulles pour une page processed', () => {
    act(() => {
      useProjectStore.getState().createProject('test', '/tmp/test', [
        { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
      ])
      useProjectStore.getState().setPageResult(0, {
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
            box: { x: 200, y: 100, w: 80, h: 40 },
            text_en: 'World',
            text_fr: 'Monde',
            status: 'needs_review',
            ocr_confidence: 0.5,
            font: { size_px: 12, bold: true, color: [255, 0, 0] }
          }
        ],
        original_b64: 'iVBORw0KGgo=',
        cleaned_b64: 'iVBORw0KGgo=',
        translated_b64: 'iVBORw0KGgo='
      })
    })

    render(<PageViewer />)

    const img = screen.getByAltText('Page page_001.png')
    expect(img).toBeInTheDocument()

    expect(screen.getByText('Originale')).toBeInTheDocument()
    expect(screen.getByText('Nettoyee')).toBeInTheDocument()
    expect(screen.getByText('Traduite')).toBeInTheDocument()

    expect(screen.getByText('Page 1 / 1')).toBeInTheDocument()
    expect(screen.getByText(/2 bulle\(s\)/)).toBeInTheDocument()
  })

  it('affiche le bubble overlay SVG', () => {
    act(() => {
      useProjectStore.getState().createProject('test', '/tmp/test', [
        { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
      ])
      useProjectStore.getState().setPageResult(0, {
        bubbles: [
          {
            box: { x: 10, y: 20, w: 100, h: 50 },
            text_en: 'Hello',
            text_fr: 'Bonjour',
            status: 'validated',
            ocr_confidence: 0.95,
            font: { size_px: 14, bold: false, color: [0, 0, 0] }
          }
        ],
        original_b64: 'iVBORw0KGgo=',
        cleaned_b64: 'iVBORw0KGgo=',
        translated_b64: 'iVBORw0KGgo='
      })
    })

    render(<PageViewer />)

    const img = screen.getByAltText('Page page_001.png')
    Object.defineProperty(img, 'naturalWidth', { value: 800 })
    Object.defineProperty(img, 'naturalHeight', { value: 1200 })
    fireEvent.load(img)

    const overlay = screen.getByTestId('bubble-overlay')
    expect(overlay).toBeInTheDocument()

    const bubbleId = useProjectStore.getState().project.pages[0].bubbles[0].id
    const bubbleRect = screen.getByTestId(`bubble-rect-${bubbleId}`)
    expect(bubbleRect).toBeInTheDocument()
    expect(bubbleRect).toHaveAttribute('x', '10')
    expect(bubbleRect).toHaveAttribute('y', '20')
    expect(bubbleRect).toHaveAttribute('stroke', '#4ade80')
  })
})
