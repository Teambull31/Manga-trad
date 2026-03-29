import { useState, useEffect } from 'react'
import useProjectStore from '../store/useProjectStore'
import { setEnginePort } from '../api/engineApi'

function SettingsDialog() {
  const closeSettings = useProjectStore((s) => s.closeSettings)
  const [settings, setSettings] = useState({
    enginePort: 8742,
    deeplKey: '',
    defaultFont: 'animeace'
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    window.api.getSettings().then((s) => {
      setSettings(s)
    })
  }, [])

  const handleChange = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }))
    setSaved(false)
  }

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      const toSave = {
        ...settings,
        enginePort: parseInt(settings.enginePort, 10) || 8742
      }
      await window.api.saveSettings(toSave)
      setEnginePort(toSave.enginePort)
      setSaved(true)
    } catch (err) {
      setError('Erreur de sauvegarde : ' + err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      closeSettings()
    }
  }

  return (
    <div
      data-testid="settings-dialog"
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
      onClick={handleBackdropClick}
    >
      <div className="w-full max-w-md bg-slate-800 rounded-xl shadow-2xl border border-slate-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-slate-100">Parametres</h2>
          <button
            onClick={closeSettings}
            className="text-slate-400 hover:text-slate-200"
            aria-label="Fermer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-300 mb-1">Cle API DeepL</label>
          <input
            type="password"
            value={settings.deeplKey}
            onChange={(e) => handleChange('deeplKey', e.target.value)}
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx:fx"
            className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-slate-300 mb-1">Port du moteur</label>
          <input
            type="number"
            value={settings.enginePort}
            onChange={(e) => handleChange('enginePort', e.target.value)}
            min={1024}
            max={65535}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-slate-300 mb-1">Police manga par defaut</label>
          <select
            value={settings.defaultFont}
            onChange={(e) => handleChange('defaultFont', e.target.value)}
            className="w-full px-3 py-2 bg-slate-900 border border-slate-600 rounded text-sm text-slate-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          >
            <option value="animeace">Anime Ace</option>
            <option value="mangat">MangaT</option>
            <option value="system">Systeme</option>
          </select>
        </div>

        {error && (
          <div className="mb-4 p-2 bg-red-900/30 border border-red-700 rounded text-red-300 text-xs">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between">
          <span className="text-xs text-green-400">
            {saved ? 'Sauvegarde !' : ''}
          </span>
          <div className="flex gap-3">
            <button
              onClick={closeSettings}
              className="px-4 py-2 text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 rounded transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 text-white rounded transition-colors"
            >
              {saving ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SettingsDialog
