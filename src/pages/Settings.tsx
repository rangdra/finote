import { useState, type FormEvent } from 'react'
import { addCategory, archiveCategory, renameCategory, type Category, type TxType } from '../db'
import { usePendingCount, type ThemeMode } from '../hooks'
import { logout, sync, useSyncState } from '../sync'

interface Props {
  theme: ThemeMode
  setTheme: (m: ThemeMode) => void
  categories: Category[]
  email: string
}

const THEMES: [ThemeMode, string][] = [
  ['light', 'Terang'],
  ['dark', 'Gelap'],
  ['system', 'Sistem'],
]

export function Settings({ theme, setTheme, categories, email }: Props) {
  const pending = usePendingCount()
  const { syncing, lastSync, error } = useSyncState()

  async function onLogout() {
    const msg = pending
      ? `Ada ${pending} perubahan belum tersinkron dan akan HILANG jika logout sekarang. Tetap logout?`
      : 'Logout? Data di perangkat ini akan dihapus (data di cloud tetap aman).'
    if (confirm(msg)) await logout()
  }

  return (
    <div className="flex flex-col gap-6 p-4">
      <h1 className="text-xl font-semibold">Pengaturan</h1>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-zinc-500">Tema</h2>
        <div className="flex gap-1 rounded-xl bg-zinc-100 p-1 dark:bg-zinc-900" role="group" aria-label="Tema">
          {THEMES.map(([m, label]) => (
            <button
              key={m}
              aria-pressed={theme === m}
              onClick={() => setTheme(m)}
              className={`flex-1 rounded-lg py-2 text-sm font-medium ${theme === m ? 'bg-white shadow dark:bg-zinc-700' : 'text-zinc-500'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <CategoryGroup title="Kategori pengeluaran" type="expense" categories={categories} />
      <CategoryGroup title="Kategori pemasukan" type="income" categories={categories} />

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-zinc-500">Sinkron</h2>
        <div className="flex flex-col gap-1 rounded-2xl bg-zinc-50 px-4 py-3 text-sm dark:bg-zinc-900">
          <div>{pending ? `${pending} perubahan belum tersinkron` : 'Semua data tersinkron'}</div>
          <div className="text-zinc-500">
            Terakhir sinkron: {lastSync ? new Date(lastSync).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'belum pernah'}
          </div>
          {error && <div role="alert" className="text-red-500">Gagal: {error}</div>}
          <button onClick={() => sync()} disabled={syncing} className="mt-1 self-start font-medium text-emerald-600 disabled:opacity-40">
            {syncing ? 'Menyinkronkan…' : 'Sinkron sekarang'}
          </button>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-zinc-500">Akun</h2>
        <div className="flex items-center justify-between rounded-2xl bg-zinc-50 px-4 py-3 text-sm dark:bg-zinc-900">
          <span className="truncate">{email}</span>
          <button onClick={onLogout} className="font-medium text-red-500">
            Logout
          </button>
        </div>
      </section>
    </div>
  )
}

function CategoryGroup({ title, type, categories }: { title: string; type: TxType; categories: Category[] }) {
  const [name, setName] = useState('')
  const active = categories.filter((c) => c.type === type && !c.archivedAt)

  async function add(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    await addCategory(name.trim(), type)
    setName('')
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-sm font-medium text-zinc-500">{title}</h2>
      <ul className="divide-y divide-zinc-100 rounded-2xl bg-zinc-50 dark:divide-zinc-800 dark:bg-zinc-900">
        {active.map((c) => (
          <li key={c.id} className="flex items-center gap-2 px-4 py-1">
            <input
              defaultValue={c.name}
              aria-label={`Nama kategori ${c.name}`}
              onBlur={(e) => {
                const v = e.target.value.trim()
                if (!v) e.target.value = c.name
                else if (v !== c.name) renameCategory(c.id, v)
              }}
              className="flex-1 bg-transparent py-2 outline-none"
            />
            <button
              onClick={() => confirm(`Hapus kategori "${c.name}"? Transaksi lama tetap menyimpan kategorinya.`) && archiveCategory(c.id)}
              className="px-2 py-2 text-sm text-red-500"
            >
              Hapus
            </button>
          </li>
        ))}
        <li>
          <form onSubmit={add} className="flex items-center gap-2 px-4 py-1">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Kategori baru"
              aria-label={`Tambah ${title.toLowerCase()}`}
              className="flex-1 bg-transparent py-2 outline-none"
            />
            <button type="submit" disabled={!name.trim()} className="px-2 py-2 text-sm font-medium text-emerald-600 disabled:opacity-40">
              Tambah
            </button>
          </form>
        </li>
      </ul>
    </section>
  )
}
