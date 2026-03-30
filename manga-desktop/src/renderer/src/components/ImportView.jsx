import { useState, useCallback } from 'react'
import useProjectStore from '../store/useProjectStore'

const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.cbz', '.cbr', '.pdf']

function ImportView() {
  const [projectName, setProjectName] = useState('')
  const [files, setFiles] = useState([])
  const [isDragging, setIsDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const createProject = useProjectStore((s) => s.createProject)
  const loadProject = useProjectStore((s) => s.loadProject)
  const engineStatus = useProjectStore((s) => s.engineStatus)

  const filterFiles = (fileList) => {
    return Array.from(fileList).filter((f) => {
      const ext = '.' + f.name.split('.').pop().toLowerCase()
      return ACCEPTED_EXTENSIONS.includes(ext)
    })
  }

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    const dropped = filterFiles(e.dataTransfer.files)
    if (dropped.length > 0) {
      setFiles((prev) => [...prev, ...dropped])
      setError(null)
    }
  }, [])

  const handleFilePicker = async () => {
    const filePaths = await window.api.openFiles()
    if (filePaths.length > 0) {
      const fileObjects = filePaths.map((fp) => ({
        name: fp.split('/').pop().split('\\').pop(),
        path: fp
      }))
      setFiles((prev) => [...prev, ...fileObjects])
      setError(null)
    }
  }

  const handleRemoveFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index))
  }

  const handleCreate = async () => {
    if (!projectName.trim()) {
      setError('Nom du projet requis')
      return
    }
    if (files.length === 0) {
      setError('Ajoutez au moins un fichier')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const filePaths = files.map((f) => f.path)
      const result = await window.api.createProject({
        name: projectName.trim().replace(/\s+/g, '-').toLowerCase(),
        filePaths
      })

      createProject(projectName.trim(), result.projectPath, result.pages)
    } catch (err) {
      setError('Erreur creation projet : ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleLoadExisting = async () => {
    try {
      const data = await window.api.loadProject()
      if (data) {
        loadProject(data)
      }
    } catch (err) {
      setError('Erreur chargement projet : ' + err.message)
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-8">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-indigo-400 mb-2">MangaTrad</h1>
          <p className="text-slate-400">Traduction semi-automatique de manga</p>

          {/* Engine status indicator */}
          <div className="mt-4 flex items-center justify-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                engineStatus === 'running'
                  ? 'bg-green-400'
                  : engineStatus === 'starting'
                    ? 'bg-yellow-400 animate-pulse'
                    : engineStatus === 'error'
                      ? 'bg-red-400'
                      : 'bg-slate-500'
              }`}
            />
            <span className="text-sm text-slate-500">
              {engineStatus === 'running'
                ? 'Moteur actif'
                : engineStatus === 'starting'
                  ? 'Demarrage du moteur...'
                  : engineStatus === 'error'
                    ? 'Erreur moteur'
                    : 'Moteur inactif'}
            </span>
          </div>
        </div>

        {/* Project name */}
        <div className="mb-6">
          <label htmlFor="project-name" className="block text-sm font-medium text-slate-300 mb-2">
            Nom du projet
          </label>
          <input
            id="project-name"
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="one-piece-v01"
            className="w-full px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
        </div>

        {/* Drop zone */}
        <div
          data-testid="drop-zone"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-indigo-400 bg-indigo-950/30'
              : 'border-slate-600 hover:border-slate-500 bg-slate-900/50'
          }`}
          onClick={handleFilePicker}
        >
          <div className="text-slate-400 mb-2">
            <svg className="w-12 h-12 mx-auto mb-3 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <p className="text-lg">Glissez des fichiers ici ou cliquez pour choisir</p>
            <p className="text-sm text-slate-500 mt-1">JPG, PNG, CBZ, CBR, PDF</p>
          </div>
        </div>

        {/* File list */}
        {files.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-slate-400">{files.length} fichier(s) selectionne(s)</p>
            {files.map((f, i) => (
              <div
                key={i}
                className="flex items-center justify-between bg-slate-800 px-4 py-2 rounded-lg"
              >
                <span className="text-sm text-slate-300 truncate">{f.name}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRemoveFile(i)
                  }}
                  className="text-slate-500 hover:text-red-400 ml-4"
                  aria-label={`Supprimer ${f.name}`}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="mt-4 p-3 bg-red-900/30 border border-red-700 rounded-lg text-red-300 text-sm">
            {error}
          </div>
        )}

        {/* Actions */}
        <div className="mt-6 flex gap-4">
          <button
            onClick={handleCreate}
            disabled={loading}
            className="flex-1 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-medium rounded-lg transition-colors"
          >
            {loading ? 'Creation...' : 'Creer le projet'}
          </button>
          <button
            onClick={handleLoadExisting}
            className="px-6 py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 font-medium rounded-lg transition-colors"
          >
            Ouvrir un projet
          </button>
        </div>
      </div>
    </div>
  )
}

export default ImportView
