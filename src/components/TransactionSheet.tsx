import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Delete, Trash2, X } from 'lucide-react'
import { deleteTransaction, saveTransaction, type Asset, type Category, type Transaction, type TxType } from '../db'
import { applyKey, type KeypadKey } from '../lib/money'
import { todayISO } from '../lib/date'
import { categoryColor } from '../lib/categoryStyle'
import { Segmented } from './ui'
import { ask } from './ConfirmDialog'

interface Props {
  /** undefined = tertutup, null = transaksi baru, objek = edit */
  editing: Transaction | null | undefined
  categories: Category[]
  assets: Asset[]
  onClose: () => void
}

const LAST_ASSET = 'lastAssetId'

const KEYS: KeypadKey[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0', 'back']
const fmt = new Intl.NumberFormat('id-ID')

export function TransactionSheet({ editing, categories, assets, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [type, setType] = useState<TxType>('expense')
  const [amount, setAmount] = useState(0)
  const [categoryId, setCategoryId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')
  const [assetId, setAssetId] = useState('')

  useEffect(() => {
    const d = ref.current!
    if (editing === undefined) return d.close()
    setType(editing?.type ?? 'expense')
    setAmount(editing?.amount ?? 0)
    setCategoryId(editing?.categoryId ?? '')
    setDate(editing?.date ?? todayISO())
    setNote(editing?.note ?? '')
    if (editing) setAssetId(editing.assetId ?? '')
    else {
      // transaksi baru: aset terakhir dipakai, kalau sudah tidak aktif → aset aktif pertama (Tunai)
      const active = assets.filter((a) => !a.archivedAt)
      const last = localStorage.getItem(LAST_ASSET)
      setAssetId(active.find((a) => a.id === last)?.id ?? active[0]?.id ?? '')
    }
    if (!d.open) {
      d.showModal()
      d.focus() // fokus ke dialog, bukan tombol pertama, agar tidak muncul cincin fokus
    }
  }, [editing]) // eslint-disable-line react-hooks/exhaustive-deps -- reset hanya saat sheet dibuka

  // kategori arsip tetap tampil kalau sedang dipakai transaksi yang diedit
  const options = categories.filter((c) => c.type === type && (!c.archivedAt || c.id === editing?.categoryId))
  const selected = categories.find((c) => c.id === categoryId)
  const assetOptions = assets.filter((a) => !a.archivedAt || a.id === editing?.assetId)
  // aset wajib untuk transaksi baru; transaksi lama tanpa aset boleh tetap kosong saat diedit
  const assetOk = !!assetId || (!!editing && editing.assetId === null)
  const canSave = amount > 0 && !!categoryId && !!date && assetOk

  function changeType(t: TxType) {
    setType(t)
    if (selected?.type !== t) setCategoryId('')
  }

  async function save() {
    if (!canSave) return
    await saveTransaction({ id: editing?.id, type, amount, categoryId, assetId: assetId || null, date, note: note.trim() })
    if (assetId) localStorage.setItem(LAST_ASSET, assetId)
    onClose()
  }

  async function remove() {
    if (!editing) return
    const ok = await ask({
      title: 'Hapus transaksi?',
      message: `${selected?.name ?? 'Transaksi'} · Rp${fmt.format(editing.amount)} akan dihapus dari semua perangkat.`,
      confirmLabel: 'Hapus',
      tone: 'danger',
      icon: Trash2,
    })
    if (!ok) return
    await deleteTransaction(editing.id)
    onClose()
  }

  // keyboard fisik (browser desktop): angka, Backspace, Enter
  function onKeyDown(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
    if (/^[0-9]$/.test(e.key)) setAmount((a) => applyKey(a, e.key as KeypadKey))
    else if (e.key === 'Backspace') setAmount((a) => applyKey(a, 'back'))
    else if (e.key === 'Enter') save()
    else return
    e.preventDefault()
  }

  const typeLabel = type === 'income' ? 'Pemasukan' : 'Pengeluaran'

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      onClose={onClose}
      onKeyDown={onKeyDown}
      aria-label={editing ? 'Edit transaksi' : 'Tambah transaksi'}
      className="mx-auto mt-auto mb-0 max-h-[94dvh] w-full max-w-[480px] overflow-y-auto rounded-t-[28px] bg-surface p-0 text-ink outline-none backdrop:bg-black/50 backdrop:backdrop-blur-[2px]"
    >
      <div className="flex flex-col gap-4 px-5 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto h-1 w-10 rounded-full bg-line" aria-hidden />

        <div className="flex items-center justify-between">
          <button type="button" onClick={onClose} aria-label="Tutup" className="grid size-10 place-items-center rounded-full text-muted hover:bg-line">
            <X className="size-5" />
          </button>
          <h2 className="font-semibold">{editing ? 'Edit transaksi' : 'Transaksi baru'}</h2>
          {editing ? (
            <button type="button" onClick={remove} aria-label="Hapus transaksi" className="grid size-10 place-items-center rounded-full text-expense hover:bg-line">
              <Trash2 className="size-5" />
            </button>
          ) : (
            <span className="size-10" />
          )}
        </div>

        <Segmented
          label="Jenis"
          value={type}
          onChange={changeType}
          options={[
            ['expense', 'Pengeluaran'],
            ['income', 'Pemasukan'],
          ]}
        />

        <div className="py-1 text-center" aria-live="polite">
          <p className="flex items-baseline justify-center gap-1.5">
            <span className="text-xl font-medium text-muted">Rp</span>
            <span className={`text-[44px] leading-none font-semibold tracking-tight break-all ${amount ? '' : 'text-muted'}`}>{fmt.format(amount)}</span>
          </p>
          <p className="mt-2 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">
            {typeLabel}
            {selected ? ` · ${selected.name}` : ''}
          </p>
        </div>

        <fieldset className="min-w-0">
          <legend className="sr-only">Kategori</legend>
          {options.length === 0 ? (
            <p className="text-center text-sm text-muted">Belum ada kategori {typeLabel.toLowerCase()}. Tambahkan di tab Kategori.</p>
          ) : (
            <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 py-1">
              {options.map((c) => {
                const on = c.id === categoryId
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setCategoryId(c.id)}
                    className={`flex shrink-0 items-center gap-2 rounded-full py-2 pr-4 pl-2.5 text-sm font-medium transition-colors ${
                      on ? 'bg-brand text-brand-ink' : 'bg-card text-ink shadow-card'
                    }`}
                  >
                    <span className="size-2.5 rounded-full" style={{ background: on ? 'currentColor' : categoryColor(c.id) }} aria-hidden />
                    {c.name}
                  </button>
                )
              })}
            </div>
          )}
        </fieldset>

        <div className="divide-y divide-line rounded-2xl bg-card shadow-card">
          <label className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-sm font-medium">Aset</span>
            <select
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
              className={`min-w-0 cursor-pointer bg-transparent text-right text-sm outline-none ${assetId ? '' : 'text-muted'}`}
            >
              {!assetId && (
                <option value="" disabled>
                  {assetOptions.length ? 'Pilih aset' : 'Belum ada aset'}
                </option>
              )}
              {assetOptions.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-sm font-medium">Tanggal</span>
            <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="bg-transparent text-right text-sm text-muted outline-none" />
          </label>
          <label className="flex items-center justify-between gap-4 px-4 py-3">
            <span className="text-sm font-medium">Catatan</span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Tambah catatan"
              className="min-w-0 flex-1 bg-transparent text-right text-sm outline-none placeholder:text-muted"
            />
          </label>
        </div>

        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Keypad nominal">
          {KEYS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setAmount((a) => applyKey(a, k))}
              aria-label={k === 'back' ? 'Hapus digit' : k}
              className="grid h-13 place-items-center rounded-2xl bg-card text-xl font-medium shadow-card transition-transform active:scale-95 active:bg-line"
            >
              {k === 'back' ? <Delete className="size-6" /> : k}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={save}
          disabled={!canSave}
          className="h-14 rounded-full bg-brand font-semibold text-brand-ink transition-opacity disabled:bg-card disabled:text-muted disabled:shadow-card"
        >
          {amount <= 0 ? 'Masukkan nominal' : !categoryId ? 'Pilih kategori' : !assetOk ? 'Pilih aset' : 'Simpan'}
        </button>
      </div>
    </dialog>
  )
}
