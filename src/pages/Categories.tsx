import { useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { addCategory, archiveCategory, renameCategory, type Category, type TxType } from '../db'
import { CategoryTile, Segmented } from '../components/ui'
import { ask } from '../components/ConfirmDialog'

export function Categories({ categories }: { categories: Category[] }) {
  const [type, setType] = useState<TxType>('expense')
  const [name, setName] = useState('')
  const active = categories.filter((c) => c.type === type && !c.archivedAt)

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    await addCategory(name.trim(), type)
    setName('')
  }

  return (
    <div className="flex flex-col gap-6 px-5 pt-4 pb-6">
      <h1 className="text-[22px] font-bold tracking-tight">Kategori</h1>

      <Segmented
        label="Jenis kategori"
        value={type}
        onChange={setType}
        options={[
          ['expense', 'Pengeluaran'],
          ['income', 'Pemasukan'],
        ]}
      />

      <ul className="divide-y divide-line rounded-2xl bg-card shadow-card">
        {active.map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-2 pr-2 pl-4">
            <CategoryTile id={c.id} name={c.name} size="sm" />
            <input
              defaultValue={c.name}
              aria-label={`Nama kategori ${c.name}`}
              onBlur={(e) => {
                const v = e.target.value.trim()
                if (!v) e.target.value = c.name
                else if (v !== c.name) renameCategory(c.id, v)
              }}
              className="min-w-0 flex-1 bg-transparent py-2 font-medium outline-none"
            />
            <button
              onClick={async () => {
                const ok = await ask({
                  title: `Hapus kategori "${c.name}"?`,
                  message: 'Kategori tidak muncul lagi di pilihan. Transaksi lama tetap menyimpan kategorinya.',
                  confirmLabel: 'Hapus',
                  tone: 'danger',
                  icon: Trash2,
                })
                if (ok) archiveCategory(c.id)
              }}
              aria-label={`Hapus kategori ${c.name}`}
              className="grid size-10 place-items-center rounded-full text-muted hover:bg-line hover:text-expense"
            >
              <Trash2 className="size-[18px]" />
            </button>
          </li>
        ))}
        <li>
          <form onSubmit={add} className="flex items-center gap-3 py-2 pr-2 pl-4">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand" aria-hidden>
              <Plus className="size-4" />
            </span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Kategori baru"
              aria-label={`Kategori ${type === 'income' ? 'pemasukan' : 'pengeluaran'} baru`}
              className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-muted"
            />
            <button type="submit" disabled={!name.trim()} className="rounded-full px-4 py-2 text-sm font-medium text-brand disabled:text-muted">
              Tambah
            </button>
          </form>
        </li>
      </ul>
      <p className="px-1 text-xs text-muted">Ketuk nama untuk mengubahnya. Kategori yang dihapus tetap tampil di transaksi lama.</p>
    </div>
  )
}
