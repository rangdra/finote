import { useRef, useState, type ChangeEvent } from 'react'
import { FileSpreadsheet, LoaderCircle } from 'lucide-react'
import { importTransactions } from '../db'
import { parseRows, type Cell } from '../lib/importRows'
import { formatRupiah } from '../lib/money'
import { ask } from './ConfirmDialog'

type Status = { kind: 'idle' } | { kind: 'busy' } | { kind: 'done' | 'error'; text: string }

const fmtDate = (d: string) => new Date(d + 'T00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })

export function ImportCard() {
  const input = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // agar file yang sama bisa dipilih lagi
    if (!file) return
    setStatus({ kind: 'busy' })
    try {
      const { readSheet } = await import('read-excel-file/browser') // dimuat hanya saat import
      const { txs, skipped } = parseRows((await readSheet(file)) as Cell[][])
      if (!txs.length) return setStatus({ kind: 'error', text: 'Tidak ada transaksi yang bisa diimpor dari file ini.' })

      const dates = txs.map((t) => t.date).sort()
      const total = (type: string) => txs.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0)
      const skippedCount = Object.values(skipped).reduce((a, b) => a + b, 0)
      const ok = await ask({
        title: `Import ${txs.length} transaksi?`,
        message: `Dari "${file.name}". Transaksi yang sudah ada tidak akan dobel.`,
        details: [
          ['Periode', `${fmtDate(dates[0])} – ${fmtDate(dates[dates.length - 1])}`],
          ['Pengeluaran', formatRupiah(total('expense'))],
          ['Pemasukan', formatRupiah(total('income'))],
          ...(skippedCount ? [['Dilewati', Object.entries(skipped).map(([why, n]) => `${n} ${why}`).join(', ')] as [string, string]] : []),
        ],
        confirmLabel: 'Import',
        icon: FileSpreadsheet,
      })
      if (!ok) return setStatus({ kind: 'idle' })

      const r = await importTransactions(txs)
      setStatus({
        kind: 'done',
        text: [
          `${r.added} transaksi ditambahkan`,
          r.duplicates && `${r.duplicates} duplikat dilewati`,
          r.newCategories.length && `kategori baru: ${r.newCategories.join(', ')}`,
          r.newAssets.length && `aset baru: ${r.newAssets.join(', ')}`,
        ]
          .filter(Boolean)
          .join(' · '),
      })
    } catch (err) {
      setStatus({ kind: 'error', text: err instanceof Error ? err.message : 'Gagal membaca file.' })
    }
  }

  const busy = status.kind === 'busy'
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-card">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand" aria-hidden>
          <FileSpreadsheet className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium">Import dari Excel</p>
          <p className="text-sm text-muted">File .xlsx dengan kolom Periode, Aset, Kategori, Catatan, IDR, Pendapatan/Pengeluaran.</p>
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        onChange={onFile}
        className="hidden"
      />
      <button
        onClick={() => input.current?.click()}
        disabled={busy}
        className="flex h-11 items-center justify-center gap-2 rounded-full bg-brand-soft text-sm font-medium text-brand disabled:opacity-60"
      >
        {busy && <LoaderCircle className="size-4 animate-spin" />}
        {busy ? 'Memproses…' : 'Pilih file'}
      </button>
      {(status.kind === 'done' || status.kind === 'error') && (
        <p role="status" className={`text-sm ${status.kind === 'error' ? 'text-expense' : 'text-income'}`}>
          {status.text}
        </p>
      )}
    </div>
  )
}
