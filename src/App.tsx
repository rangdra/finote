import { useState } from 'react'
import { ChartPie, House, Plus, Settings as SettingsIcon, Shapes, type LucideIcon } from 'lucide-react'
import type { Transaction } from './db'
import { useAssets, useCategories, useSession, useTheme } from './hooks'
import { monthOf, todayISO } from './lib/date'
import { Home } from './pages/Home'
import { Reports } from './pages/Reports'
import { Master } from './pages/Master'
import { Settings } from './pages/Settings'
import { Login } from './pages/Login'
import { TransactionSheet } from './components/TransactionSheet'
import { ConfirmHost } from './components/ConfirmDialog'
import { AppHeader } from './components/AppHeader'
import { Button } from '@/components/ui/button'

type Tab = 'home' | 'reports' | 'master' | 'settings'

const LEFT: [Tab, string, LucideIcon][] = [
  ['home', 'Beranda', House],
  ['reports', 'Laporan', ChartPie],
]
const RIGHT: [Tab, string, LucideIcon][] = [
  ['master', 'Master', Shapes],
  ['settings', 'Pengaturan', SettingsIcon],
]

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [month, setMonth] = useState(() => monthOf(todayISO()))
  const [editing, setEditing] = useState<Transaction | null | undefined>(undefined)
  const [scrollTo, setScrollTo] = useState<string | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null)
  const [, setTheme, isDark] = useTheme()
  const categories = useCategories()
  const assets = useAssets()
  const session = useSession()

  const shell = 'mx-auto min-h-dvh max-w-[480px] bg-background pt-[env(safe-area-inset-top)] text-foreground'
  if (session === undefined) return <div className={shell} />
  if (!session)
    return (
      <div className={shell}>
        <Login />
      </div>
    )

  const tabButton = ([id, label, Icon]: [Tab, string, LucideIcon]) => (
    <button
      key={id}
      onClick={() => setTab(id)}
      aria-current={tab === id ? 'page' : undefined}
      className={`flex flex-1 flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
        tab === id ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
      }`}
    >
      <Icon className="size-[22px]" strokeWidth={tab === id ? 2.4 : 1.8} />
      {label}
    </button>
  )

  return (
    <div className={`${shell} pb-[calc(5rem+env(safe-area-inset-bottom))]`}>
      <AppHeader isDark={isDark} onDarkChange={(dark) => setTheme(dark ? 'dark' : 'light')} />
      <main>
        {tab === 'home' && (
          <Home
            month={month}
            setMonth={setMonth}
            categories={categories.byId}
            assets={assets.byId}
            onEdit={setEditing}
            onAdd={() => setEditing(null)}
            onSeeReport={() => setTab('reports')}
            scrollTo={scrollTo}
            onScrolled={() => setScrollTo(null)}
            categoryFilter={categoryFilter}
            onClearFilter={() => setCategoryFilter(null)}
          />
        )}
        {tab === 'reports' && (
          <Reports
            month={month}
            setMonth={setMonth}
            categories={categories.byId}
            onPickCategory={(id) => {
              setCategoryFilter(id)
              setTab('home')
              window.scrollTo(0, 0)
            }}
          />
        )}
        {tab === 'master' && <Master categories={categories.list} assets={assets.list} />}
        {tab === 'settings' && <Settings email={session.user.email ?? ''} />}
      </main>

      <nav className="fixed inset-x-0 bottom-0 mx-auto max-w-[480px] rounded-t-3xl bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-12px_rgb(21_21_40/0.15)] dark:border-t dark:border-border dark:shadow-none">
        <div className="flex h-[68px] items-stretch px-2">
          {LEFT.map(tabButton)}
          <div className="flex w-20 shrink-0 justify-center">
            <Button
              onClick={() => setEditing(null)}
              aria-label="Tambah transaksi"
              className="-mt-6 size-16 shadow-fab ring-6 ring-background active:scale-95 [&_svg:not([class*='size-'])]:size-7"
            >
              <Plus strokeWidth={2.4} />
            </Button>
          </div>
          {RIGHT.map(tabButton)}
        </div>
      </nav>

      <TransactionSheet editing={editing} categories={categories.list} assets={assets.list} onClose={() => setEditing(undefined)}
        onSaved={(date) => {
          setTab('home')
          setCategoryFilter(null) // grup tanggal tujuan scroll bisa tersembunyi oleh filter
          setMonth(monthOf(date))
          setScrollTo(date)
        }}
      />
      <ConfirmHost />
    </div>
  )
}
