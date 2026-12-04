import type { CSSProperties, ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { categoryColor, initials } from '../lib/categoryStyle'
import { monthLabel, shiftMonth } from '../lib/date'

/** Kotak inisial kategori dengan warna turunan id. */
export function CategoryTile({ id, name, size = 'md' }: { id: string; name: string; size?: 'sm' | 'md' }) {
  const color = categoryColor(id)
  const box = size === 'sm' ? 'size-8 rounded-lg text-[11px]' : 'size-11 rounded-xl text-[13px]'
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center font-semibold tracking-wide text-(--c) bg-[color-mix(in_srgb,var(--c)_12%,transparent)] dark:text-[color-mix(in_srgb,var(--c),white_40%)] dark:bg-[color-mix(in_srgb,var(--c)_22%,transparent)] ${box}`}
      style={{ '--c': color } as CSSProperties}
    >
      {initials(name)}
    </span>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between px-1">
      <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted">{children}</h2>
      {action}
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T
  options: [T, string][]
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-full bg-card p-1 shadow-card">
      {options.map(([v, text]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`flex-1 rounded-full py-2.5 text-sm font-medium transition-colors ${
            value === v ? 'bg-brand text-brand-ink' : 'text-muted hover:text-ink'
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

export function MonthNav({ month, onChange, tone = 'default' }: { month: string; onChange: (m: string) => void; tone?: 'default' | 'onBrand' }) {
  const btn =
    tone === 'onBrand'
      ? 'size-9 grid place-items-center rounded-full text-white/85 hover:bg-white/15'
      : 'size-9 grid place-items-center rounded-full text-muted hover:bg-line hover:text-ink'
  return (
    <div className="flex items-center gap-1">
      <button className={btn} onClick={() => onChange(shiftMonth(month, -1))} aria-label="Bulan sebelumnya">
        <ChevronLeft className="size-5" />
      </button>
      <span className="min-w-32 text-center text-sm font-medium">{monthLabel(month)}</span>
      <button className={btn} onClick={() => onChange(shiftMonth(month, 1))} aria-label="Bulan berikutnya">
        <ChevronRight className="size-5" />
      </button>
    </div>
  )
}
