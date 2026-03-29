import '@testing-library/jest-dom/vitest'

window.api = {
  platform: 'linux',
  openFiles: vi.fn(),
  createProject: vi.fn(),
  saveProject: vi.fn(),
  loadProject: vi.fn(),
  readImageAsBase64: vi.fn(),
  exportCbz: vi.fn(),
  exportPng: vi.fn(),
  getSettings: vi.fn().mockResolvedValue({ enginePort: 8742, deeplKey: '', defaultFont: 'animeace' }),
  saveSettings: vi.fn(),
  getProjectsDir: vi.fn().mockResolvedValue('/home/user/MangaTrad/projects'),
  showSaveDialog: vi.fn(),
  onEngineStatus: vi.fn(),
  removeEngineStatusListener: vi.fn()
}
