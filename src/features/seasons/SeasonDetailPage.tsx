import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../components/ui/Button'
import { Badge } from '../../components/ui/Badge'
import { CollapsibleSection } from '../../components/ui/CollapsibleSection'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { SearchInput } from '../../components/ui/SearchInput'
import { currencyFormatter, formatGermanDate } from '../../lib/format'
import { centsToEuros, type Cents } from '../../lib/money'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../auth/useAuth'
import { listPlayers } from '../players/playersApi'
import { listPlayerProfileLinks } from '../players/playerProfileLinksApi'
import { SeasonForm } from './SeasonForm'
import { SEASON_STATUS_LABELS, SEASON_STATUS_TONE, isSeasonLocked } from './seasonStatus'
import { MatchdayForm } from './MatchdayForm'
import { DeleteSeasonDialog } from './DeleteSeasonDialog'
import { CopySeasonDialog } from './CopySeasonDialog'
import { ImportSpieltageDialog } from './ImportSpieltageDialog'
import { SeasonParticipantsSection } from './SeasonParticipantsSection'
import { PlacementHistorySection } from './PlacementHistorySection'
import { PayoutRulesEditor } from '../payouts/PayoutRulesEditor'
import { copySeason, deleteSeason, getSeason, setGesamtwertungStatus, setSeasonStatus, updateSeason } from './seasonsApi'
import { createMatchday, deleteMatchday, listMatchdays, updateMatchday } from './matchdaysApi'
import {
  addSeasonParticipant,
  listSeasonParticipants,
  removeSeasonParticipant,
  updateSeasonParticipant,
} from './seasonParticipantsApi'
import { bulkAddMatchdayEntries } from './matchdayEntriesApi'
import { listSeasonPayouts, listSeasonRankings } from '../rankings/seasonRankingsApi'
import { listMatchdayRankingsForMatchdays } from '../rankings/matchdayRankingsApi'
import { listSeasonTransactions } from '../balances/balancesApi'
import type {
  Matchday,
  MatchdayRanking,
  Player,
  PlayerProfileLink,
  Season,
  SeasonParticipant,
  SeasonRanking,
  SeasonStatus,
  Transaction,
} from '../../types/database'

// Global (nicht pro Saison) gemerkt – wer einen Spieler als Favorit
// markiert, will dessen Platzierungen/Gewinne meist über alle Saisons
// hinweg als Standard sehen, nicht nur in der Saison, in der markiert wurde.
const FAVORITE_PLAYER_STORAGE_KEY = 'kicktipp_favorite_player_id'

const SEASON_STATUS_MESSAGES: Record<SeasonStatus, string> = {
  entwurf:
    'Die Saison wird als Entwurf markiert und ist für normale Nutzer nicht mehr sichtbar (auch nicht für bereits eingetragene Teilnehmer).',
  aktiv: 'Die Saison wird veröffentlicht und ist für ihre Teilnehmer ab sofort sichtbar.',
  abgeschlossen: 'Die Saison wird als abgeschlossen markiert. Sie bleibt für ihre Teilnehmer weiterhin einsehbar.',
  archiviert:
    'Die Saison wird archiviert und ist für normale Nutzer nicht mehr sichtbar (auch nicht für bereits eingetragene Teilnehmer). Eigene Kontostände/Buchungen aus dieser Saison bleiben für Teilnehmer trotzdem korrekt in ihrer Gesamtübersicht enthalten.',
}

