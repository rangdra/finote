import { CloudCheck, CloudUpload, LogOut, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { activeTransactionCount, clearAllTransactions } from '../db'
import { usePendingCount, type ThemeMode } from '../hooks'
import { logout, sync, useSyncState } from '../sync'
import { SectionTitle, Segmented } from '../components/ui'
import { ImportCard } from '../components/ImportCard'
import { ask } from '../components/ConfirmDialog'

interface Props {
  theme: ThemeMode
  setTheme: (m: ThemeMode) => void
  email: string
}

export function Settings({ theme, setTheme, email }: Props) {
  const pending = usePendingCount()
  const { syncing, lastSync, error } = useSyncState()

  async function onLogout() {
    const ok = await ask({
      title: pending ? 'Ada data belum tersinkron' : 'Logout?',
      message: pending
        ? `${pending} perubahan belum naik ke cloud dan akan hilang jika logout sekarang. Sinkronkan dulu jika masih online.`
        : 'Data di perangkat ini akan dihapus. Data di cloud tetap aman dan kembali saat login lagi.',
      confirmLabel: pending ? 'Tetap logout' : 'Logout',
      tone: 'danger',
      icon: LogOut,
    })
    if (ok) await logout()
  }

  const [cleared, setCleared] = useState('')
  async function onClearAll() {
    const n = await activeTransactionCount()
    if (!n) return setCleared('Belum ada transaksi untuk dihapus.')
    const ok = await ask({
      title: `Hapus ${n} transaksi?`,
      message: 'Semua pemasukan dan pengeluaran dihapus permanen dari perangkat ini, cloud, dan perangkat lain. Kategori tetap ada.',
      confirmLabel: 'Hapus semua',
      tone: 'danger',
      icon: Trash2,
    })
    if (!ok) return
    await clearAllTransactions()
    setCleared(`${n} transaksi dihapus.`)
  }

  return (
    <div className="flex flex-col gap-6 px-5 pt-4 pb-6">
      <h1 className="text-[22px] font-bold tracking-tight">Pengaturan</h1>

      <section className="flex flex-col gap-3">
        <SectionTitle>Tema</SectionTitle>
        <Segmented
          label="Tema"
          value={theme}
          onChange={setTheme}
          options={[
            ['light', 'Terang'],
            ['dark', 'Gelap'],
            ['system', 'Sistem'],
          ]}
        />
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Sinkron</SectionTitle>
        <div className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-card">
          <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${pending ? 'bg-pending/15 text-pending' : 'bg-brand-soft text-brand'}`} aria-hidden>
            {pending ? <CloudUpload className="size-5" /> : <CloudCheck className="size-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{pending ? `${pending} perubahan belum tersinkron` : 'Semua data tersinkron'}</p>
            <p className="text-sm text-muted">
              Terakhir: {lastSync ? new Date(lastSync).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'belum pernah'}
            </p>
            {error && (
              <p role="alert" className="mt-1 text-sm text-expense">
                Gagal sinkron: {error}
              </p>
            )}
          </div>
          <button
            onClick={() => sync()}
            disabled={syncing}
            aria-label="Sinkron sekarang"
            className="grid size-10 shrink-0 place-items-center rounded-full text-brand hover:bg-brand-soft disabled:text-muted"
          >
            <RefreshCw className={`size-5 ${syncing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Data</SectionTitle>
        <ImportCard />
        <div className="rounded-2xl bg-card shadow-card">
          <button onClick={onClearAll} className="flex w-full items-center gap-2 px-4 py-3.5 text-sm font-medium text-expense">
            <Trash2 className="size-[18px]" />
            Hapus semua transaksi
          </button>
          {cleared && (
            <p role="status" className="border-t border-line px-4 py-3 text-sm text-muted">
              {cleared}
            </p>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Akun</SectionTitle>
        <div className="divide-y divide-line rounded-2xl bg-card shadow-card">
          <p className="truncate px-4 py-3.5 text-sm">{email}</p>
          <button onClick={onLogout} className="flex w-full items-center gap-2 px-4 py-3.5 text-sm font-medium text-expense">
            <LogOut className="size-[18px]" />
            Logout
          </button>
        </div>
      </section>
    </div>
  )
}
