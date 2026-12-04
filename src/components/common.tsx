import type { CSSProperties, ReactNode } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { categoryColor, initials } from '../lib/categoryStyle'
import { monthLabel, shiftMonth } from '../lib/date'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

/** Kotak inisial kategori dengan warna turunan id. */
export function CategoryTile({ id, name, size = 'md', color = categoryColor(id) }: { id: string; name: string; size?: 'sm' | 'md'; color?: string }) {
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
      <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">{children}</h2>
      {action}
    </div>
  )
}

/** Pilihan tunggal berbentuk pil (shadcn ToggleGroup). Tidak bisa dikosongkan. */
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
    <ToggleGroup
      type="single"
      spacing={1}
      value={value}
      onValueChange={(v) => v && onChange(v as T)} // Radix mengirim '' saat item aktif diklik lagi
      aria-label={label}
      className="w-full rounded-full bg-card p-1 shadow-card"
    >
      {options.map(([v, text]) => (
        <ToggleGroupItem
          key={v}
          value={v}
          className="h-10 flex-1 shrink rounded-full text-muted-foreground hover:bg-transparent hover:text-foreground data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
        >
          {text}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export function MonthNav({ month, onChange, tone = 'default' }: { month: string; onChange: (m: string) => void; tone?: 'default' | 'onBrand' }) {
  const btn = tone === 'onBrand' ? 'text-white/85 hover:bg-white/15 hover:text-white' : 'text-muted-foreground'
  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" className={btn} onClick={() => onChange(shiftMonth(month, -1))} aria-label="Bulan sebelumnya">
        <ChevronLeft className="size-5" />
      </Button>
      <span className="min-w-32 text-center text-sm font-medium">{monthLabel(month)}</span>
      <Button variant="ghost" size="icon" className={btn} onClick={() => onChange(shiftMonth(month, 1))} aria-label="Bulan berikutnya">
        <ChevronRight className="size-5" />
      </Button>
    </div>
  )
}
