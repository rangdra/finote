import { useEffect, useState } from 'react'
import { BellRing, Send } from 'lucide-react'
import { supabase } from '../sync'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'

const VAPID = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined
// iPhone: push hanya ada di aplikasi yang sudah di-"Tambah ke Layar Utama" (iOS 16.4+)
const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const toBytes = (b64url: string) => Uint8Array.from(atob(b64url.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

/** Pengingat 20.00 WIB kalau hari ini belum mencatat. Pengirimnya Edge Function daily-reminder. */
export function ReminderCard() {
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    if (!supported) return
    navigator.serviceWorker.ready.then((r) => r.pushManager.getSubscription()).then((s) => setOn(!!s))
  }, [])

  async function toggle(next: boolean) {
    setMsg('')
    if (!navigator.onLine) return setMsg('Butuh koneksi internet.')
    setBusy(true)
    try {
      const reg = await navigator.serviceWorker.ready
      if (next) {
        if ((await Notification.requestPermission()) !== 'granted') {
          setMsg('Izin notifikasi ditolak. Aktifkan lewat pengaturan perangkat.')
          return
        }
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(VAPID!) })
        const { endpoint, keys } = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } }
        const { error } = await supabase.from('push_subscriptions').upsert({ endpoint, p256dh: keys.p256dh, auth: keys.auth })
        if (error) {
          await sub.unsubscribe() // jangan biarkan langganan yang server tidak tahu
          throw error
        }
      } else {
        const sub = await reg.pushManager.getSubscription()
        if (sub) {
          const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
          if (error) throw error
          await sub.unsubscribe()
        }
      }
      setOn(next)
    } catch (e) {
      setMsg(`Gagal: ${e instanceof Error ? e.message : String(e)}`)
    } finally {
      setBusy(false)
    }
  }

  // push sungguhan lewat server (bukan notifikasi lokal), jadi seluruh jalur ikut teruji
  async function test() {
    setMsg('')
    setBusy(true)
    const { data, error } = await supabase.functions.invoke('daily-reminder', { body: { test: true } })
    setBusy(false)
    if (error) return setMsg(`Gagal: ${error.message}`)
    if (data?.sent) return setMsg('Terkirim. Notifikasi muncul dalam beberapa detik.')
    setMsg(
      data?.subscriptions
        ? `Gagal: server push menolak (${(data.errors ?? []).join('; ')})`
        : 'Gagal: perangkat ini belum terdaftar. Matikan lalu nyalakan lagi switch-nya.',
    )
  }

  const unavailable = !supported
    ? 'Di iPhone, pasang aplikasi ke layar utama dulu (iOS 16.4+), lalu buka dari sana.'
    : !VAPID
      ? 'Belum dikonfigurasi (VITE_VAPID_PUBLIC_KEY kosong).'
      : ''

  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-card p-4 shadow-card">
      <div className="flex items-center gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-primary" aria-hidden>
          <BellRing className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p id="reminder-label" className="font-medium">
            Pengingat 20.00 WIB
          </p>
          <p className="text-sm text-muted-foreground">Notifikasi jika hari ini belum mencatat transaksi.</p>
        </div>
        <Switch checked={on} onCheckedChange={toggle} disabled={busy || !!unavailable} aria-labelledby="reminder-label" />
      </div>
      {on && (
        <Button variant="secondary" onClick={test} disabled={busy} className="h-10">
          <Send />
          Test Notif
        </Button>
      )}
      {(unavailable || msg) && (
        <p role="status" className={`text-sm ${msg.startsWith('Gagal') ? 'text-expense' : 'text-muted-foreground'}`}>
          {msg || unavailable}
        </p>
      )}
    </div>
  )
}
