const pad = (n: number) => String(n).padStart(2, '0')

/** Tanggal lokal hari ini, "YYYY-MM-DD" */
export function todayISO(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function formatLocalDateTime(iso: string): string | null {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return null
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${pad(d.getFullYear() % 100)} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** "2026-12-04" → "2026-12" */
export const monthOf = (dateISO: string) => dateISO.slice(0, 7)

/** shiftMonth("2026-12", 1) → "2027-01" */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`
}

const parseLocal = (dateISO: string) => {
  const [y, m, d] = dateISO.split('-').map(Number)
  return new Date(y, m - 1, d || 1)
}

/** "2026-12" → "Desember 2026" */
export const monthLabel = (month: string) =>
  parseLocal(month).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })

/** "2026-12-04" → "Hari ini" / "Kemarin" / "Jumat, 4 Desember" */
export function dayLabel(dateISO: string, today = new Date()): string {
  if (dateISO === todayISO(today)) return 'Hari ini'
  if (dateISO === todayISO(new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1))) return 'Kemarin'
  return parseLocal(dateISO).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })
}

const rtf = new Intl.RelativeTimeFormat('id-ID', { numeric: 'auto' })

/** ISO timestamp → "baru saja" / "5 menit yang lalu" / "2 jam yang lalu" / "3 hari yang lalu" */
export function timeAgo(iso: string, now = Date.now()): string {
  const min = Math.round((now - Date.parse(iso)) / 60_000)
  if (min < 1) return 'baru saja'
  if (min < 60) return rtf.format(-min, 'minute')
  if (min < 1440) return rtf.format(-Math.round(min / 60), 'hour')
  return rtf.format(-Math.round(min / 1440), 'day')
}
