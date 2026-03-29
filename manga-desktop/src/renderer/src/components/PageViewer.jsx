import { useState, useRef } from 'react'
import useProjectStore from '../store/useProjectStore'
import BubbleOverlay from './BubbleOverlay'

function PageViewer() {
  const project = useProjectStore((s) => s.project)
  const setCurrentBubble = useProjectStore((s) => s.setCurrentBubble)
  const addManualBubble = useProjectStore((s) => s.addManualBubble)
  const [displayMode, setDisplayMode] = useState('translated')
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 })
  const imgRef = useRef(null)

  if (!project) return null

  const currentPage = project.pages[project.currentPageIndex]
  if (!currentPage) return null

  const getImageSrc = () => {
    if (currentPage.status !== 'processed') return null
    switch (displayMode) {
      case 'original':
        return currentPage.original_b64 ? `data:image/png;base64,${currentPage.original_b64}` : null
      case 'cleaned':
        return currentPage.cleaned_b64 ? `data:image/png;base64,${currentPage.cleaned_b64}` : null
      case 'translated':
        return currentPage.translated_b64 ? `data:image/png;base64,${currentPage.translated_b64}` : null
      default:
        return null
    }
  }

  const imageSrc = getImageSrc()

  const handleImageLoad = (e) => {
    setImageDimensions({
      width: e.target.naturalWidth,
      height: e.target.naturalHeight
    })
  }

  const handleBubbleClick = (bubbleId) => {
    setCurrentBubble(bubbleId)
  }

  const handleAddBubble = (box) => {
    addManualBubble(project.currentPageIndex, box)
  }

  return (
    <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden">
      {/* Toolbar mode d'affichage */}
      {currentPage.status === 'processed' && (
        <div className="flex items-center gap-2 px-4 py-2 bg-slate-800 border-b border-slate-700">
          {['original', 'cleaned', 'translated'].map((mode) => (
            <button
              key={mode}
              onClick={() => setDisplayMode(mode)}
              className={`px-3 py-1 text-sm rounded ${
                displayMode === mode
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              {mode === 'original' ? 'Originale' : mode === 'cleaned' ? 'Nettoyee' : 'Traduite'}
            </button>
          ))}
          <span className="ml-auto text-xs text-slate-500">
            Shift+Glisser pour ajouter une bulle
          </span>
        </div>
      )}

      {/* Zone d'image */}
      <div className="flex-1 flex items-center justify-center overflow-auto p-4">
        {currentPage.status === 'pending' && (
          <div className="text-slate-500 text-center">
            <p className="text-lg">Page en attente de traitement</p>
            <p className="text-sm mt-1">{currentPage.id}</p>
          </div>
        )}

        {currentPage.status === 'processing' && (
          <div className="text-slate-400 text-center">
            <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p>Traitement en cours...</p>
          </div>
        )}

        {currentPage.status === 'error' && (
          <div className="text-red-400 text-center">
            <p className="text-lg">Erreur de traitement</p>
            <p className="text-sm mt-1">{currentPage.error}</p>
          </div>
        )}

        {currentPage.status === 'processed' && imageSrc && (
          <div className="relative inline-block max-w-full max-h-full">
            <img
              ref={imgRef}
              src={imageSrc}
              alt={`Page ${currentPage.id}`}
              className="max-w-full max-h-[calc(100vh-200px)] object-contain"
              onLoad={handleImageLoad}
              draggable={false}
            />
            {imageDimensions.width > 0 && (
              <BubbleOverlay
                bubbles={currentPage.bubbles}
                selectedBubbleId={project.currentBubbleId}
                onBubbleClick={handleBubbleClick}
                onAddBubble={handleAddBubble}
                imageWidth={imageDimensions.width}
                imageHeight={imageDimensions.height}
              />
            )}
          </div>
        )}
      </div>

      {/* Barre de statut */}
      <div className="flex items-center justify-between px-4 py-1 bg-slate-800 border-t border-slate-700 text-xs text-slate-500">
        <span>
          Page {project.currentPageIndex + 1} / {project.pages.length}
        </span>
        {currentPage.status === 'processed' && (
          <span>
            {currentPage.bubbles.length} bulle(s) -
            {' '}{currentPage.bubbles.filter((b) => b.status === 'validated').length} validee(s),
            {' '}{currentPage.bubbles.filter((b) => b.status === 'needs_review').length} a revoir
          </span>
        )}
      </div>
    </div>
  )
}

export default PageViewer
