const pad = (n: number) => String(n).padStart(2, '0')

/** Tanggal lokal hari ini, "YYYY-MM-DD" */
export function todayISO(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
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

/** "2026-12-04" → "Jumat, 4 Desember" */
export const dayLabel = (dateISO: string) =>
  parseLocal(dateISO).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' })
