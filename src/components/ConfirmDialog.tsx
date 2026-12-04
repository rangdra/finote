import { useSyncExternalStore } from 'react'
import { CircleHelp, type LucideIcon } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

export interface AskOptions {
  title: string
  message?: string
  /** baris ringkasan label → nilai */
  details?: [string, string][]
  confirmLabel: string
  tone?: 'danger' | 'brand'
  icon?: LucideIcon
}

// Pengganti window.confirm: `if (await ask({...}))`. Satu <ConfirmHost/> dipasang di App.
let current: { opts: AskOptions; resolve: (ok: boolean) => void } | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function ask(opts: AskOptions): Promise<boolean> {
  current?.resolve(false)
  return new Promise((resolve) => {
    current = { opts, resolve }
    emit()
  })
}

function answer(ok: boolean) {
  current?.resolve(ok)
  current = null
  emit()
}

const subscribe = (l: () => void) => (listeners.add(l), () => void listeners.delete(l))

export function ConfirmHost() {
  const req = useSyncExternalStore(subscribe, () => current)
  const o = req?.opts
  const danger = o?.tone === 'danger'
  const Icon = o?.icon ?? CircleHelp

  return (
    <AlertDialog open={!!req} onOpenChange={(open) => !open && answer(false)}>
      <AlertDialogContent
        size="sm"
        // fokus ke dialog, bukan tombol: Enter tidak langsung menjalankan aksi yang merusak
        onOpenAutoFocus={(e) => {
          e.preventDefault()
          ;(e.currentTarget as HTMLElement).focus()
        }}
        className="gap-5 rounded-3xl border-0 bg-card p-6 shadow-card outline-none data-[size=sm]:max-w-[360px]"
      >
        {o && (
          <>
            <AlertDialogHeader>
              <AlertDialogMedia className={`size-14 rounded-2xl ${danger ? 'bg-expense/12 text-expense' : 'bg-accent text-accent-foreground'}`}>
                <Icon className="size-7" />
              </AlertDialogMedia>
              <AlertDialogTitle>{o.title}</AlertDialogTitle>
              {o.message && <AlertDialogDescription>{o.message}</AlertDialogDescription>}
            </AlertDialogHeader>
            {o.details && (
              <dl className="divide-y divide-border rounded-2xl bg-background text-sm">
                {o.details.map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-3 px-4 py-2.5">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="text-right font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel size="lg" variant="secondary">
                Batal
              </AlertDialogCancel>
              <AlertDialogAction size="lg" variant={danger ? 'destructive' : 'default'} onClick={() => answer(true)}>
                {o.confirmLabel}
              </AlertDialogAction>
            </AlertDialogFooter>
          </>
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}
