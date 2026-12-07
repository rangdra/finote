import { CloudCheck, CloudUpload, LogOut, RefreshCw, RotateCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { activeTransactionCount, clearAllTransactions } from '../db'
import { usePendingCount } from '../hooks'
import { logout, sync, useSyncState } from '../sync'
import { SectionTitle } from '../components/common'
import { ImportCard } from '../components/ImportCard'
import { InstallCard } from '../components/InstallCard'
import { ReminderCard } from '../components/ReminderCard'
import { ask } from '../components/ConfirmDialog'
import { Button } from '@/components/ui/button'

interface Props {
  email: string
}

export function Settings({ email }: Props) {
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

  const [refreshing, setRefreshing] = useState(false)
  // PWA di HP sering lanjut dari memori tanpa cek service worker baru: paksa cek, tunggu versi baru aktif, lalu reload
  async function onRefreshApp() {
    setRefreshing(true)
    const reg = await navigator.serviceWorker?.getRegistration().catch(() => undefined)
    if (reg) {
      await reg.update().catch(() => {}) // offline: tetap reload dari cache
      const sw = reg.installing ?? reg.waiting
      if (sw)
        await new Promise<void>((done) => {
          const check = () => (sw.state === 'activated' || sw.state === 'redundant') && done()
          sw.addEventListener('statechange', check)
          check()
        })
    }
    location.reload()
  }

  return (
    <div className="flex flex-col gap-6 px-5 pt-4 pb-6">
      <h1 className="text-[22px] font-bold tracking-tight">Pengaturan</h1>

      <InstallCard />
      <ReminderCard />

      <section className="flex flex-col gap-3">
        <SectionTitle>Sinkron</SectionTitle>
        <div className="flex items-center gap-3 rounded-2xl bg-card p-4 shadow-card">
          <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${pending ? 'bg-pending/15 text-pending' : 'bg-accent text-primary'}`} aria-hidden>
            {pending ? <CloudUpload className="size-5" /> : <CloudCheck className="size-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{pending ? `${pending} perubahan belum tersinkron` : 'Semua data tersinkron'}</p>
            <p className="text-sm text-muted-foreground">
              Terakhir: {lastSync ? new Date(lastSync).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'belum pernah'}
            </p>
            {error && (
              <p role="alert" className="mt-1 text-sm text-expense">
                Gagal sinkron: {error}
              </p>
            )}
          </div>
          <Button variant="ghost" size="icon-lg" onClick={() => sync()} disabled={syncing} aria-label="Sinkron sekarang" className="text-primary">
            <RefreshCw className={`size-5 ${syncing ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Data</SectionTitle>
        <ImportCard />
        <div className="rounded-2xl bg-card shadow-card">
          <Button onClick={onClearAll} variant="ghost" className="h-12 w-full justify-start rounded-2xl px-4 text-expense hover:bg-transparent hover:text-expense [&_svg]:size-[18px]">
            <Trash2 />
            Hapus semua transaksi
          </Button>
          {cleared && (
            <p role="status" className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
              {cleared}
            </p>
          )}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <SectionTitle>Akun</SectionTitle>
        <div className="divide-y divide-border rounded-2xl bg-card shadow-card">
          <p className="truncate px-4 py-3.5 text-sm">{email}</p>
          <Button onClick={onLogout} variant="ghost" className="h-12 w-full justify-start rounded-2xl px-4 text-expense hover:bg-transparent hover:text-expense [&_svg]:size-[18px]">
            <LogOut />
            Logout
          </Button>
        </div>
      </section>
      <div className="flex flex-col items-center gap-1">
        <Button variant="ghost" onClick={onRefreshApp} disabled={refreshing} className="text-primary">
          <RotateCw className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Memperbarui…' : 'Refresh aplikasi'}
        </Button>
        <p className="text-center text-xs text-muted-foreground">My Finote v{__APP_VERSION__}</p>
      </div>
    </div>
  )
}
