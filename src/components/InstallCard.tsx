import { useState, useSyncExternalStore } from 'react'
import { Download, Share, SquarePlus } from 'lucide-react'
import { Button } from '@/components/ui/button'

// Chrome/Edge/Android: event install bisa muncul sebelum halaman Pengaturan dibuka, jadi ditangkap di level modul.
interface InstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}
let deferred: InstallPromptEvent | null = null
let installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  deferred = e as InstallPromptEvent
  emit()
})
addEventListener('appinstalled', () => {
  installed = true
  deferred = null
  emit()
})
const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l))

// iPadOS mengaku "Macintosh"; bedakan lewat layar sentuh
const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (/macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

/** Tombol pasang aplikasi. Safari iOS tidak punya API install, jadi tampilkan langkah manual. */
export function InstallCard() {
  const state = useSyncExternalStore(subscribe, () => (installed ? 'installed' : deferred ? 'prompt' : 'manual'))
  const [help, setHelp] = useState(false)
  if (state === 'installed') return null

  async function install() {
    if (!deferred) return setHelp(true)
    await deferred.prompt()
    const { outcome } = await deferred.userChoice
    if (outcome === 'accepted') deferred = null
    emit()
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-card p-4 shadow-card">
      <div className="flex items-center gap-3">
        <img src="/favicon.svg" alt="" className="size-11 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">Pasang My Finote</p>
          <p className="text-sm text-muted-foreground">Buka dari layar utama seperti aplikasi biasa, tetap jalan saat offline.</p>
        </div>
      </div>
      <Button onClick={install} className="h-11">
        <Download />
        Install aplikasi
      </Button>
      {help && (
        <ol role="status" className="flex flex-col gap-2 rounded-xl bg-background p-3 text-sm">
          {isIOS ? (
            <>
              <li className="flex items-center gap-2">
                1. Ketuk <Share className="size-4 shrink-0 text-primary" aria-label="Bagikan" /> <b className="font-medium">Bagikan</b> di Safari
              </li>
              <li className="flex items-center gap-2">
                2. Pilih <SquarePlus className="size-4 shrink-0 text-primary" aria-hidden /> <b className="font-medium">Tambah ke Layar Utama</b>
              </li>
              <li>3. Ketuk <b className="font-medium">Tambah</b></li>
            </>
          ) : (
            <>
              <li>1. Buka menu browser (⋮)</li>
              <li>
                2. Pilih <b className="font-medium">Install aplikasi</b> atau <b className="font-medium">Tambahkan ke layar utama</b>
              </li>
            </>
          )}
        </ol>
      )}
    </div>
  )
}
