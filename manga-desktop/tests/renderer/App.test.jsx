import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import App from '../../src/renderer/src/App'

describe('App', () => {
  it('affiche le titre MangaTrad', () => {
    render(<App />)
    expect(screen.getByText('MangaTrad')).toBeInTheDocument()
  })
})
