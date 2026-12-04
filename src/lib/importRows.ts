// Ubah baris spreadsheet (format ekspor: Periode, Kategori, Catatan, IDR, Pendapatan/Pengeluaran, …) jadi transaksi.
import type { TxType } from '../db'

export type Cell = string | number | boolean | Date | null | undefined

export interface ParsedTx {
  type: TxType
  amount: number
  categoryName: string
  assetName: string // '' jika file tidak punya kolom Aset
  date: string // YYYY-MM-DD
  note: string
}

export interface ParseResult {
  txs: ParsedTx[]
  /** baris yang dilewati, per alasan */
  skipped: Record<string, number>
}

const REQUIRED = ['Periode', 'Kategori', 'IDR', 'Pendapatan/Pengeluaran'] as const
const TYPES: Record<string, TxType> = { pengeluaran: 'expense', pendapatan: 'income', pemasukan: 'income' }

const pad = (n: number) => String(n).padStart(2, '0')
const ymd = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`

/** Excel menyimpan jam dinding tanpa zona; reader mengembalikannya sebagai UTC, jadi baca komponen UTC. */
export function toDate(v: Cell): string | null {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : ymd(v)
  if (typeof v === 'number') return ymd(new Date(Math.round((v - 25569) * 86_400_000))) // serial Excel
  if (typeof v === 'string') {
    const m = v.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})/) // dd/MM/yyyy
    if (m) return `${m[3]}-${pad(+m[2])}-${pad(+m[1])}`
    if (/^\d{4}-\d{2}-\d{2}/.test(v.trim())) return v.trim().slice(0, 10)
  }
  return null
}

function toAmount(v: Cell): number {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^\d.-]/g, ''))
  return Number.isFinite(n) ? Math.round(Math.abs(n)) : 0
}

const text = (v: Cell) => (v == null ? '' : String(v)).trim().replace(/\s+/g, ' ')

export function parseRows(rows: Cell[][]): ParseResult {
  const header = (rows[0] ?? []).map(text)
  const missing = REQUIRED.filter((h) => !header.includes(h))
  if (missing.length) throw new Error(`Format tidak dikenali. Kolom tidak ditemukan: ${missing.join(', ')}`)
  const col = (h: string) => header.indexOf(h)
  // indexOf = kolom "Aset" pertama (ekspor ini punya kolom "Aset" kedua berisi nominal)
  const [iDate, iCat, iAmt, iType, iNote, iAsset] = [col('Periode'), col('Kategori'), col('IDR'), col('Pendapatan/Pengeluaran'), col('Catatan'), col('Aset')]

  const txs: ParsedTx[] = []
  const skipped: Record<string, number> = {}
  const skip = (why: string) => (skipped[why] = (skipped[why] ?? 0) + 1)

  for (const row of rows.slice(1)) {
    if (row.every((c) => text(c) === '')) continue
    const rawType = text(row[iType])
    const type = TYPES[rawType.toLowerCase()]
    if (!type) {
      skip(`jenis "${rawType || 'kosong'}"`)
      continue
    }
    const date = toDate(row[iDate])
    if (!date) {
      skip('tanggal tidak valid')
      continue
    }
    const amount = toAmount(row[iAmt])
    if (amount <= 0) {
      skip('nominal kosong')
      continue
    }
    txs.push({
      type,
      amount,
      date,
      categoryName: text(row[iCat]) || 'Lainnya',
      assetName: iAsset >= 0 ? text(row[iAsset]) : '',
      note: iNote >= 0 ? text(row[iNote]) : '',
    })
  }
  return { txs, skipped }
}

/** Kunci untuk mendeteksi duplikat: sama tanggal, jenis, nominal, kategori, catatan. */
export const dedupeKey = (t: { date: string; type: string; amount: number; categoryName: string; note: string }) =>
  [t.date, t.type, t.amount, t.categoryName.toLowerCase(), t.note].join('|')
