/**
 * Moroccan calendar: Islamic holidays (computed locally from the Hijri calendar built into
 * Chromium, no network), national days, Yennayer, and the Ramadan iftar time from the sunset.
 */

export type EventKind =
  | 'ramadan'
  | 'eid-fitr'
  | 'eid-adha'
  | 'achoura'
  | 'mawlid'
  | 'hijri-new-year'
  | 'yennayer'
  | 'national'
  | 'new-year'

export interface DayEvent {
  kind: EventKind
  title: string
  greeting: string
  garland: string[] // colours of the bunting above Atay
  fez: boolean // Atay wears his tarbouche
}

// Morocco sights the moon itself and usually starts the month a day after Umm al-Qura.
const MOROCCO_LAG_DAYS = 1
const hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' })

export function hijri(d: Date): { day: number; month: number; year: number } {
  const x = new Date(d)
  x.setDate(x.getDate() - MOROCCO_LAG_DAYS)
  const parts = hijriFmt.formatToParts(x)
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0)
  return { day: get('day'), month: get('month'), year: get('year') }
}

const RED_GREEN = ['#c1272d', '#006233']
const GOLD_GREEN = ['#e9c46a', '#2f9149', '#ffffff']
const AMAZIGH = ['#0072c6', '#3a9d23', '#f6d200']
const RAINBOW = ['#e63946', '#f4a261', '#e9c46a', '#2a9d8f', '#457b9d']

const NATIONAL: Record<string, string> = {
  '01-11': "Manifeste de l'Indépendance",
  '07-30': 'Fête du Trône',
  '08-20': 'Révolution du Roi et du Peuple',
  '08-21': 'Fête de la Jeunesse',
  '11-06': 'Marche Verte',
  '11-18': "Fête de l'Indépendance"
}

export function dayEvent(d = new Date()): DayEvent | null {
  const h = hijri(d)
  const md = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

  if (h.month === 10 && h.day <= 2)
    return { kind: 'eid-fitr', title: 'Aïd al-Fitr', greeting: '3id mbarek s3id ! 🎉 Aïd al-Fitr', garland: GOLD_GREEN, fez: true }
  if (h.month === 12 && (h.day === 10 || h.day === 11))
    return { kind: 'eid-adha', title: 'Aïd al-Adha', greeting: '3id lkbir mbarek ! 🐑', garland: GOLD_GREEN, fez: true }
  if (h.month === 9)
    return { kind: 'ramadan', title: 'Ramadan', greeting: `Ramadan mbarek ! 🌙 Jour ${h.day}`, garland: ['#e9c46a', '#264653'], fez: false }
  if (h.month === 1 && h.day === 10)
    return { kind: 'achoura', title: 'Achoura', greeting: 'Achoura mbarka ! 🥁', garland: RAINBOW, fez: false }
  if (h.month === 1 && h.day === 1)
    return { kind: 'hijri-new-year', title: `Nouvel an ${h.year}`, greeting: `Sana hijriya mbarka 🌙 ${h.year}`, garland: GOLD_GREEN, fez: false }
  if (h.month === 3 && (h.day === 12 || h.day === 13))
    return { kind: 'mawlid', title: 'Mawlid', greeting: 'Mawlid mbarek ! 🌟', garland: ['#e9c46a', '#ffffff'], fez: true }
  if (md === '01-13' || md === '01-14')
    return { kind: 'yennayer', title: 'Yennayer', greeting: `Asggas ameggaz ${d.getFullYear() + 950} ! ⵣ`, garland: AMAZIGH, fez: false }
  if (md === '01-01') return { kind: 'new-year', title: 'Nouvel an', greeting: 'Bonne année ! Sana sa3ida 🎆', garland: RAINBOW, fez: false }
  if (NATIONAL[md]) return { kind: 'national', title: NATIONAL[md], greeting: `${NATIONAL[md]} ⭐ Dima Maghrib !`, garland: RED_GREEN, fez: true }
  return null
}

export const CITIES: Record<string, [number, number]> = {
  Casablanca: [33.57, -7.59],
  Rabat: [34.02, -6.83],
  Marrakech: [31.63, -8.0],
  Fès: [34.03, -5.0],
  Tanger: [35.76, -5.83],
  Meknès: [33.9, -5.55],
  Agadir: [30.43, -9.6],
  Oujda: [34.68, -1.91],
  Tétouan: [35.57, -5.37],
  Kénitra: [34.26, -6.58],
  Laâyoune: [27.15, -13.2],
  Dakhla: [23.7, -15.95],
  Paris: [48.86, 2.35],
  Bruxelles: [50.85, 4.35],
  Montréal: [45.5, -73.57]
}

/** Sunset for a day at a place (NOAA approximation, about a minute of error). */
export function sunset(d: Date, lat: number, lon: number): Date {
  const rad = Math.PI / 180
  const start = Date.UTC(d.getFullYear(), 0, 0)
  const doy = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - start) / 86_400_000)
  const g = ((2 * Math.PI) / 365) * (doy - 0.5)
  const eqTime =
    229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g))
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  const cosHa = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)
  const ha = Math.acos(Math.max(-1, Math.min(1, cosHa))) / rad
  const minutesUtc = 720 - 4 * (lon - ha) - eqTime
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) + minutesUtc * 60_000)
}

/** Iftar (Maghrib) is a few minutes after sunset. */
export function iftarTime(d: Date, city: string): Date {
  const [lat, lon] = CITIES[city] ?? CITIES.Casablanca
  return new Date(sunset(d, lat, lon).getTime() + 3 * 60_000)
}

export const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

export function untilText(ms: number): string {
  const m = Math.max(0, Math.round(ms / 60_000))
  if (m < 60) return `${m} min`
  return `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`
}
