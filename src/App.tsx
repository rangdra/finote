import { useState } from 'react'
import type { Transaction } from './db'
import { useCategories, useSession, useTheme } from './hooks'
import { monthOf, todayISO } from './lib/date'
import { Home } from './pages/Home'
import { Reports } from './pages/Reports'
import { Settings } from './pages/Settings'
import { Login } from './pages/Login'
import { TransactionSheet } from './components/TransactionSheet'

type Tab = 'home' | 'reports' | 'settings'

const TABS: [Tab, string, string][] = [
  ['home', 'Beranda', 'M3 11l9-8 9 8v10a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1z'],
  ['reports', 'Laporan', 'M4 20V10M10 20V4M16 20v-7M22 20H2'],
  ['settings', 'Pengaturan', 'M4 6h16M4 12h16M4 18h16'],
]

export default function App() {
  const [tab, setTab] = useState<Tab>('home')
  const [month, setMonth] = useState(() => monthOf(todayISO()))
  const [editing, setEditing] = useState<Transaction | null | undefined>(undefined)
  const [theme, setTheme] = useTheme()
  const categories = useCategories()
  const session = useSession()

  const shell = 'mx-auto min-h-dvh max-w-[480px] bg-white pt-[env(safe-area-inset-top)] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100'
  if (session === undefined) return <div className={shell} />
  if (!session) return <div className={shell}><Login /></div>

  return (
    <div className={`${shell} pb-[calc(4rem+env(safe-area-inset-bottom))]`}>
      <main>
        {tab === 'home' && <Home month={month} setMonth={setMonth} categories={categories.byId} onEdit={setEditing} />}
        {tab === 'reports' && <Reports month={month} setMonth={setMonth} categories={categories.byId} />}
        {tab === 'settings' && <Settings theme={theme} setTheme={setTheme} categories={categories.list} email={session.user.email ?? ''} />}
      </main>

      {tab === 'home' && (
        <button
          onClick={() => setEditing(null)}
          aria-label="Tambah transaksi"
          className="fixed bottom-[calc(5rem+env(safe-area-inset-bottom))] right-[max(1rem,calc(50vw-240px+1rem))] grid size-14 place-items-center rounded-full bg-emerald-600 text-3xl text-white shadow-lg active:scale-95"
        >
          +
        </button>
      )}

      <nav className="fixed inset-x-0 bottom-0 mx-auto flex max-w-[480px] border-t border-zinc-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/90">
        {TABS.map(([id, label, d]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            aria-current={tab === id ? 'page' : undefined}
            className={`flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs ${
              tab === id ? 'text-emerald-600 dark:text-emerald-400' : 'text-zinc-500'
            }`}
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={d} />
            </svg>
            {label}
          </button>
        ))}
      </nav>

      <TransactionSheet editing={editing} categories={categories.list} onClose={() => setEditing(undefined)} />
    </div>
  )
}
