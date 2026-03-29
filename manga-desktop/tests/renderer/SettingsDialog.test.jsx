import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { act } from '@testing-library/react'
import SettingsDialog from '../../src/renderer/src/components/SettingsDialog'
import useProjectStore from '../../src/renderer/src/store/useProjectStore'

describe('SettingsDialog', () => {
  beforeEach(() => {
    act(() => {
      useProjectStore.getState().reset()
      useProjectStore.getState().openSettings()
    })
    vi.clearAllMocks()
    window.api.getSettings.mockResolvedValue({
      enginePort: 8742,
      deeplKey: 'test-key-123',
      defaultFont: 'animeace'
    })
    window.api.saveSettings.mockResolvedValue(true)
  })

  it('affiche le dialog avec les settings chargees', async () => {
    render(<SettingsDialog />)

    expect(screen.getByText('Parametres')).toBeInTheDocument()
    expect(screen.getByTestId('settings-dialog')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.getByDisplayValue('test-key-123')).toBeInTheDocument()
      expect(screen.getByDisplayValue('8742')).toBeInTheDocument()
    })
  })

  it('sauvegarde les settings au clic', async () => {
    render(<SettingsDialog />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('8742')).toBeInTheDocument()
    })

    await userEvent.click(screen.getByText('Sauvegarder'))

    await waitFor(() => {
      expect(window.api.saveSettings).toHaveBeenCalledWith({
        enginePort: 8742,
        deeplKey: 'test-key-123',
        defaultFont: 'animeace'
      })
      expect(screen.getByText('Sauvegarde !')).toBeInTheDocument()
    })
  })

  it('ferme le dialog au clic sur Annuler', async () => {
    render(<SettingsDialog />)
    await userEvent.click(screen.getByText('Annuler'))
    expect(useProjectStore.getState().settingsOpen).toBe(false)
  })

  it('ferme le dialog au clic sur le backdrop', async () => {
    render(<SettingsDialog />)
    const backdrop = screen.getByTestId('settings-dialog')
    await userEvent.click(backdrop)
    expect(useProjectStore.getState().settingsOpen).toBe(false)
  })

  it('permet de modifier le port', async () => {
    render(<SettingsDialog />)

    await waitFor(() => {
      expect(screen.getByDisplayValue('8742')).toBeInTheDocument()
    })

    const portInput = screen.getByDisplayValue('8742')
    await userEvent.clear(portInput)
    await userEvent.type(portInput, '9000')

    await userEvent.click(screen.getByText('Sauvegarder'))

    await waitFor(() => {
      expect(window.api.saveSettings).toHaveBeenCalledWith(
        expect.objectContaining({ enginePort: 9000 })
      )
    })
  })
})
