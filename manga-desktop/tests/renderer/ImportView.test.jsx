import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import ImportView from '../../src/renderer/src/components/ImportView'
import useProjectStore from '../../src/renderer/src/store/useProjectStore'
import { act } from '@testing-library/react'

describe('ImportView', () => {
  beforeEach(() => {
    act(() => {
      useProjectStore.getState().reset()
    })
    vi.clearAllMocks()
    window.api.openFiles.mockResolvedValue([])
    window.api.createProject.mockResolvedValue({
      projectPath: '/tmp/test',
      pages: [{ id: 'page_001.png', originalPath: '/tmp/test/originals/page_001.png' }]
    })
    window.api.loadProject.mockResolvedValue(null)
  })

  it('affiche le titre et la drop zone', () => {
    render(<ImportView />)
    expect(screen.getByText('MangaTrad')).toBeInTheDocument()
    expect(screen.getByTestId('drop-zone')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('one-piece-v01')).toBeInTheDocument()
  })

  it('affiche le statut moteur', () => {
    act(() => {
      useProjectStore.getState().setEngineStatus('running')
    })
    render(<ImportView />)
    expect(screen.getByText('Moteur actif')).toBeInTheDocument()
  })

  it('ouvre le file picker au clic sur la drop zone', async () => {
    window.api.openFiles.mockResolvedValue(['/tmp/page1.png', '/tmp/page2.jpg'])
    render(<ImportView />)

    await userEvent.click(screen.getByTestId('drop-zone'))

    expect(window.api.openFiles).toHaveBeenCalled()
    await waitFor(() => {
      expect(screen.getByText('2 fichier(s) selectionne(s)')).toBeInTheDocument()
    })
  })

  it('affiche une erreur si nom vide a la creation', async () => {
    render(<ImportView />)
    await userEvent.click(screen.getByText('Creer le projet'))
    expect(screen.getByText('Nom du projet requis')).toBeInTheDocument()
  })

  it('affiche une erreur si aucun fichier a la creation', async () => {
    render(<ImportView />)
    await userEvent.type(screen.getByPlaceholderText('one-piece-v01'), 'test')
    await userEvent.click(screen.getByText('Creer le projet'))
    expect(screen.getByText('Ajoutez au moins un fichier')).toBeInTheDocument()
  })

  it('cree un projet avec nom et fichiers', async () => {
    window.api.openFiles.mockResolvedValue(['/tmp/page1.png'])
    render(<ImportView />)

    await userEvent.type(screen.getByPlaceholderText('one-piece-v01'), 'One Piece V01')
    await userEvent.click(screen.getByTestId('drop-zone'))

    await waitFor(() => {
      expect(screen.getByText('1 fichier(s) selectionne(s)')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByText('Creer le projet'))

    await waitFor(() => {
      expect(window.api.createProject).toHaveBeenCalledWith({
        name: 'one-piece-v01',
        filePaths: ['/tmp/page1.png']
      })
    })

    expect(useProjectStore.getState().view).toBe('project')
    expect(useProjectStore.getState().project.name).toBe('One Piece V01')
  })

  it('permet de charger un projet existant', async () => {
    const projectData = {
      name: 'naruto-v01',
      projectPath: '/tmp/naruto',
      sourceLang: 'EN',
      targetLang: 'FR',
      pages: [],
      currentPageIndex: 0,
      currentBubbleId: null
    }
    window.api.loadProject.mockResolvedValue(projectData)

    render(<ImportView />)
    await userEvent.click(screen.getByText('Ouvrir un projet'))

    await waitFor(() => {
      expect(useProjectStore.getState().view).toBe('project')
      expect(useProjectStore.getState().project.name).toBe('naruto-v01')
    })
  })

  it('permet de supprimer un fichier de la liste', async () => {
    window.api.openFiles.mockResolvedValue(['/tmp/page1.png', '/tmp/page2.png'])
    render(<ImportView />)

    await userEvent.click(screen.getByTestId('drop-zone'))

    await waitFor(() => {
      expect(screen.getByText('2 fichier(s) selectionne(s)')).toBeInTheDocument()
    })

    const removeButtons = screen.getAllByLabelText(/Supprimer/)
    await userEvent.click(removeButtons[0])

    expect(screen.getByText('1 fichier(s) selectionne(s)')).toBeInTheDocument()
  })
})
