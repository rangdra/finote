import type { Category, Transaction } from '../db'
import { useMonthTransactions, usePendingCount } from '../hooks'
import { MonthNav } from '../components/MonthNav'
import { summarize } from '../lib/summary'
import { formatRupiah } from '../lib/money'
import { dayLabel } from '../lib/date'

interface Props {
  month: string
  setMonth: (m: string) => void
  categories: Map<string, Category>
  onEdit: (t: Transaction) => void
}

export function Home({ month, setMonth, categories, onEdit }: Props) {
  const txs = useMonthTransactions(month)
  const { income, expense, net } = summarize(txs)
  const pending = usePendingCount()

  const byDate = new Map<string, Transaction[]>()
  for (const t of [...txs].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))) {
    byDate.set(t.date, [...(byDate.get(t.date) ?? []), t])
  }

  return (
    <div className="flex flex-col gap-4 p-4">
      <MonthNav month={month} onChange={setMonth} />
      {pending > 0 && <p className="-mt-2 text-center text-xs text-amber-600 dark:text-amber-400">{pending} belum tersinkron</p>}

      <section className="grid grid-cols-3 gap-2 rounded-2xl bg-zinc-100 p-4 text-center dark:bg-zinc-900">
        <Stat label="Pemasukan" value={income} className="text-emerald-600 dark:text-emerald-400" />
        <Stat label="Pengeluaran" value={expense} className="text-red-500" />
        <Stat label="Selisih" value={net} />
      </section>

      {txs.length === 0 ? (
        <p className="py-16 text-center text-zinc-500">Belum ada transaksi bulan ini.<br />Ketuk + untuk mencatat.</p>
      ) : (
        [...byDate].map(([date, items]) => (
          <section key={date}>
            <h2 className="mb-1 px-1 text-xs font-medium text-zinc-500">{dayLabel(date)}</h2>
            <ul className="divide-y divide-zinc-100 rounded-2xl bg-zinc-50 dark:divide-zinc-800 dark:bg-zinc-900">
              {items.map((t) => (
                <li key={t.id}>
                  <button onClick={() => onEdit(t)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">{categories.get(t.categoryId)?.name ?? 'Tanpa kategori'}</div>
                      {t.note && <div className="truncate text-sm text-zinc-500">{t.note}</div>}
                    </div>
                    <div className={`font-semibold tabular-nums ${t.type === 'income' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                      {t.type === 'income' ? '+' : '−'}
                      {formatRupiah(t.amount)}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}

function Stat({ label, value, className = '' }: { label: string; value: number; className?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-xs text-zinc-500">{label}</div>
      <div className={`truncate text-sm font-semibold tabular-nums ${className}`}>{formatRupiah(value)}</div>
    </div>
  )
}