export function SeasonDetailPage() {
  const { seasonId } = useParams<{ seasonId: string }>()
  const navigate = useNavigate()
  const { profile, can } = useAuth()
  const canManageSeason = can('seasons.manage')
  const canManageParticipants = can('participants.manage')
  const canManagePayouts = can('payouts.manage')
  const canManageMatchdays = can('matchdays.manage')

  const [season, setSeason] = useState<Season | null>(null)
  const [matchdays, setMatchdays] = useState<Matchday[]>([])
  const [participants, setParticipants] = useState<SeasonParticipant[]>([])
  const [players, setPlayers] = useState<Player[]>([])
  const [rankings, setRankings] = useState<SeasonRanking[]>([])
  const [payouts, setPayouts] = useState<Transaction[]>([])
  const [matchdayRankings, setMatchdayRankings] = useState<MatchdayRanking[]>([])
  const [seasonTransactions, setSeasonTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showSeasonForm, setShowSeasonForm] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [showCopyDialog, setShowCopyDialog] = useState(false)
  const [showImportSpieltageDialog, setShowImportSpieltageDialog] = useState(false)
  const [editingMatchday, setEditingMatchday] = useState<Matchday | undefined>(undefined)
  const [showMatchdayForm, setShowMatchdayForm] = useState(false)
  const [statusFilter, setStatusFilter] = useState<'abgerechnet' | 'offen' | 'alle'>('abgerechnet')
  const [sortOrder, setSortOrder] = useState<'neueste' | 'aelteste'>('neueste')
  const [matchdaySearch, setMatchdaySearch] = useState('')
  const [favoritePlayerId, setFavoritePlayerId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(FAVORITE_PLAYER_STORAGE_KEY)
    } catch {
      return null
    }
  })
  const [selectedPlayerId, setSelectedPlayerId] = useState('')
  const [profileLinks, setProfileLinks] = useState<PlayerProfileLink[]>([])
  const [bulkPopulating, setBulkPopulating] = useState(false)
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string
    message: string
    confirmLabel?: string
    danger?: boolean
    onConfirm: () => void
  } | null>(null)

  const reload = useCallback(async () => {
    if (!seasonId) return
    setLoading(true)
    try {
      const [seasonData, matchdayData, participantData, playerData, rankingData, payoutData, transactionData, linkData] =
        await Promise.all([
          getSeason(seasonId),
          listMatchdays(seasonId),
          listSeasonParticipants(seasonId),
          listPlayers(),
          listSeasonRankings(seasonId),
          listSeasonPayouts(seasonId),
          listSeasonTransactions(seasonId),
          listPlayerProfileLinks(),
        ])
      const matchdayRankingData = await listMatchdayRankingsForMatchdays(matchdayData.map((m) => m.id))
      setProfileLinks(linkData)
      setSeason(seasonData)
      setMatchdays(matchdayData)
      setParticipants(participantData)
      setPlayers(playerData)
      setRankings(rankingData)
      setPayouts(payoutData)
      setSeasonTransactions(transactionData)
      setMatchdayRankings(matchdayRankingData)
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Saison konnte nicht geladen werden.')
    } finally {
      setLoading(false)
    }
  }, [seasonId])

  useEffect(() => {
    reload()
  }, [reload])

  // Standardauswahl für den Spieler, dessen Platzierungen/Gewinne in
  // "Spieltage" angezeigt werden: bei genau einem Teilnehmer immer dieser,
  // sonst der als Favorit markierte (falls Teilnehmer dieser Saison),
  // sonst der eigene verknüpfte Spieler (falls Teilnehmer), sonst keiner.
  useEffect(() => {
    if (participants.length === 1) {
      setSelectedPlayerId(participants[0]?.player_id ?? '')
      return
    }
    if (favoritePlayerId && participants.some((p) => p.player_id === favoritePlayerId)) {
      setSelectedPlayerId(favoritePlayerId)
      return
    }
    // Ein Login kann mit mehreren Spielern verknüpft sein – hier genügt der
    // erste eigene Spieler, der auch Teilnehmer dieser Saison ist.
    const ownPlayerIds = new Set(profileLinks.filter((l) => l.profile_id === profile?.id).map((l) => l.player_id))
    const ownParticipant = participants.find((p) => ownPlayerIds.has(p.player_id))
    setSelectedPlayerId(ownParticipant?.player_id ?? '')
  }, [participants, favoritePlayerId, profileLinks, profile?.id])

  function toggleFavoritePlayer(playerId: string) {
    setFavoritePlayerId((prev) => {
      const next = prev === playerId ? null : playerId
      try {
        if (next) localStorage.setItem(FAVORITE_PLAYER_STORAGE_KEY, next)
        else localStorage.removeItem(FAVORITE_PLAYER_STORAGE_KEY)
      } catch {
        // z. B. privates Fenster ohne Storage-Zugriff – Favorit bleibt dann
        // nur für die aktuelle Sitzung erhalten, kein Absturz nötig.
      }
      return next
    })
  }

  async function doSetSeasonStatus(next: SeasonStatus) {
    if (!season) return
    try {
      await setSeasonStatus(season.id, next)
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status konnte nicht geändert werden.')
    }
  }

  function handleSeasonStatusChange(next: SeasonStatus) {
    if (!season || next === season.status) return
    setConfirmDialog({
      title: `Status auf "${SEASON_STATUS_LABELS[next]}" setzen?`,
      message: SEASON_STATUS_MESSAGES[next],
      confirmLabel: 'Übernehmen',
      danger: next === 'entwurf' || next === 'archiviert',
      onConfirm: () => doSetSeasonStatus(next),
    })
  }

  async function doSetGesamtwertungStatus(next: 'offen' | 'abgerechnet') {
    if (!season) return
    try {
      await setGesamtwertungStatus(season.id, next)
      await reload()
      // Fire-and-forget: ein Fehlschlag bei der (optionalen, admin-
      // konfigurierbaren) Abrechnungs-E-Mail darf die bereits erfolgreich
      // gesetzte Gesamtwertung-Abrechnung nicht als Fehler erscheinen lassen.
      if (next === 'abgerechnet') {
        supabase.functions.invoke('notify-season-settled', { body: { season_id: season.id } }).catch(() => {})
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status konnte nicht geändert werden.')
    }
  }

  function handleToggleGesamtwertungStatus() {
    if (!season) return
    const next = season.gesamtwertung_status === 'offen' ? 'abgerechnet' : 'offen'
    if (next === 'offen') {
      setConfirmDialog({
        title: 'Gesamtwertung wieder öffnen?',
        message: 'Ein bereits berechneter Gewinn für diese Saison wird dabei entfernt (Platzierungen bleiben erhalten).',
        confirmLabel: 'Öffnen',
        danger: true,
        onConfirm: () => doSetGesamtwertungStatus(next),
      })
      return
    }
    doSetGesamtwertungStatus(next)
  }

  async function doSetMatchdayStatus(matchday: Matchday, next: 'offen' | 'abgerechnet') {
    try {
      await updateMatchday(matchday.id, { status: next })
      await reload()
      // Fire-and-forget (siehe doSetGesamtwertungStatus) - löst sowohl die
      // Push-Benachrichtigung als auch die optionale Abrechnungs-E-Mail aus,
      // siehe notify-matchday-settled/index.ts.
      if (next === 'abgerechnet') {
        supabase.functions.invoke('notify-matchday-settled', { body: { matchday_id: matchday.id } }).catch(() => {})
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status konnte nicht geändert werden.')
    }
  }

  function handleToggleMatchdayStatus(matchday: Matchday) {
    const next = matchday.status === 'offen' ? 'abgerechnet' : 'offen'
    if (next === 'offen') {
      setConfirmDialog({
        title: 'Spieltag wieder öffnen?',
        message: 'Ein bereits berechneter Gewinn für diesen Spieltag wird dabei entfernt (Platzierungen bleiben erhalten).',
        confirmLabel: 'Öffnen',
        danger: true,
        onConfirm: () => doSetMatchdayStatus(matchday, next),
      })
      return
    }
    doSetMatchdayStatus(matchday, next)
  }

  // Fehlt bei einem aktiven Spieler noch die Saison-Teilnahme
  // (season_participants), zählt er unten korrekt als "fehlend" - unabhängig
  // davon, ob er schon in einzelnen Spieltagen einen Einsatz hat (kann nicht
  // vorkommen, da matchday_entries eine Teilnahme voraussetzt).
  const activePlayersWithoutParticipation = players.filter(
    (p) => p.is_active && !participants.some((sp) => sp.player_id === p.id),
  )

  // Trägt fehlende Saison-Teilnahmen (Gesamtwertung) und fehlende
  // Spieltags-Einträge für alle aktiven Spieler mit dem jeweiligen
  // Standardbeitrag nach - reine Ergänzung, überschreibt nie einen bereits
  // bestehenden Eintrag, daher beliebig oft wiederholbar. Ein erst während
  // der Saison eingestiegener Spieler bekommt dadurch automatisch nur die
  // noch nicht abgerechneten Spieltage nachgetragen (bereits abgerechnete
  // werden übersprungen) und in der Gesamtwertung nur den aktuellen
  // Saison-Standardbeitrag (ein bereits bestehender, ggf. individuell
  // angepasster Teilnahme-Eintrag wird nie verändert).
  async function handleBulkPopulateActivePlayers() {
    if (!season) return
    setBulkPopulating(true)
    setError(null)
    try {
      for (const player of activePlayersWithoutParticipation) {
        await addSeasonParticipant({
          season_id: season.id,
          player_id: player.id,
          gesamtsieg_einsatz_betrag: season.default_gesamtsieg_einsatz_betrag,
          spieltags_einsatz_betrag: season.default_spieltags_einsatz_betrag,
        })
      }

      // Aktuellen Teilnahmestand (inkl. gerade neu angelegter) laden, um für
      // jeden Spieler dessen individuellen Spieltags-Standardbeitrag zu kennen.
      const allParticipants = await listSeasonParticipants(season.id)
      const spieltagsBetragByPlayerId = new Map(allParticipants.map((p) => [p.player_id, p.spieltags_einsatz_betrag]))
      const activePlayerIds = players.filter((p) => p.is_active).map((p) => p.id)

      // Bereits vorhandene (Spieltag, Spieler)-Einträge lassen sich aus den
      // schon geladenen Saison-Buchungen ableiten (jede einsatz_spieltag-
      // Transaktion entspricht 1:1 einem vorhandenen matchday_entries-
      // Eintrag, siehe 0004_einsaetze.sql) - kein zusätzlicher Request nötig.
      const existingEntryKeys = new Set(
        seasonTransactions
          .filter((t) => t.typ === 'einsatz_spieltag' && t.matchday_id)
          .map((t) => `${t.matchday_id}:${t.player_id}`),
      )

      for (const matchday of matchdays) {
        if (matchday.status === 'abgerechnet') continue
        const missing = activePlayerIds
          .filter((playerId) => !existingEntryKeys.has(`${matchday.id}:${playerId}`))
          .map((playerId) => ({
            player_id: playerId,
            spieltags_einsatz_betrag: spieltagsBetragByPlayerId.get(playerId) ?? season.default_spieltags_einsatz_betrag,
          }))
        if (missing.length > 0) {
          await bulkAddMatchdayEntries(matchday.id, missing)
        }
      }

      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Nachtragen fehlgeschlagen.')
    } finally {
      setBulkPopulating(false)
    }
  }

  async function doDeleteMatchday(matchday: Matchday) {
    try {
      await deleteMatchday(matchday.id)
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Löschen fehlgeschlagen.')
    }
  }

  function handleDeleteMatchday(matchday: Matchday) {
    setConfirmDialog({
      title: 'Spieltag löschen?',
      message: `Spieltag ${matchday.nummer} wird unwiderruflich gelöscht.`,
      confirmLabel: 'Löschen',
      danger: true,
      onConfirm: () => doDeleteMatchday(matchday),
    })
  }

  // Nur beim allerersten Laden die ganze Seite auf einen Ladehinweis
  // reduzieren – reload() nach einer Änderung (z. B. Teilnehmer entfernen)
  // soll die bereits gerenderte Seite nicht mehr komplett wegwerfen, sonst
  // verliert man bei jeder Aktion Scroll-Position und Kontext (relevant bei
  // Saisons mit vielen Teilnehmern/Spieltagen).
  if (loading && !season) {
    return <p className="p-4 text-sm text-slate-500 sm:p-6">Lade...</p>
  }

  if (!season) {
    return <p role="alert" className="p-4 text-sm text-red-600 sm:p-6">{error ?? 'Saison nicht gefunden.'}</p>
  }

  const playersById = new Map(players.map((p) => [p.id, p]))
  // Eigene, mit dem Login verknüpfte Spieler dieser Saison, für den
  // Platzierungsverlauf unten – gleiche Ableitung wie ownPlayerIds oben
  // (Zeile ~158), nur ohne die dortige Einschränkung auf einen einzelnen
  // Spieler.
  const ownProfilePlayerIds = new Set(profileLinks.filter((l) => l.profile_id === profile?.id).map((l) => l.player_id))
  const ownPlayers = participants
    .filter((p) => ownProfilePlayerIds.has(p.player_id))
    .map((p) => playersById.get(p.player_id))
    .filter((p): p is Player => !!p)
  // Übrige Teilnehmer dieser Saison (ohne eigene Spieler) - Kandidaten für die
  // optionale Zusatzauswahl im Platzierungsverlauf, siehe
  // PlacementHistorySection.tsx. Bewusst NICHT aus `participants`
  // (season_participants) abgeleitet: season_participants_select erlaubt
  // einem normalen User per RLS nur die eigenen Zeilen (is_own_player),
  // nicht alle Teilnehmer der Saison - anders als matchday_rankings_select/
  // season_rankings_select, die dank is_season_participant() jedem
  // Saison-Teilnehmer alle Platzierungen dieser Saison zeigen. Da der Chart
  // ohnehin nur Platzierungsdaten zeigt, ist "Spieler mit mindestens einer
  // Platzierung in dieser Saison" genau der richtige, per RLS auch für
  // normale User sichtbare Kandidatenkreis - ein Teilnehmer ganz ohne
  // Platzierung hätte im Chart sowieso nichts zu zeigen.
  const rankedPlayerIds = new Set([...matchdayRankings.map((r) => r.player_id), ...rankings.map((r) => r.player_id)])
  const otherPlayers = players.filter((p) => rankedPlayerIds.has(p.id) && !ownProfilePlayerIds.has(p.id))
  const selectedOverallRanking = selectedPlayerId ? rankings.find((r) => r.player_id === selectedPlayerId) : undefined
  const selectedOverallPayout = selectedPlayerId ? payouts.find((p) => p.player_id === selectedPlayerId) : undefined

  // Saison ist gesperrt (siehe Migration 0045): Teilnehmer, Gewinnregelung
  // und Spieltage (inkl. deren Status-Umschalter) lassen sich nicht mehr
  // ändern – einzige Ausnahme bleibt der Saison-Status-Schalter selbst.
  const seasonLocked = isSeasonLocked(season.status)
  // Aus den tatsächlich gebuchten einsatz_gesamt/einsatz_spieltag-Transaktionen
  // (per DB-Trigger automatisch aus season_participants/matchday_entries
  // gespiegelt, siehe 0004_einsaetze.sql) statt aus Formel - spiegelt damit
  // exakt die real angelegten Teilnahmen/Einträge wider, auch bei später
  // eingestiegenen Spielern.
  const totalGesamtsiegEinsatz = seasonTransactions
    .filter((t) => t.typ === 'einsatz_gesamt')
    .reduce((sum, t) => sum + t.betrag, 0)
  const totalSpieltagsEinsatz = seasonTransactions
    .filter((t) => t.typ === 'einsatz_spieltag')
    .reduce((sum, t) => sum + t.betrag, 0)
  const spieltagsEinsatzByPlayerId = new Map<string, Cents>()
  for (const t of seasonTransactions) {
    if (t.typ !== 'einsatz_spieltag') continue
    spieltagsEinsatzByPlayerId.set(t.player_id, (spieltagsEinsatzByPlayerId.get(t.player_id) ?? 0) + t.betrag)
  }

  const nextNummer = matchdays.length > 0 ? Math.max(...matchdays.map((m) => m.nummer)) + 1 : 1

  const matchdaySearchTerm = matchdaySearch.trim().toLowerCase()
  const filteredSortedMatchdays = matchdays
    .filter((m) => statusFilter === 'alle' || m.status === statusFilter)
    .filter(
      (m) =>
        !matchdaySearchTerm ||
        `spieltag ${m.nummer}`.includes(matchdaySearchTerm) ||
        (m.datum ?? '').toLowerCase().includes(matchdaySearchTerm),
    )
    .sort((a, b) => (sortOrder === 'neueste' ? b.nummer - a.nummer : a.nummer - b.nummer))
  const showGesamtwertungRow = statusFilter === 'alle' || season.gesamtwertung_status === statusFilter

  // Gesamtgewinnsumme des ausgewählten Spielers über alle bereits
  // abgerechneten Spieltage (unabhängig vom aktuell gewählten Filter) plus
  // die Gesamtwertung, sofern auch diese schon abgerechnet ist.
  const abgerechnetMatchdayIds = new Set(matchdays.filter((m) => m.status === 'abgerechnet').map((m) => m.id))
  const selectedMatchdayGewinnSumme = selectedPlayerId
    ? seasonTransactions
        .filter(
          (t) =>
            t.typ === 'gewinn_spieltag' &&
            t.player_id === selectedPlayerId &&
            abgerechnetMatchdayIds.has(t.matchday_id ?? ''),
        )
        .reduce((sum, t) => sum + t.betrag, 0)
    : 0
  const selectedGesamtgewinnsumme =
    selectedMatchdayGewinnSumme + (season.gesamtwertung_status === 'abgerechnet' ? (selectedOverallPayout?.betrag ?? 0) : 0)

  return (
    <div className="p-4 sm:p-6">
      <Link to="/seasons" className="mb-3 inline-block text-sm text-slate-500 hover:underline">
        ← Alle Saisons
      </Link>

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-[1.75rem] leading-tight font-bold text-slate-900">{season.name}</h1>
            <Badge tone={SEASON_STATUS_TONE[season.status]}>{SEASON_STATUS_LABELS[season.status]}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {formatGermanDate(season.start_date)} – {formatGermanDate(season.end_date)}
          </p>
          {canManageSeason && (season.status === 'entwurf' || season.status === 'archiviert') && (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Diese Saison ist aktuell {season.status === 'entwurf' ? 'ein Entwurf' : 'archiviert'} und für normale
              Nutzer nicht sichtbar.
            </p>
          )}
          {canManageSeason && seasonLocked && (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Diese Saison ist {season.status} – Teilnehmer, Gewinnregelung und Spieltage können nicht mehr
              geändert werden. Nur der Status-Schalter oben rechts bleibt bedienbar.
            </p>
          )}
          {season.kicktipp_link && (
            <a
              href={season.kicktipp_link}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-sm text-[var(--color-primary)] hover:underline"
            >
              Zur Kicktipp-Spielrunde ↗
            </a>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <div className="flex flex-wrap gap-2">
            <Link to={`/seasons/${season.id}/guthaben`}>
              <Button variant="secondary">Guthaben</Button>
            </Link>
            {canManageSeason && (
              <>
                <Button variant="secondary" onClick={() => setShowSeasonForm(true)}>
                  Bearbeiten
                </Button>
                <Button variant="secondary" onClick={() => setShowCopyDialog(true)}>
                  Kopieren
                </Button>
              </>
            )}
          </div>
          {canManageSeason && (
            <div className="flex flex-wrap gap-2 border-l border-slate-200 pl-2">
              <select
                value={season.status}
                onChange={(e) => handleSeasonStatusChange(e.target.value as SeasonStatus)}
                aria-label="Saison-Status"
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                {(Object.keys(SEASON_STATUS_LABELS) as SeasonStatus[]).map((status) => (
                  <option key={status} value={status}>
                    {SEASON_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
              <Button variant="danger" onClick={() => setShowDeleteDialog(true)}>
                Löschen
              </Button>
            </div>
          )}
        </div>
      </div>

      {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}

      <CollapsibleSection title="Gewinnverteilung" defaultOpen={false}>
        <div className="grid gap-4 sm:grid-cols-2">
          <PayoutRulesEditor seasonId={season.id} typ="spieltag" title="Spieltag" canManage={canManagePayouts && !seasonLocked} />
          <PayoutRulesEditor
            seasonId={season.id}
            typ="gesamtsieg"
            title="Gesamtwertung"
            canManage={canManagePayouts && !seasonLocked}
          />
        </div>
      </CollapsibleSection>

      {(canManageSeason || canManageParticipants) && (
        <p className="mb-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
          Summe Gesamtwertung-Einsätze:{' '}
          <span className="font-medium text-slate-900">{currencyFormatter.format(centsToEuros(totalGesamtsiegEinsatz))}</span>
          {' · '}
          Summe Spieltags-Einsätze:{' '}
          <span className="font-medium text-slate-900">{currencyFormatter.format(centsToEuros(totalSpieltagsEinsatz))}</span>
        </p>
      )}

      {canManageParticipants && !seasonLocked && activePlayersWithoutParticipation.length > 0 && (
        <div className="mb-3 flex justify-end">
          <Button
            variant="secondary"
            disabled={bulkPopulating}
            onClick={() =>
              setConfirmDialog({
                title: 'Fehlende aktive Spieler nachtragen?',
                message: `${activePlayersWithoutParticipation.length} aktive Spieler ohne Saison-Teilnahme werden mit dem Standardbeitrag in die Gesamtwertung eingetragen und in alle noch nicht abgerechneten Spieltage mit deren Standard-Spieltagsbeitrag nachgetragen. Bereits vorhandene Teilnahmen/Einträge bleiben unverändert.`,
                confirmLabel: 'Nachtragen',
                onConfirm: () => handleBulkPopulateActivePlayers(),
              })
            }
          >
            {bulkPopulating
              ? 'Trage nach...'
              : `${activePlayersWithoutParticipation.length} fehlende aktive Spieler nachtragen`}
          </Button>
        </div>
      )}

      <SeasonParticipantsSection
        participants={participants}
        players={players}
        spieltagsEinsatzByPlayerId={spieltagsEinsatzByPlayerId}
        defaultGesamtsiegBetrag={season.default_gesamtsieg_einsatz_betrag}
        defaultSpieltagsBetrag={season.default_spieltags_einsatz_betrag}
        canManage={canManageParticipants && !seasonLocked}
        favoritePlayerId={favoritePlayerId}
        onToggleFavorite={toggleFavoritePlayer}
        onAdd={async ({ playerId, gesamtsiegBetrag, spieltagsBetrag }) => {
          await addSeasonParticipant({
            season_id: season.id,
            player_id: playerId,
            gesamtsieg_einsatz_betrag: gesamtsiegBetrag,
            spieltags_einsatz_betrag: spieltagsBetrag,
          })
          await reload()
        }}
        onUpdate={async (id, { gesamtsiegBetrag, spieltagsBetrag }) => {
          await updateSeasonParticipant(id, {
            gesamtsieg_einsatz_betrag: gesamtsiegBetrag,
            spieltags_einsatz_betrag: spieltagsBetrag,
          })
          await reload()
        }}
        onRemove={async (id) => {
          await removeSeasonParticipant(id)
          await reload()
        }}
        onRemoveMany={async (ids) => {
          await Promise.all(ids.map((id) => removeSeasonParticipant(id)))
          await reload()
        }}
      />

      {(ownPlayers.length > 0 || otherPlayers.length > 0) && (
        <PlacementHistorySection
          matchdays={matchdays}
          matchdayRankings={matchdayRankings}
          ownPlayers={ownPlayers}
          otherPlayers={otherPlayers}
        />
      )}

      <CollapsibleSection
        title="Spieltage"
        count={matchdays.length}
        actions={
          <>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="rounded-lg border border-slate-300 px-2 py-2 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="abgerechnet">Nur abgerechnete</option>
              <option value="offen">Nur offene</option>
              <option value="alle">Alle</option>
            </select>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as typeof sortOrder)}
              className="rounded-lg border border-slate-300 px-2 py-2 text-sm focus:border-slate-900 focus:outline-none"
            >
              <option value="neueste">Neueste zuerst</option>
              <option value="aelteste">Älteste zuerst</option>
            </select>
            {participants.length > 1 && (
              <select
                value={selectedPlayerId}
                onChange={(e) => setSelectedPlayerId(e.target.value)}
                className="rounded-lg border border-slate-300 px-2 py-2 text-sm focus:border-slate-900 focus:outline-none"
              >
                <option value="">Kein Spieler ausgewählt</option>
                {participants.map((p) => (
                  <option key={p.player_id} value={p.player_id}>
                    {playersById.get(p.player_id)?.name ?? 'Unbekannt'}
                  </option>
                ))}
              </select>
            )}
            {selectedPlayerId && (
              <span className="text-sm text-slate-500">
                Gesamtgewinn:{' '}
                <span className="font-medium text-emerald-700">{currencyFormatter.format(centsToEuros(selectedGesamtgewinnsumme))}</span>
              </span>
            )}
            {canManageMatchdays && !seasonLocked && (
              <>
                <Button variant="secondary" onClick={() => setShowImportSpieltageDialog(true)}>
                  Aus dem Internet importieren
                </Button>
                <Button
                  onClick={() => {
                    setEditingMatchday(undefined)
                    setShowMatchdayForm(true)
                  }}
                >
                  + Spieltag
                </Button>
              </>
            )}
          </>
        }
      >
        {canManageMatchdays && matchdays.length === 0 && participants.some((p) => p.spieltags_einsatz_betrag > 0) && (
          <p className="mb-3 text-xs text-slate-500">
            Der Spieltags-Einsatz der Teilnehmer wird automatisch für jeden neuen Spieltag übernommen.
          </p>
        )}

        {matchdays.length > 0 && (
          <SearchInput
            value={matchdaySearch}
            onChange={setMatchdaySearch}
            placeholder="Spieltag suchen (Nummer oder Datum)..."
            className="mb-3 max-w-xs"
          />
        )}

        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {showGesamtwertungRow && (
            <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <Link to={`/seasons/${season.id}/gesamtwertung`} className="min-w-0 flex-1 hover:underline">
                <p className="font-medium text-slate-900">Gesamtwertung</p>
                <p className="truncate text-sm text-slate-500">Saisonrangliste</p>
                {selectedOverallRanking && (
                  <p className="text-sm font-medium text-slate-700 sm:hidden">
                    Platz {selectedOverallRanking.rang}
                    {selectedOverallPayout && (
                      <span className="text-emerald-700"> · {currencyFormatter.format(centsToEuros(selectedOverallPayout.betrag))}</span>
                    )}
                  </p>
                )}
              </Link>
              <div className="flex shrink-0 items-center gap-4">
                <span className="hidden w-16 text-right text-sm text-slate-700 sm:inline">
                  {selectedOverallRanking ? `Platz ${selectedOverallRanking.rang}` : '–'}
                </span>
                <span className="hidden w-20 text-right text-sm font-medium text-emerald-700 sm:inline">
                  {selectedOverallPayout ? currencyFormatter.format(centsToEuros(selectedOverallPayout.betrag)) : '–'}
                </span>
                <Badge tone={season.gesamtwertung_status === 'abgerechnet' ? 'positive' : 'warning'}>
                  {season.gesamtwertung_status}
                </Badge>
                {canManageSeason && !seasonLocked && (
                  <Button variant="secondary" onClick={handleToggleGesamtwertungStatus}>
                    {season.gesamtwertung_status === 'offen' ? 'Abrechnen' : 'Öffnen'}
                  </Button>
                )}
              </div>
            </li>
          )}
          {matchdays.length === 0 && (
            <li className="px-4 py-3 text-sm text-slate-500">Noch keine Spieltage angelegt.</li>
          )}
          {matchdays.length > 0 && filteredSortedMatchdays.length === 0 && (
            <li className="px-4 py-3 text-sm text-slate-500">
              {matchdaySearchTerm ? 'Keine Treffer für die Suche.' : 'Keine Spieltage für diesen Filter.'}
            </li>
          )}
          {filteredSortedMatchdays.map((matchday) => {
            const selectedRanking = selectedPlayerId
              ? matchdayRankings.find((r) => r.matchday_id === matchday.id && r.player_id === selectedPlayerId)
              : undefined
            const selectedPayout = selectedPlayerId
              ? seasonTransactions.find(
                  (t) => t.matchday_id === matchday.id && t.typ === 'gewinn_spieltag' && t.player_id === selectedPlayerId,
                )
              : undefined
            return (
              <li key={matchday.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <Link to={`/seasons/${season.id}/matchdays/${matchday.id}`} className="min-w-0 flex-1 hover:underline">
                  <p className="font-medium text-slate-900">Spieltag {matchday.nummer}</p>
                  <p className="truncate text-sm text-slate-500">
                    {matchday.datum ? formatGermanDate(matchday.datum) : 'Kein Datum hinterlegt'}
                  </p>
                  {selectedRanking && (
                    <p className="text-sm font-medium text-slate-700 sm:hidden">
                      Platz {selectedRanking.rang}
                      {selectedPayout && (
                        <span className="text-emerald-700"> · {currencyFormatter.format(centsToEuros(selectedPayout.betrag))}</span>
                      )}
                    </p>
                  )}
                </Link>
                <div className="flex shrink-0 items-center gap-4">
                  <span className="hidden w-16 text-right text-sm text-slate-700 sm:inline">
                    {selectedRanking ? `Platz ${selectedRanking.rang}` : '–'}
                  </span>
                  <span className="hidden w-20 text-right text-sm font-medium text-emerald-700 sm:inline">
                    {selectedPayout ? currencyFormatter.format(centsToEuros(selectedPayout.betrag)) : '–'}
                  </span>
                  <Badge tone={matchday.status === 'abgerechnet' ? 'positive' : 'warning'}>{matchday.status}</Badge>
                  {canManageMatchdays && !seasonLocked && (
                    <>
                      <Button
                        variant="secondary"
                        onClick={() => {
                          setEditingMatchday(matchday)
                          setShowMatchdayForm(true)
                        }}
                      >
                        Bearbeiten
                      </Button>
                      <Button variant="secondary" onClick={() => handleToggleMatchdayStatus(matchday)}>
                        {matchday.status === 'offen' ? 'Abrechnen' : 'Öffnen'}
                      </Button>
                      <Button variant="danger" onClick={() => handleDeleteMatchday(matchday)}>
                        Löschen
                      </Button>
                    </>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      </CollapsibleSection>

      {showSeasonForm && (
        <SeasonForm
          season={season}
          onClose={() => setShowSeasonForm(false)}
          onSubmit={async (input) => {
            await updateSeason(season.id, input)
            await reload()
          }}
        />
      )}

      {showMatchdayForm && (
        <MatchdayForm
          matchday={editingMatchday}
          nextNummer={nextNummer}
          onClose={() => setShowMatchdayForm(false)}
          onSubmit={async (input) => {
            if (editingMatchday) {
              await updateMatchday(editingMatchday.id, input)
            } else {
              await createMatchday({ season_id: season.id, ...input })
            }
            await reload()
          }}
        />
      )}

      {showDeleteDialog && (
        <DeleteSeasonDialog
          season={season}
          onClose={() => setShowDeleteDialog(false)}
          onConfirm={async () => {
            await deleteSeason(season.id)
            navigate('/seasons')
          }}
        />
      )}

      {showCopyDialog && (
        <CopySeasonDialog
          season={season}
          canCopyPayoutRules={canManagePayouts}
          canCopyPlayers={canManageParticipants}
          canCopyMatchdays={canManageMatchdays}
          onClose={() => setShowCopyDialog(false)}
          onSubmit={async (input) => {
            const newSeasonId = await copySeason({
              sourceSeasonId: season.id,
              name: input.name,
              startDate: input.startDate,
              endDate: input.endDate,
              copyPayoutRules: input.copyPayoutRules,
              copyPlayers: input.copyPlayers,
              copyMatchdays: input.copyMatchdays,
            })
            navigate(`/seasons/${newSeasonId}`)
          }}
        />
      )}

      {showImportSpieltageDialog && (
        <ImportSpieltageDialog
          season={season}
          existingNummern={new Set(matchdays.map((m) => m.nummer))}
          onClose={() => setShowImportSpieltageDialog(false)}
          onImported={reload}
        />
      )}

      {confirmDialog && (
        <ConfirmDialog
          title={confirmDialog.title}
          message={confirmDialog.message}
          confirmLabel={confirmDialog.confirmLabel}
          danger={confirmDialog.danger}
          onConfirm={confirmDialog.onConfirm}
          onClose={() => setConfirmDialog(null)}
        />
      )}
    </div>
  )
}
