import { useState, type FormEvent } from 'react'
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import {
  addAsset,
  addCategory,
  archiveAsset,
  archiveCategory,
  renameAsset,
  renameCategory,
  reorderCategories,
  type Asset,
  type Category,
  type TxType,
} from '../db'
import { CategoryTile, Segmented } from '../components/common'
import { ask } from '../components/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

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

  // urutan ini yang dipakai chip kategori di form transaksi
  function move(i: number, dir: -1 | 1) {
    const ids = items.map((x) => x.id)
    ;[ids[i], ids[i + dir]] = [ids[i + dir], ids[i]]
    reorderCategories(ids)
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

      <ul className="divide-y divide-border rounded-2xl bg-card shadow-card">
        {items.map((c, i) => (
          <li key={c.id} className="flex items-center gap-3 py-2 pr-2 pl-4">
            <CategoryTile id={c.id} name={c.name} size="sm" />
            <Input
              defaultValue={c.name}
              aria-label={`Nama ${LABEL[kind]} ${c.name}`}
              onBlur={(e) => {
                const v = e.target.value.trim()
                if (!v) e.target.value = c.name
                else if (v !== c.name) rename(c.id, v)
              }}
              className="h-10 min-w-0 flex-1 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent font-medium"
            />
            {!isAsset && (
              <div className="flex shrink-0">
                <Button variant="ghost" size="icon" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Naikkan ${c.name}`} className="text-muted-foreground">
                  <ChevronUp className="size-[18px]" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => move(i, 1)}
                  disabled={i === items.length - 1}
                  aria-label={`Turunkan ${c.name}`}
                  className="text-muted-foreground"
                >
                  <ChevronDown className="size-[18px]" />
                </Button>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon-lg"
              onClick={() => remove(c)}
              aria-label={`Hapus ${LABEL[kind]} ${c.name}`}
              className="text-muted-foreground hover:text-expense"
            >
              <Trash2 className="size-[18px]" />
            </Button>
          </li>
        ))}
        <li>
          <form onSubmit={add} className="flex items-center gap-3 py-2 pr-2 pl-4">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-primary" aria-hidden>
              <Plus className="size-4" />
            </span>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isAsset ? 'Aset baru' : 'Kategori baru'}
              aria-label={`Tambah ${LABEL[kind]}`}
              className="h-10 min-w-0 flex-1 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent"
            />
            <Button type="submit" variant="ghost" disabled={!name.trim()} className="text-primary hover:text-primary">
              Tambah
            </Button>
          </form>
        </li>
      </ul>
      <p className="px-1 text-xs text-muted-foreground">Ketuk nama untuk mengubahnya{isAsset ? '' : ', panah untuk mengatur urutan di form transaksi'}. Data yang dihapus tetap tampil di transaksi lama.</p>
    </div>
  )
}
