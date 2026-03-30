import { useState } from 'react'
import useProjectStore from '../store/useProjectStore'

function ExportDialog() {
  const project = useProjectStore((s) => s.project)
  const closeExport = useProjectStore((s) => s.closeExport)
  const [exportType, setExportType] = useState('cbz')
  const [exporting, setExporting] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  if (!project) return null

  const processedPages = project.pages.filter((p) => p.status === 'processed')
  const pagesWithTranslation = processedPages.filter((p) => p.translated_b64)

  const handleExport = async () => {
    setExporting(true)
    setError(null)
    setResult(null)

    try {
      const exportData = {
        projectPath: project.projectPath,
        pages: project.pages
      }

      let filePath
      if (exportType === 'cbz') {
        filePath = await window.api.exportCbz(exportData)
      } else {
        filePath = await window.api.exportPng(exportData)
      }

      if (filePath) {
        setResult(filePath)
      }
    } catch (err) {
      setError('Erreur export : ' + err.message)
    } finally {
      setExporting(false)
    }
  }

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      closeExport()
    }
  }

  return (
    <div
      data-testid="export-dialog"
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
      onClick={handleBackdropClick}
    >
      <div className="w-full max-w-md bg-slate-800 rounded-xl shadow-2xl border border-slate-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-slate-100">Exporter</h2>
          <button
            onClick={closeExport}
            className="text-slate-400 hover:text-slate-200"
            aria-label="Fermer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-4 p-3 bg-slate-900 rounded-lg text-sm text-slate-400">
          <p>{processedPages.length} page(s) traitee(s) sur {project.pages.length}</p>
          <p>{pagesWithTranslation.length} page(s) avec traduction</p>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-2">Format d'export</label>
          <div className="flex gap-3">
            <button
              onClick={() => setExportType('cbz')}
              className={`flex-1 px-4 py-3 rounded-lg border text-sm transition-colors ${
                exportType === 'cbz'
                  ? 'border-indigo-500 bg-indigo-900/30 text-indigo-300'
                  : 'border-slate-600 bg-slate-900 text-slate-400 hover:border-slate-500'
              }`}
            >
              <div className="font-medium">CBZ</div>
              <div className="text-xs mt-1 opacity-70">Archive comic book</div>
            </button>
            <button
              onClick={() => setExportType('png')}
              className={`flex-1 px-4 py-3 rounded-lg border text-sm transition-colors ${
                exportType === 'png'
                  ? 'border-indigo-500 bg-indigo-900/30 text-indigo-300'
                  : 'border-slate-600 bg-slate-900 text-slate-400 hover:border-slate-500'
              }`}
            >
              <div className="font-medium">PNG</div>
              <div className="text-xs mt-1 opacity-70">Dossier d'images</div>
            </button>
          </div>
        </div>

        {result && (
          <div className="mb-4 p-2 bg-green-900/30 border border-green-700 rounded text-green-300 text-xs">
            Exporte vers : {result}
          </div>
        )}

        {error && (
          <div className="mb-4 p-2 bg-red-900/30 border border-red-700 rounded text-red-300 text-xs">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-3">
          <button
            onClick={closeExport}
            className="px-4 py-2 text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 rounded transition-colors"
          >
            Annuler
          </button>
          <button
            onClick={handleExport}
            disabled={exporting || pagesWithTranslation.length === 0}
            className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:text-slate-500 text-white rounded transition-colors"
          >
            {exporting ? 'Export...' : `Exporter en ${exportType.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ExportDialog
