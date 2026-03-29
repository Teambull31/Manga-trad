import { useState, useCallback, useRef } from 'react'
import useProjectStore from '../store/useProjectStore'
import { processImage, getStatus } from '../api/engineApi'

export default function useProcessing() {
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [error, setError] = useState(null)
  const cancelledRef = useRef(false)

  const setPageStatus = useProjectStore((s) => s.setPageStatus)
  const setPageResult = useProjectStore((s) => s.setPageResult)

  const processPage = useCallback(async (pageIndex) => {
    const project = useProjectStore.getState().project
    if (!project) return

    const page = project.pages[pageIndex]
    if (!page || page.status === 'processed') return

    setPageStatus(pageIndex, 'processing')

    try {
      const imageBase64 = await window.api.readImageAsBase64(page.originalPath)
      const result = await processImage(imageBase64, project.sourceLang, project.targetLang)
      setPageResult(pageIndex, result)
    } catch (err) {
      setPageStatus(pageIndex, 'error', err.message)
      throw err
    }
  }, [setPageStatus, setPageResult])

  const processAllPages = useCallback(async () => {
    const project = useProjectStore.getState().project
    if (!project) return

    setProcessing(true)
    setError(null)
    cancelledRef.current = false

    const pendingPages = project.pages
      .map((page, index) => ({ page, index }))
      .filter(({ page }) => page.status === 'pending' || page.status === 'error')

    setProgress({ current: 0, total: pendingPages.length })

    try {
      const status = await getStatus()
      if (status.status !== 'ok') {
        throw new Error('Le moteur manga-engine ne repond pas')
      }
    } catch {
      setError('Impossible de contacter le moteur. Verifiez qu il est lance.')
      setProcessing(false)
      return
    }

    let completed = 0

    for (const { index } of pendingPages) {
      if (cancelledRef.current) break

      try {
        await processPage(index)
      } catch {
        // Continuer avec la page suivante
      }
      completed++
      setProgress({ current: completed, total: pendingPages.length })
    }

    setProcessing(false)

    try {
      const updatedProject = useProjectStore.getState().project
      const projectData = useProjectStore.getState().getProjectData()
      if (updatedProject && projectData) {
        await window.api.saveProject({
          projectPath: updatedProject.projectPath,
          projectData
        })
      }
    } catch {
      // Erreur de sauvegarde non bloquante
    }
  }, [processPage])

  const cancel = useCallback(() => {
    cancelledRef.current = true
  }, [])

  return { processing, progress, error, processAllPages, processPage, cancel }
}
