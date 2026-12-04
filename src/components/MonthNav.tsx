import { monthLabel, shiftMonth } from '../lib/date'

export function MonthNav({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const btn = 'size-10 grid place-items-center rounded-full text-xl hover:bg-zinc-100 dark:hover:bg-zinc-800'
  return (
    <div className="flex items-center justify-between">
      <button className={btn} onClick={() => onChange(shiftMonth(month, -1))} aria-label="Bulan sebelumnya">
        ‹
      </button>
      <h1 className="font-semibold">{monthLabel(month)}</h1>
      <button className={btn} onClick={() => onChange(shiftMonth(month, 1))} aria-label="Bulan berikutnya">
        ›
      </button>
    </div>
  )
}
