import { useState } from 'react'
import useProjectStore from '../store/useProjectStore'
import { translateText } from '../api/engineApi'

const STATUS_BADGE = {
  validated: { label: 'Valide', className: 'bg-green-900 text-green-300' },
  needs_review: { label: 'A revoir', className: 'bg-orange-900 text-orange-300' },
  pending: { label: 'En attente', className: 'bg-slate-700 text-slate-300' }
}

function BubblePanel() {
  const project = useProjectStore((s) => s.project)
  const updateBubbleTranslation = useProjectStore((s) => s.updateBubbleTranslation)
  const validateBubble = useProjectStore((s) => s.validateBubble)
  const validateAllBubbles = useProjectStore((s) => s.validateAllBubbles)
  const setCurrentBubble = useProjectStore((s) => s.setCurrentBubble)
  const [retranslating, setRetranslating] = useState(null)
  const [retranslateError, setRetranslateError] = useState(null)

  if (!project) return null

  const currentPage = project.pages[project.currentPageIndex]
  if (!currentPage || currentPage.status !== 'processed') return null

  const handleTranslationChange = (bubbleId, value) => {
    updateBubbleTranslation(project.currentPageIndex, bubbleId, value)
  }

  const handleValidate = (bubbleId) => {
    validateBubble(project.currentPageIndex, bubbleId)
  }

  const handleValidateAll = () => {
    validateAllBubbles(project.currentPageIndex)
  }

  const handleRetranslate = async (bubble) => {
    if (!bubble.text_en) return
    setRetranslating(bubble.id)
    setRetranslateError(null)
    try {
      const newText = await translateText(
        bubble.text_en,
        project.sourceLang,
        project.targetLang
      )
      updateBubbleTranslation(project.currentPageIndex, bubble.id, newText)
    } catch (err) {
      if (err.message.includes('429')) {
        setRetranslateError('DeepL rate limit atteint. Reessayez dans quelques secondes.')
      } else if (err.message.includes('403')) {
        setRetranslateError('Cle DeepL invalide. Verifiez vos parametres.')
      } else {
        setRetranslateError('Erreur de traduction : ' + err.message)
      }
    } finally {
      setRetranslating(null)
    }
  }

  return (
    <div className="w-80 bg-slate-800 border-l border-slate-700 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
        <h2 className="text-sm font-semibold text-slate-200">Review des bulles</h2>
        <button
          onClick={handleValidateAll}
          className="px-3 py-1 text-xs bg-green-700 hover:bg-green-600 text-white rounded transition-colors"
        >
          Valider toute la page
        </button>
      </div>

      {/* Retranslate error */}
      {retranslateError && (
        <div className="mx-4 mt-2 p-2 bg-red-900/30 border border-red-700 rounded text-red-300 text-xs">
          {retranslateError}
        </div>
      )}

      {/* Liste des bulles */}
      <div className="flex-1 overflow-y-auto">
        {currentPage.bubbles.length === 0 && (
          <div className="p-4 text-slate-500 text-sm text-center">
            Aucune bulle detectee
          </div>
        )}

        {currentPage.bubbles.map((bubble, index) => {
          const badge = STATUS_BADGE[bubble.status] || STATUS_BADGE.pending
          const isSelected = bubble.id === project.currentBubbleId

          return (
            <div
              key={bubble.id}
              data-testid={`bubble-panel-${bubble.id}`}
              className={`border-b border-slate-700 p-3 cursor-pointer transition-colors ${
                isSelected ? 'bg-slate-750 ring-1 ring-indigo-500' : 'hover:bg-slate-750'
              }`}
              onClick={() => setCurrentBubble(bubble.id)}
            >
              {/* Header de bulle */}
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-slate-400">Bulle {index + 1}</span>
                <span className={`text-xs px-2 py-0.5 rounded ${badge.className}`}>
                  {badge.label}
                </span>
              </div>

              {/* Confiance OCR */}
              {bubble.ocr_confidence < 0.7 && (
                <div className="text-xs text-orange-400 mb-2">
                  OCR confiance : {Math.round(bubble.ocr_confidence * 100)}%
                </div>
              )}

              {/* Texte EN (lecture seule) */}
              <div className="mb-2">
                <label className="text-xs text-slate-500 block mb-1">EN (original)</label>
                <div className="px-3 py-2 bg-slate-900 rounded text-sm text-slate-300 min-h-[2rem]">
                  {bubble.text_en || <span className="text-slate-600 italic">Pas de texte</span>}
                </div>
              </div>

              {/* Texte FR (editable) */}
              <div className="mb-2">
                <label className="text-xs text-slate-500 block mb-1">FR (traduction)</label>
                <textarea
                  value={bubble.text_fr}
                  onChange={(e) => handleTranslationChange(bubble.id, e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded text-sm text-slate-100 resize-y focus:outline-none focus:ring-1 focus:ring-indigo-500"
                  placeholder="Traduction..."
                />
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleRetranslate(bubble)
                  }}
                  disabled={retranslating === bubble.id || !bubble.text_en}
                  className="flex-1 px-2 py-1 text-xs bg-slate-700 hover:bg-slate-600 disabled:bg-slate-800 disabled:text-slate-600 text-slate-300 rounded transition-colors"
                >
                  {retranslating === bubble.id ? 'Traduction...' : 'Re-traduire'}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleValidate(bubble.id)
                  }}
                  disabled={bubble.status === 'validated'}
                  className="flex-1 px-2 py-1 text-xs bg-green-800 hover:bg-green-700 disabled:bg-slate-800 disabled:text-slate-600 text-green-100 rounded transition-colors"
                >
                  Valider
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default BubblePanel
