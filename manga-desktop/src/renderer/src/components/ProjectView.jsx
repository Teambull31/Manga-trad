import { useEffect } from 'react'
import useProjectStore from '../store/useProjectStore'
import useProcessing from '../hooks/useProcessing'
import PageViewer from './PageViewer'
import BubblePanel from './BubblePanel'
import SettingsDialog from './SettingsDialog'
import ExportDialog from './ExportDialog'

function ProjectView() {
  const project = useProjectStore((s) => s.project)
  const engineStatus = useProjectStore((s) => s.engineStatus)
  const setCurrentPage = useProjectStore((s) => s.setCurrentPage)
  const closeProject = useProjectStore((s) => s.closeProject)
  const openSettings = useProjectStore((s) => s.openSettings)
  const settingsOpen = useProjectStore((s) => s.settingsOpen)
  const openExport = useProjectStore((s) => s.openExport)
  const exportOpen = useProjectStore((s) => s.exportOpen)

  const { processing, progress, error, processAllPages, cancel } = useProcessing()

  useEffect(() => {
    const handler = window.api.onEngineStatus((data) => {
      useProjectStore.getState().setEngineStatus(data.status, data.message)
    })
    return () => {
      window.api.removeEngineStatusListener(handler)
    }
  }, [])

  if (!project) return null

  const pendingCount = project.pages.filter((p) => p.status === 'pending' || p.status === 'error').length
  const processedCount = project.pages.filter((p) => p.status === 'processed').length
  const validatedBubbles = project.pages.reduce(
    (sum, p) => sum + p.bubbles.filter((b) => b.status === 'validated').length,
    0
  )
  const totalBubbles = project.pages.reduce((sum, p) => sum + p.bubbles.length, 0)

  return (
    <div className="flex flex-col h-screen">
      {/* Toolbar */}
      <div className="flex items-center gap-3 px-4 py-2 bg-slate-800 border-b border-slate-700">
        <h1 className="text-lg font-bold text-indigo-400">MangaTrad</h1>
        <span className="text-sm text-slate-400">{project.name}</span>

        <div className="flex-1" />

        {/* Engine status */}
        <div className="flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full ${
              engineStatus === 'running'
                ? 'bg-green-400'
                : engineStatus === 'starting'
                  ? 'bg-yellow-400 animate-pulse'
                  : 'bg-red-400'
            }`}
          />
          <span className="text-xs text-slate-500">
            {engineStatus === 'running' ? 'Moteur' : engineStatus === 'starting' ? 'Demarrage...' : 'Hors ligne'}
          </span>
        </div>

        {/* Progress bar pendant le batch */}
        {processing && (
          <div className="flex items-center gap-2">
            <div className="w-32 h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 transition-all"
                style={{ width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 0}%` }}
              />
            </div>
            <span className="text-xs text-slate-400">
              {progress.current}/{progress.total}
            </span>
            <button onClick={cancel} className="text-xs text-red-400 hover:text-red-300">
              Annuler
            </button>
          </div>
        )}

        {/* Actions */}
        {!processing && (
          <button
            onClick={processAllPages}
            disabled={pendingCount === 0 || engineStatus !== 'running'}
            className="px-3 py-1.5 text-sm bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded transition-colors"
          >
            Traduire ({pendingCount} page{pendingCount > 1 ? 's' : ''})
          </button>
        )}

        <button
          onClick={openExport}
          disabled={processedCount === 0}
          className="px-3 py-1.5 text-sm bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600 text-slate-300 rounded transition-colors"
        >
          Exporter
        </button>

        <button
          onClick={openSettings}
          className="px-3 py-1.5 text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 rounded transition-colors"
          aria-label="Parametres"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>

        <button
          onClick={closeProject}
          className="px-3 py-1.5 text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 rounded transition-colors"
        >
          Fermer
        </button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="px-4 py-2 bg-red-900/30 border-b border-red-700 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Stats bar */}
      <div className="flex items-center gap-4 px-4 py-1.5 bg-slate-850 border-b border-slate-700 text-xs text-slate-500">
        <span>{project.pages.length} pages</span>
        <span>{processedCount} traitee(s)</span>
        <span>{validatedBubbles}/{totalBubbles} bulles validees</span>
        <span>{project.sourceLang} -&gt; {project.targetLang}</span>
      </div>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Page list */}
        <div className="w-48 bg-slate-800 border-r border-slate-700 overflow-y-auto">
          {project.pages.map((page, index) => {
            const isActive = index === project.currentPageIndex
            const statusIcon =
              page.status === 'processed' ? (
                <span className="w-2 h-2 rounded-full bg-green-400" />
              ) : page.status === 'processing' ? (
                <span className="w-2 h-2 rounded-full bg-yellow-400 animate-pulse" />
              ) : page.status === 'error' ? (
                <span className="w-2 h-2 rounded-full bg-red-400" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-slate-600" />
              )

            return (
              <button
                key={page.id}
                onClick={() => setCurrentPage(index)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-left text-sm transition-colors ${
                  isActive
                    ? 'bg-indigo-900/40 text-indigo-300 border-r-2 border-indigo-400'
                    : 'text-slate-400 hover:bg-slate-750 hover:text-slate-300'
                }`}
              >
                {statusIcon}
                <span className="truncate">{page.id}</span>
              </button>
            )
          })}
        </div>

        <PageViewer />
        <BubblePanel />
      </div>

      {settingsOpen && <SettingsDialog />}
      {exportOpen && <ExportDialog />}
    </div>
  )
}

export default ProjectView
