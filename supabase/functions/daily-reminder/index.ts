// My Finote — Edge Function: kirim push pengingat ke pengguna yang belum mencatat transaksi hari ini (WIB).
// Dipanggil pg_cron jam 20.00 WIB (lihat 005_reminder_cron.sql). Deploy dengan "Verify JWT" MATI;
// akses dijaga oleh header Authorization: Bearer <CRON_SECRET>.
// Mode test: body {"test": true} + token login pengguna → kirim 1 notifikasi ke perangkat pengguna itu saja.
// Secret yang dibutuhkan: CRON_SECRET, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mis. mailto:alamat@domain).
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const env = (k: string) => Deno.env.get(k) ?? ''

/** Awal hari ini menurut WIB (UTC+7, tanpa DST), sebagai ISO UTC. */
export const startOfTodayWIB = (now = Date.now()) => {
  const H = 3_600_000
  return new Date(Math.floor((now + 7 * H) / (24 * H)) * 24 * H - 7 * H).toISOString()
}

// dipanggil dari browser (tombol Test Notif) → butuh CORS
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  const auth = req.headers.get('Authorization') ?? ''
  const isCron = !!env('CRON_SECRET') && auth === `Bearer ${env('CRON_SECRET')}`
  const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'))
  webpush.setVapidDetails(env('VAPID_SUBJECT'), env('VAPID_PUBLIC_KEY'), env('VAPID_PRIVATE_KEY'))

  if (!isCron) {
    const body = await req.json().catch(() => ({}))
    const { data: u } = await db.auth.getUser(auth.replace(/^Bearer /, ''))
    if (!body.test || !u.user) return new Response('forbidden', { status: 403, headers: CORS })
    const { data: mine } = await db.from('push_subscriptions').select('endpoint, p256dh, auth').eq('user_id', u.user.id)
    const payload = JSON.stringify({ title: 'Test notifikasi', body: 'Notifikasi My Finote berfungsi 🎉', url: '/' })
    const { sent, errors } = await sendAll(db, mine ?? [], payload)
    return Response.json({ subscriptions: mine?.length ?? 0, sent, errors }, { headers: CORS })
  }

  const { data: subs, error: e1 } = await db.from('push_subscriptions').select('user_id, endpoint, p256dh, auth')
  if (e1) return new Response(e1.message, { status: 500 })

  // cron secret + {"test": true}: kirim notifikasi test ke semua langganan (untuk cek dari terminal)
  if ((await req.json().catch(() => ({}))).test) {
    const payload = JSON.stringify({ title: 'Test notifikasi', body: 'Notifikasi My Finote berfungsi 🎉', url: '/' })
    return Response.json({ subscriptions: subs.length, ...(await sendAll(db, subs, payload)) })
  }
  // "dicatat hari ini" = created_at hari ini (tanggal transaksinya bebas); yang sudah dihapus tidak dihitung
  const { data: recorded, error: e2 } = await db
    .from('transactions')
    .select('user_id')
    .gte('created_at', startOfTodayWIB())
    .is('deleted_at', null)
  if (e2) return new Response(e2.message, { status: 500 })

  const active = new Set(recorded.map((r) => r.user_id))
  const targets = subs.filter((s) => !active.has(s.user_id))
  const payload = JSON.stringify({
    title: 'Belum mencatat hari ini',
    body: 'Yuk catat pemasukan & pengeluaranmu hari ini di My Finote.',
    url: '/',
  })

  const { sent, errors } = await sendAll(db, targets, payload)
  return Response.json({ subscriptions: subs.length, targets: targets.length, sent, errors })
})

type Sub = { endpoint: string; p256dh: string; auth: string }

async function sendAll(db: ReturnType<typeof createClient>, subs: Sub[], payload: string) {
  let sent = 0
  const errors: string[] = []
  for (const s of subs) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload)
      sent++
    } catch (err) {
      const { statusCode: status, body } = err as { statusCode?: number; body?: string }
      errors.push(`${status ?? '?'} ${body || (err as Error).message}`.slice(0, 200))
      // langganan kedaluwarsa / dicabut dari browser: hapus agar tidak dicoba lagi
      if (status === 404 || status === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint)
      else console.error('push gagal', status, err)
    }
  }
  return { sent, errors }
}
