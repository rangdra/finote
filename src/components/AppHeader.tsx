import { Moon, Sun } from 'lucide-react'
import { usePendingCount } from '../hooks'
import { useSyncState } from '../sync'
import { timeAgo } from '../lib/date'
import { Switch } from '@/components/ui/switch'

/** Header di semua halaman: logo, status sinkron, switch gelap/terang. */
export function AppHeader({ isDark, onDarkChange }: { isDark: boolean; onDarkChange: (dark: boolean) => void }) {
  const pending = usePendingCount()
  const { lastSync, syncing } = useSyncState()

  const syncText = syncing
    ? 'Menyinkronkan…'
    : pending
      ? `${pending} belum tersinkron`
      : lastSync
        ? `Tersinkron ${timeAgo(lastSync)}`
        : 'Belum tersinkron'

  return (
    <header className="flex items-center gap-3 px-5 pt-4 pb-2">
      <img src="/favicon.svg" alt="" className="size-10 rounded-xl" />
      <div className="min-w-0 flex-1">
        <p className="text-[20px] leading-tight font-bold tracking-tight text-primary">My Finote</p>
        <p className={`truncate text-[11px] font-medium uppercase tracking-[0.08em] ${pending && !syncing ? 'text-pending' : 'text-muted-foreground'}`}>
          {syncText}
        </p>
      </div>
      <Switch size="lg" checked={isDark} onCheckedChange={onDarkChange} aria-label="Mode gelap">
        {isDark ? <Moon className="size-4 text-primary" /> : <Sun className="size-4 text-amber-500" />}
      </Switch>
    </header>
  )
}
