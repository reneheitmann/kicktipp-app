export const currencyFormatter = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' })

// Reines String-Splitting statt `new Date(iso)` + Intl.DateTimeFormat: die
// gespeicherten Datumswerte (aus <input type="date">) haben keine Uhrzeit/
// Zeitzone – über Date geparst würden sie als UTC-Mitternacht interpretiert
// und könnten sich abhängig von der Zeitzone des Betrachters auf den
// Vortag verschieben.
// Heutiges Datum als YYYY-MM-DD in lokaler Zeit (Wert für <input type="date">).
// Nicht `toISOString().slice(0, 10)`: das ist UTC und liefert in Deutschland
// zwischen 0 und 1 Uhr (Sommerzeit: 2 Uhr) noch den Vortag.
export function todayIsoDate(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function formatGermanDate(isoDate: string | null | undefined): string {
  if (!isoDate) return ''
  const [year, month, day] = isoDate.split('-')
  if (!year || !month || !day) return isoDate
  return `${day}.${month}.${year}`
}
