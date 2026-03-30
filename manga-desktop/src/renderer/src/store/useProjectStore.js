import { create } from 'zustand'

const initialState = {
  project: null,
  view: 'import',
  engineStatus: 'stopped',
  engineMessage: '',
  settingsOpen: false,
  exportOpen: false
}

const useProjectStore = create((set, get) => ({
  ...initialState,

  setView: (view) => set({ view }),

  setEngineStatus: (engineStatus, engineMessage = '') =>
    set({ engineStatus, engineMessage }),

  openSettings: () => set({ settingsOpen: true }),
  closeSettings: () => set({ settingsOpen: false }),
  openExport: () => set({ exportOpen: true }),
  closeExport: () => set({ exportOpen: false }),

  createProject: (name, projectPath, pages) => {
    const project = {
      name,
      projectPath,
      sourceLang: 'EN',
      targetLang: 'FR',
      pages: pages.map((p) => ({
        id: p.id,
        originalPath: p.originalPath,
        status: 'pending',
        error: null,
        original_b64: null,
        cleaned_b64: null,
        translated_b64: null,
        bubbles: []
      })),
      currentPageIndex: 0,
      currentBubbleId: null
    }
    set({ project, view: 'project' })
  },

  loadProject: (projectData) => {
    set({ project: projectData, view: 'project' })
  },

  closeProject: () => set({ project: null, view: 'import' }),

  setCurrentPage: (index) => {
    const { project } = get()
    if (!project || index < 0 || index >= project.pages.length) return
    set({
      project: {
        ...project,
        currentPageIndex: index,
        currentBubbleId: null
      }
    })
  },

  setPageStatus: (pageIndex, status, error = null) => {
    const { project } = get()
    if (!project) return
    const pages = [...project.pages]
    pages[pageIndex] = { ...pages[pageIndex], status, error }
    set({ project: { ...project, pages } })
  },

  setPageResult: (pageIndex, result) => {
    const { project } = get()
    if (!project) return
    const pages = [...project.pages]
    const bubbles = result.bubbles.map((b, i) => ({
      id: `${pages[pageIndex].id}-bubble-${i}`,
      box: b.box,
      text_en: b.text_en,
      text_fr: b.text_fr,
      status: b.ocr_confidence < 0.7 ? 'needs_review' : b.status || 'pending',
      ocr_confidence: b.ocr_confidence,
      font: b.font
    }))
    pages[pageIndex] = {
      ...pages[pageIndex],
      status: 'processed',
      error: null,
      original_b64: result.original_b64,
      cleaned_b64: result.cleaned_b64,
      translated_b64: result.translated_b64,
      bubbles
    }
    set({ project: { ...project, pages } })
  },

  setCurrentBubble: (bubbleId) => {
    const { project } = get()
    if (!project) return
    set({ project: { ...project, currentBubbleId: bubbleId } })
  },

  updateBubbleTranslation: (pageIndex, bubbleId, textFr) => {
    const { project } = get()
    if (!project) return
    const pages = [...project.pages]
    const bubbles = pages[pageIndex].bubbles.map((b) =>
      b.id === bubbleId ? { ...b, text_fr: textFr } : b
    )
    pages[pageIndex] = { ...pages[pageIndex], bubbles }
    set({ project: { ...project, pages } })
  },

  validateBubble: (pageIndex, bubbleId) => {
    const { project } = get()
    if (!project) return
    const pages = [...project.pages]
    const bubbles = pages[pageIndex].bubbles.map((b) =>
      b.id === bubbleId ? { ...b, status: 'validated' } : b
    )
    pages[pageIndex] = { ...pages[pageIndex], bubbles }
    set({ project: { ...project, pages } })
  },

  validateAllBubbles: (pageIndex) => {
    const { project } = get()
    if (!project) return
    const pages = [...project.pages]
    const bubbles = pages[pageIndex].bubbles.map((b) => ({
      ...b,
      status: 'validated'
    }))
    pages[pageIndex] = { ...pages[pageIndex], bubbles }
    set({ project: { ...project, pages } })
  },

  addManualBubble: (pageIndex, box) => {
    const { project } = get()
    if (!project) return
    const pages = [...project.pages]
    const newBubble = {
      id: `${pages[pageIndex].id}-bubble-manual-${Date.now()}`,
      box,
      text_en: '',
      text_fr: '',
      status: 'needs_review',
      ocr_confidence: 0,
      font: { size_px: 14, bold: false, color: [0, 0, 0] }
    }
    pages[pageIndex] = {
      ...pages[pageIndex],
      bubbles: [...pages[pageIndex].bubbles, newBubble]
    }
    set({ project: { ...project, pages, currentBubbleId: newBubble.id } })
  },

  getProjectData: () => {
    const { project } = get()
    if (!project) return null
    return {
      name: project.name,
      projectPath: project.projectPath,
      sourceLang: project.sourceLang,
      targetLang: project.targetLang,
      pages: project.pages.map((p) => ({
        id: p.id,
        originalPath: p.originalPath,
        status: p.status,
        error: p.error,
        bubbles: p.bubbles.map((b) => ({
          id: b.id,
          box: b.box,
          text_en: b.text_en,
          text_fr: b.text_fr,
          status: b.status,
          ocr_confidence: b.ocr_confidence,
          font: b.font
        }))
      })),
      currentPageIndex: project.currentPageIndex,
      currentBubbleId: project.currentBubbleId
    }
  },

  reset: () => set(initialState)
}))

export default useProjectStore
