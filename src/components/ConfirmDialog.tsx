import { useEffect, useRef, useSyncExternalStore } from 'react'
import { CircleHelp, type LucideIcon } from 'lucide-react'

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
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current!
    if (req && !d.open) {
      d.showModal()
      d.focus() // fokus ke dialog, bukan tombol: Enter tidak langsung menjalankan aksi yang merusak
    }
    if (!req && d.open) d.close()
  }, [req])

  const o = req?.opts
  const danger = o?.tone === 'danger'
  const Icon = o?.icon ?? CircleHelp

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      role="alertdialog"
      aria-labelledby="confirm-title"
      aria-describedby={o?.message ? 'confirm-msg' : undefined}
      onCancel={(e) => (e.preventDefault(), answer(false))}
      onClick={(e) => e.target === e.currentTarget && answer(false)} // klik di luar kartu = batal
      className="m-auto w-[calc(100%-2.5rem)] max-w-[360px] rounded-3xl bg-card p-0 text-ink shadow-card outline-none backdrop:bg-black/50 backdrop:backdrop-blur-[2px]"
    >
      {o && (
        <div className="flex flex-col items-center gap-4 p-6 text-center">
          <span className={`grid size-14 place-items-center rounded-2xl ${danger ? 'bg-expense/12 text-expense' : 'bg-brand-soft text-brand'}`} aria-hidden>
            <Icon className="size-7" />
          </span>
          <div>
            <h2 id="confirm-title" className="text-lg font-semibold">
              {o.title}
            </h2>
            {o.message && (
              <p id="confirm-msg" className="mt-1.5 text-sm text-muted">
                {o.message}
              </p>
            )}
          </div>
          {o.details && (
            <dl className="w-full divide-y divide-line rounded-2xl bg-surface text-left text-sm">
              {o.details.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 px-4 py-2.5">
                  <dt className="text-muted">{k}</dt>
                  <dd className="text-right font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="mt-1 grid w-full grid-cols-2 gap-2">
            <button onClick={() => answer(false)} className="h-12 rounded-full bg-surface font-medium hover:bg-line">
              Batal
            </button>
            <button
              onClick={() => answer(true)}
              className={`h-12 rounded-full font-semibold text-white ${danger ? 'bg-rose-600' : 'bg-brand'}`}
            >
              {o.confirmLabel}
            </button>
          </div>
        </div>
      )}
    </dialog>
  )
}
