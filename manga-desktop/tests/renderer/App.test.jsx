import { render, screen } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'
import { act } from '@testing-library/react'
import App from '../../src/renderer/src/App'
import useProjectStore from '../../src/renderer/src/store/useProjectStore'

describe('App', () => {
  beforeEach(() => {
    act(() => {
      useProjectStore.getState().reset()
    })
  })

  it('affiche ImportView par defaut', () => {
    render(<App />)
    expect(screen.getByText('MangaTrad')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('one-piece-v01')).toBeInTheDocument()
  })

  it('affiche ProjectView quand un projet est charge', () => {
    act(() => {
      useProjectStore.getState().createProject('test-project', '/tmp/test', [
        { id: 'page_001.png', originalPath: '/tmp/page_001.png' }
      ])
    })

    render(<App />)
    expect(screen.getByText('test-project')).toBeInTheDocument()
  })
})
