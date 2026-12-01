import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { useAuth } from '../auth/useAuth'
import { useAppBranding } from './useAppBranding'
import { getAppSettings, saveAppSettings, uploadAppIcon } from './appSettingsApi'
import { contrastRatio, isFullHexColor } from '../../lib/contrast'

const DEFAULT_APP_NAME = 'Kicktipp Spielrunde'
const DEFAULT_PRIMARY_COLOR = '#0f172a'

export function AppSettingsPage() {
  const { profile } = useAuth()
  const { refresh } = useAppBranding()

  const [loading, setLoading] = useState(true)
  const [appName, setAppName] = useState(DEFAULT_APP_NAME)
  const [iconUrl, setIconUrl] = useState<string | null>(null)
  const [primaryColor, setPrimaryColor] = useState(DEFAULT_PRIMARY_COLOR)

  // Icon-Auswahl wird erst beim bestätigten Speichern tatsächlich hochgeladen
  // (uploadAppIcon überschreibt einen festen Storage-Pfad) – bis dahin nur
  // lokale Vorschau, damit ein Datei-Dialog-Abbruch/Zurücksetzen nicht schon
  // das live Icon zerstört.
  const [pendingIconFile, setPendingIconFile] = useState<File | null>(null)
  const [pendingIconPreview, setPendingIconPreview] = useState<string | null>(null)

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [confirmingSave, setConfirmingSave] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    getAppSettings()
      .then((settings) => {
        setAppName(settings.app_name)
        setIconUrl(settings.icon_url)
        setPrimaryColor(settings.primary_color)
        setError(null)
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Einstellungen konnten nicht geladen werden.'))
      .finally(() => setLoading(false))
  }, [])

  function handleIconChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Bitte eine Bilddatei auswählen (PNG, JPG, SVG, …).')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Datei zu groß (max. 2 MB).')
      return
    }
    setError(null)
    if (pendingIconPreview) URL.revokeObjectURL(pendingIconPreview)
    setPendingIconFile(file)
    setPendingIconPreview(URL.createObjectURL(file))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setConfirmingSave(true)
  }

  async function confirmSave() {
    if (!profile) return
    setSaving(true)
    setError(null)
    setInfo(null)
    try {
      const nextIconUrl = pendingIconFile ? await uploadAppIcon(pendingIconFile) : iconUrl
      await saveAppSettings({
        app_name: appName.trim() || DEFAULT_APP_NAME,
        icon_url: nextIconUrl,
        primary_color: primaryColor,
        updated_by: profile.id,
      })
      setIconUrl(nextIconUrl)
      if (pendingIconPreview) URL.revokeObjectURL(pendingIconPreview)
      setPendingIconFile(null)
      setPendingIconPreview(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      await refresh()
      setInfo('Einstellungen gespeichert.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Einstellungen konnten nicht gespeichert werden.')
    } finally {
      setSaving(false)
    }
  }

  function handleResetDefaults() {
    setAppName(DEFAULT_APP_NAME)
    setIconUrl(null)
    setPrimaryColor(DEFAULT_PRIMARY_COLOR)
    if (pendingIconPreview) URL.revokeObjectURL(pendingIconPreview)
    setPendingIconFile(null)
    setPendingIconPreview(null)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  if (loading) {
    return <p className="p-4 text-sm text-slate-500 sm:p-6">Lade...</p>
  }

  // Reiner Hinweis, kein Speicher-Blocker (siehe Kommentar unten) – daher
  // als abgeleiteter Wert bei jedem Render neu berechnet statt in einem
  // eigenen State/Effect nachgehalten.
  const primaryContrastWithWhite = isFullHexColor(primaryColor) ? contrastRatio(primaryColor, '#ffffff') : null
  const primaryLowContrast = primaryContrastWithWhite !== null && primaryContrastWithWhite < 3

  return (
    <div className="p-4 sm:p-6">
      <h1 className="mb-6 text-[1.75rem] leading-tight font-bold text-slate-900">Erscheinungsbild</h1>

      <form className="max-w-xl space-y-6 rounded-xl border border-slate-200 bg-white p-4" onSubmit={handleSubmit}>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        {info && <p className="text-sm text-emerald-700">{info}</p>}

        <div>
          <label htmlFor="app-name" className="mb-1 block text-sm font-medium text-slate-700">
            App-Name
          </label>
          <input
            id="app-name"
            required
            value={appName}
            onChange={(e) => setAppName(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-900 focus:outline-none"
          />
          <p className="mt-1 text-xs text-slate-500">
            Erscheint in der Seitenleiste, im mobilen Header, auf der Login-Seite und als Browser-Tab-Titel.
          </p>
        </div>

        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">Icon (Browser-Favicon)</span>
          <div className="flex items-center gap-3">
            <img
              src={pendingIconPreview ?? iconUrl ?? '/icon.png'}
              alt="Aktuelles Icon"
              className="h-12 w-12 rounded-lg border border-slate-200 object-contain"
            />
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleIconChange}
              disabled={saving}
              className="text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--color-primary)] file:px-3 file:py-2 file:text-sm file:font-medium file:text-white"
            />
          </div>
          {pendingIconFile && (
            <p className="mt-1 text-xs text-amber-700">Neues Icon ausgewählt – wird erst mit „Speichern" übernommen.</p>
          )}
          <p className="mt-1 text-xs text-slate-500">
            Wirkt nach dem Speichern auf das Browser-Favicon. Das separate Docker-/Unraid-Container-Icon ist davon
            nicht betroffen – das bleibt fest im Docker-Image hinterlegt und ändert sich nur mit einem neuen
            Code-Deployment.
          </p>
        </div>

        <div>
          <label htmlFor="primary-color" className="mb-1 block text-sm font-medium text-slate-700">
            Primärfarbe
          </label>
          <div className="flex items-center gap-3">
            <input
              id="primary-color"
              type="color"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="h-10 w-14 cursor-pointer rounded-lg border border-slate-300"
            />
            <input
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              pattern="^#[0-9a-fA-F]{6}$"
              placeholder="#0f172a"
              className="w-32 rounded-lg border border-slate-300 px-3 py-2 text-base focus:border-slate-900 focus:outline-none"
            />
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Wirkt auf Buttons und die aktive Menü-Hervorhebung. Überschriften/Text bleiben unverändert dunkel.
          </p>
          {primaryLowContrast && (
            <p className="mt-1 text-xs text-amber-700">
              Diese Farbe hat zu wenig Kontrast zu Weiß ({primaryContrastWithWhite!.toFixed(1)}:1, empfohlen mind.
              3:1) und kann für manche Nutzer schwer lesbar sein. Speichern ist trotzdem möglich.
            </p>
          )}
        </div>

        <div className="flex gap-2">
          <Button type="submit" disabled={saving}>
            {saving ? 'Speichert...' : 'Speichern'}
          </Button>
          <Button type="button" variant="secondary" onClick={handleResetDefaults} disabled={saving}>
            Zurücksetzen auf Standard
          </Button>
        </div>
      </form>

      {confirmingSave && (
        <ConfirmDialog
          title="Erscheinungsbild speichern?"
          message="App-Name, Icon und Primärfarbe werden sofort app-weit für alle Nutzer sichtbar."
          confirmLabel="Speichern"
          onConfirm={confirmSave}
          onClose={() => setConfirmingSave(false)}
        />
      )}
    </div>
  )
}
