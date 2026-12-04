import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { Session } from '@supabase/supabase-js'
import { byCategoryOrder, db, type Asset, type Category } from './db'
import { pendingCount, supabase } from './sync'

export function useMonthTransactions(month: string) {
  return (
    useLiveQuery(
      () =>
        db.transactions
          .where('date')
          .between(`${month}-01`, `${month}-31`, true, true)
          .filter((t) => !t.deletedAt)
          .toArray(),
      [month],
    ) ?? []
  )
}

/** Semua kategori termasuk yang diarsipkan (transaksi lama tetap butuh namanya). */
export function useCategories() {
  const list = useLiveQuery(async () => (await db.categories.toArray()).sort(byCategoryOrder)) ?? []
  return { list, byId: new Map<string, Category>(list.map((c) => [c.id, c])) }
}

/** Semua aset termasuk yang diarsipkan (transaksi lama tetap butuh namanya). */
export function useAssets() {
  const list = useLiveQuery(() => db.assets.toCollection().sortBy('createdAt')) ?? []
  return { list, byId: new Map<string, Asset>(list.map((a) => [a.id, a])) }
}

export type ThemeMode = 'light' | 'dark' | 'system'

export function useTheme() {
  const [mode, setMode] = useState<ThemeMode>(() => (localStorage.getItem('theme') as ThemeMode) || 'system')
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))
  useEffect(() => {
    localStorage.setItem('theme', mode)
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const dark = mode === 'dark' || (mode === 'system' && mq.matches)
      document.documentElement.classList.toggle('dark', dark)
      setIsDark(dark)
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [mode])
  return [mode, setMode, isDark] as const
}

/** undefined = masih memuat, null = belum login */
export function useSession() {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}

export const usePendingCount = () => useLiveQuery(pendingCount) ?? 0
