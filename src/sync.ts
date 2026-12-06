import { useSyncExternalStore } from 'react'
import { createClient } from '@supabase/supabase-js'
import { liveQuery } from 'dexie'
import { db } from './db'
import { fromRemote, remoteWins, toRemote } from './lib/remote'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!url || !key) throw new Error('VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY belum diisi (lihat .env.example)')

export const supabase = createClient(url, key)

// urutan penting: kategori & aset dulu karena transaksi punya foreign key ke keduanya
const TABLES = ['categories', 'assets', 'transactions'] as const
type Table = (typeof TABLES)[number]
const PAGE = 1000

// ---- status sinkron (store kecil untuk UI) ----
interface SyncState {
  syncing: boolean
  lastSync: string | null
  error: string | null
}
let state: SyncState = { syncing: false, lastSync: localStorage.getItem('lastSync'), error: null }
const listeners = new Set<() => void>()
const setState = (p: Partial<SyncState>) => {
  state = { ...state, ...p }
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l))
export const useSyncState = () => useSyncExternalStore(subscribe, () => state)

export const pendingCount = async () => {
  let n = 0
  for (const t of TABLES) n += await db.table(t).where('dirty').equals(1).count()
  return n
}

// ---- sinkron ----
let running: Promise<void> | null = null
let again = false

/** Jalankan sinkron; kalau sedang berjalan, dijadwalkan sekali lagi setelah selesai. */
export function sync(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    do {
      again = false
      await syncOnce()
    } while (again)
  })().finally(() => (running = null))
  return running
}

async function syncOnce() {
  const { data } = await supabase.auth.getSession()
  if (!data.session || !navigator.onLine) return
  setState({ syncing: true, error: null })
  try {
    for (const t of TABLES) await push(t, data.session.user.id)
    for (const t of TABLES) await pull(t)
    const now = new Date().toISOString()
    localStorage.setItem('lastSync', now)
    setState({ lastSync: now })
  } catch (e) {
    setState({ error: e instanceof Error ? e.message : String((e as { message?: string })?.message ?? e) })
  } finally {
    setState({ syncing: false })
  }
}

async function push(t: Table, userId: string) {
  const table = db.table(t)
  const rows: { id: string; updatedAt: string }[] = await table.where('dirty').equals(1).toArray()
  for (let i = 0; i < rows.length; i += 500) {
    const chunk = rows.slice(i, i + 500)
    const { error } = await supabase.from(t).upsert(chunk.map((r) => toRemote(r, userId)), { onConflict: 'user_id,id' })
    if (error) throw error
    // hanya bersihkan dirty jika baris tidak diubah lagi selama upload
    await db.transaction('rw', table, async () => {
      for (const r of chunk) {
        const cur = await table.get(r.id)
        if (cur?.updatedAt === r.updatedAt) await table.update(r.id, { dirty: 0 })
      }
    })
  }
}

async function pull(t: Table) {
  const table = db.table(t)
  const cursorKey = `cursor:${t}`
  const cursor = localStorage.getItem(cursorKey)
  // shortcut: mundur 5 menit dari cursor untuk menutup celah commit yang lambat; cukup untuk 1 pengguna
  const since = cursor ? new Date(Date.parse(cursor) - 5 * 60_000).toISOString() : new Date(0).toISOString()
  let newest = cursor
  for (let page = 0; ; page++) {
    const { data, error } = await supabase
      .from(t)
      .select('*')
      .gt('server_updated_at', since)
      .order('server_updated_at')
      .range(page * PAGE, page * PAGE + PAGE - 1)
    if (error) throw error
    await db.transaction('rw', table, async () => {
      for (const r of data) {
        const remote = fromRemote<{ id: string; updatedAt: string }>(r)
        if (remoteWins(await table.get(remote.id), remote)) await table.put(remote)
      }
    })
    if (data.length) newest = data[data.length - 1].server_updated_at
    if (data.length < PAGE) break
  }
  if (newest) localStorage.setItem(cursorKey, newest)
}

/** Sinkron saat app dibuka, kembali ke foreground, online, login, dan setiap ada perubahan lokal. */
export function startAutoSync() {
  const run = () => void sync()
  addEventListener('online', run)
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && run())
  liveQuery(pendingCount).subscribe((n) => n > 0 && run())
  // jangan panggil API supabase langsung di dalam callback auth (bisa deadlock)
  supabase.auth.onAuthStateChange((event) => event === 'SIGNED_IN' && setTimeout(run))
  run()
}

export async function logout() {
  // berhenti kirim pengingat ke perangkat ini; gagal (offline) tidak menghalangi logout
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    const sub = await reg?.pushManager?.getSubscription()
    if (sub) {
      await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
      await sub.unsubscribe()
    }
  } catch {
    /* abaikan */
  }
  await supabase.auth.signOut({ scope: 'local' })
  await Promise.all(TABLES.map((t) => db.table(t).clear()))
  for (const k of ['lastSync', ...TABLES.map((t) => `cursor:${t}`)]) localStorage.removeItem(k)
  setState({ lastSync: null, error: null })
}
