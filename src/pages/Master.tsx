import { useState, type FormEvent } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import {
  addAsset,
  addCategory,
  archiveAsset,
  archiveCategory,
  renameAsset,
  renameCategory,
  type Asset,
  type Category,
  type TxType,
} from '../db'
import { CategoryTile, Segmented } from '../components/ui'
import { ask } from '../components/ConfirmDialog'

type Kind = TxType | 'asset'

const LABEL: Record<Kind, string> = { expense: 'kategori pengeluaran', income: 'kategori pemasukan', asset: 'aset' }

export function Master({ categories, assets }: { categories: Category[]; assets: Asset[] }) {
  const [kind, setKind] = useState<Kind>('expense')
  const [name, setName] = useState('')
  const isAsset = kind === 'asset'
  const items: { id: string; name: string }[] = isAsset
    ? assets.filter((a) => !a.archivedAt)
    : categories.filter((c) => c.type === kind && !c.archivedAt)
  const rename = isAsset ? renameAsset : renameCategory
  const archive = isAsset ? archiveAsset : archiveCategory

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    await (kind === 'asset' ? addAsset(name.trim()) : addCategory(name.trim(), kind))
    setName('')
  }

  async function remove(item: { id: string; name: string }) {
    const ok = await ask({
      title: `Hapus ${isAsset ? 'aset' : 'kategori'} "${item.name}"?`,
      message: `${isAsset ? 'Aset' : 'Kategori'} tidak muncul lagi di pilihan. Transaksi lama tetap menyimpan namanya.`,
      confirmLabel: 'Hapus',
      tone: 'danger',
      icon: Trash2,
    })
    if (ok) archive(item.id)
  }

  return (
    <div className="flex flex-col gap-6 px-5 pt-4 pb-6">
      <h1 className="text-[22px] font-bold tracking-tight">Master</h1>

      <Segmented
        label="Jenis data master"
        value={kind}
        onChange={(k) => {
          setKind(k)
          setName('')
        }}
        options={[
          ['expense', 'Pengeluaran'],
          ['income', 'Pemasukan'],
          ['asset', 'Aset'],
        ]}
      />

      <ul className="divide-y divide-line rounded-2xl bg-card shadow-card">
        {items.map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-2 pr-2 pl-4">
            <CategoryTile id={c.id} name={c.name} size="sm" />
            <input
              defaultValue={c.name}
              aria-label={`Nama ${LABEL[kind]} ${c.name}`}
              onBlur={(e) => {
                const v = e.target.value.trim()
                if (!v) e.target.value = c.name
                else if (v !== c.name) rename(c.id, v)
              }}
              className="min-w-0 flex-1 bg-transparent py-2 font-medium outline-none"
            />
            <button
              onClick={() => remove(c)}
              aria-label={`Hapus ${LABEL[kind]} ${c.name}`}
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
              placeholder={isAsset ? 'Aset baru' : 'Kategori baru'}
              aria-label={`Tambah ${LABEL[kind]}`}
              className="min-w-0 flex-1 bg-transparent py-2 outline-none placeholder:text-muted"
            />
            <button type="submit" disabled={!name.trim()} className="rounded-full px-4 py-2 text-sm font-medium text-brand disabled:text-muted">
              Tambah
            </button>
          </form>
        </li>
      </ul>
      <p className="px-1 text-xs text-muted">Ketuk nama untuk mengubahnya. Data yang dihapus tetap tampil di transaksi lama.</p>
    </div>
  )
}
