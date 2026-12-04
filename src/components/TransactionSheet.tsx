import { useEffect, useRef, useState, type FormEvent } from 'react'
import { deleteTransaction, saveTransaction, type Category, type Transaction, type TxType } from '../db'
import { formatAmountInput, parseAmount } from '../lib/money'
import { todayISO } from '../lib/date'

interface Props {
  /** undefined = tertutup, null = transaksi baru, objek = edit */
  editing: Transaction | null | undefined
  categories: Category[]
  onClose: () => void
}

export function TransactionSheet({ editing, categories, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [type, setType] = useState<TxType>('expense')
  const [amount, setAmount] = useState(0)
  const [categoryId, setCategoryId] = useState('')
  const [date, setDate] = useState(todayISO())
  const [note, setNote] = useState('')

  useEffect(() => {
    const d = ref.current!
    if (editing === undefined) return d.close()
    setType(editing?.type ?? 'expense')
    setAmount(editing?.amount ?? 0)
    setCategoryId(editing?.categoryId ?? '')
    setDate(editing?.date ?? todayISO())
    setNote(editing?.note ?? '')
    if (!d.open) d.showModal()
  }, [editing])

  // kategori arsip tetap tampil kalau sedang dipakai transaksi yang diedit
  const options = categories.filter((c) => c.type === type && (!c.archivedAt || c.id === editing?.categoryId))

  function changeType(t: TxType) {
    setType(t)
    if (categories.find((c) => c.id === categoryId)?.type !== t) setCategoryId('')
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (amount <= 0 || !categoryId || !date) return
    await saveTransaction({ id: editing?.id, type, amount, categoryId, date, note: note.trim() })
    onClose()
  }

  async function remove() {
    if (!editing || !confirm('Hapus transaksi ini?')) return
    await deleteTransaction(editing.id)
    onClose()
  }

  const seg = (active: boolean) =>
    `flex-1 rounded-lg py-2 text-sm font-medium ${active ? 'bg-white shadow dark:bg-zinc-700' : 'text-zinc-500'}`
  const field = 'w-full rounded-xl bg-zinc-100 px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500 dark:bg-zinc-800'

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={editing ? 'Edit transaksi' : 'Tambah transaksi'}
      className="mx-auto mt-auto mb-0 w-full max-w-[480px] max-h-[90dvh] rounded-t-2xl bg-white p-0 text-zinc-900 backdrop:bg-black/60 dark:bg-zinc-900 dark:text-zinc-100"
    >
      <form onSubmit={submit} className="flex flex-col gap-4 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{editing ? 'Edit transaksi' : 'Tambah transaksi'}</h2>
          <button type="button" onClick={onClose} className="text-sm text-zinc-500">
            Batal
          </button>
        </div>

        <div className="flex gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-800" role="group" aria-label="Jenis">
          <button type="button" className={seg(type === 'expense')} aria-pressed={type === 'expense'} onClick={() => changeType('expense')}>
            Pengeluaran
          </button>
          <button type="button" className={seg(type === 'income')} aria-pressed={type === 'income'} onClick={() => changeType('income')}>
            Pemasukan
          </button>
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-sm text-zinc-500">Nominal</span>
          <div className="flex items-center rounded-xl bg-zinc-100 px-4 focus-within:ring-2 focus-within:ring-emerald-500 dark:bg-zinc-800">
            <span className="text-zinc-500">Rp</span>
            <input
              autoFocus
              inputMode="numeric"
              placeholder="0"
              value={formatAmountInput(amount)}
              onChange={(e) => setAmount(parseAmount(e.target.value))}
              className="w-full bg-transparent px-2 py-3 text-2xl font-semibold outline-none"
            />
          </div>
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-sm text-zinc-500">Kategori</legend>
          <div className="flex flex-wrap gap-2">
            {options.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={categoryId === c.id}
                onClick={() => setCategoryId(c.id)}
                className={`rounded-full px-4 py-2 text-sm ${
                  categoryId === c.id ? 'bg-emerald-600 text-white' : 'bg-zinc-100 dark:bg-zinc-800'
                }`}
              >
                {c.name}
              </button>
            ))}
            {options.length === 0 && <p className="text-sm text-zinc-500">Belum ada kategori. Tambah di Pengaturan.</p>}
          </div>
        </fieldset>

        <label className="flex flex-col gap-1">
          <span className="text-sm text-zinc-500">Tanggal</span>
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={field} />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-sm text-zinc-500">Catatan (opsional)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} className={field} />
        </label>

        <button
          type="submit"
          disabled={amount <= 0 || !categoryId}
          className="rounded-xl bg-emerald-600 py-3 font-semibold text-white disabled:opacity-40"
        >
          Simpan
        </button>
        {editing && (
          <button type="button" onClick={remove} className="py-2 text-sm font-medium text-red-500">
            Hapus transaksi
          </button>
        )}
      </form>
    </dialog>
  )
}
